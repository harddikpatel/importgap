"""Area under each crop in each district, from the DES district APY statistics, and a check of the fit rating.

Source: Directorate of Economics and Statistics (DES), Ministry of Agriculture and Farmers Welfare,
"Area, Production & Yield (APY) Statistics" report: https://data.desagri.gov.in/website/crops-apy-report-web
The report page needs no sign-in; this script asks for the same table the page shows on screen.

Area is the mean over the last three years the report has (YEARS), summed over all seasons
(groundnut kharif and summer, for example). DES district names are matched to LGD codes by name.
A district gets no area (null) when it was formed after the last DES year (config/new_district_parents.csv),
or when DES has no rows at all for the crop in its state (then 0 ha would be a guess).

Output: data/district_area.json
  area_ha[lgd][crop]  mean hectares a year: 0 where DES lists other districts of the state but not this one, else null
  check[crop]         share of the area of the three states that lies in districts of each fit rating
"""
import csv
import html
import json
import re
import sys
import time
from html.parser import HTMLParser
from pathlib import Path

import requests
import truststore

# DES does not send its intermediate certificate; the operating system's store can fetch it, certifi cannot.
truststore.inject_into_ssl()

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw" / "des"
PAGE = "https://data.desagri.gov.in/website/crops-apy-report-web"
REPORT = "https://data.desagri.gov.in/report/crop/horizontal_crop_vertical_year"
UA = {"User-Agent": "Mozilla/5.0 (compatible; fasalfit/0.1)"}
YEARS = (2020, 2022)   # 2020-21 to 2022-23, the latest three in the report
DES_STATE = {"Gujarat": "24", "Maharashtra": "27", "Madhya Pradesh": "23"}
DES_CROP = {"tur": "14", "urad": "55", "chana": "13", "masoor": "73", "mustard": "17",
            "sunflower": "23", "groundnut": "15", "soybean": "24"}
# Cashew (DES code 50) is left out: the report has no district rows for it in these states. Dates are not in it.
# DES spelling -> LGD spelling, where simple normalising is not enough
ALIASES = {
    "ahmadabad": "ahmedabad", "aravalli": "arvalli", "chhota udaipur": "chhotaudepur",
    "dohad": "dahod", "narsinghpur": "narsimhapur", "the dangs": "dangs", "dang": "dangs", "kutch": "kachchh", "mehsana": "mahesana", "panchmahal": "panch mahals",
    "ahmednagar": "ahilyanagar", "aurangabad": "chhatrapati sambhajinagar", "osmanabad": "dharashiv",
    "mumbai city": "mumbai", "east nimar": "khandwa (east nimar)", "khandwa": "khandwa (east nimar)",
    "west nimar": "khargone (west nimar)", "khargone": "khargone (west nimar)", "hoshangabad": "narmadapuram",
}


class Table(HTMLParser):
    """Collects the body rows of the report table as lists of cell texts, keeping empty cells."""
    def __init__(self):
        super().__init__()
        self.rows, self.row, self.cell, self.in_cell = [], None, "", False

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.row = []
        elif tag in ("td", "th") and self.row is not None:
            self.in_cell, self.cell = True, ""

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.row is not None:
            self.row.append(re.sub(r"\s+", " ", html.unescape(self.cell)).strip())
            self.in_cell = False
        elif tag == "tr" and self.row is not None:
            self.rows.append(self.row)
            self.row = None

    def handle_data(self, data):
        if self.in_cell:
            self.cell += data


def norm(name: str) -> str:
    n = re.sub(r"^\d+\.\s*", "", name).strip().lower().replace("-", " ")
    n = re.sub(r"\s+", " ", n)
    return ALIASES.get(n, n)


def fetch(session: requests.Session, token: str, state: str, crop: str) -> str:
    path = RAW / f"apy_{state}_{crop}_{YEARS[0]}_{YEARS[1]}.html"
    if path.exists():
        return path.read_text(encoding="utf-8")
    data = {"reportformat": "horizontal_crop_vertical_year", "fltrstates[]": DES_STATE[state],
            "fltrdistricts[]": "all", "fltrcrops[]": DES_CROP[crop], "fltrstartyear": str(YEARS[0]),
            "fltrendyear": str(YEARS[1]), "fltrrptformat": "scrview", "_token": token}
    r = session.post(REPORT, data=data, headers={**UA, "Referer": PAGE, "X-Requested-With": "XMLHttpRequest"}, timeout=120)
    r.raise_for_status()
    RAW.mkdir(parents=True, exist_ok=True)
    path.write_text(r.text, encoding="utf-8")
    time.sleep(2)   # be gentle with a government server
    return r.text


def parse(text: str) -> dict[str, list[float]]:
    """District -> area per year (all seasons summed). Data rows end with groups of A, P, Y cells."""
    t = Table()
    t.feed(text)
    out, district = {}, None
    for row in t.rows:
        years = [i for i, c in enumerate(row) if re.fullmatch(r"\d{4} - \d{4}", c)]
        if not years:
            continue
        i = years[0]
        if i >= 1 and row[i - 1]:
            district = row[i - 1]
        cells = row[i + 1:]
        area = sum(float(c.replace(",", "")) for c in cells[0::3] if c)
        out.setdefault(norm(district), []).append(area)
    return out


def main() -> int:
    districts = json.loads((ROOT / "data" / "districts.json").read_text(encoding="utf-8"))["districts"]
    fit = {d["lgd_code"]: d["crops"] for d in json.loads((ROOT / "data" / "suitability.json").read_text(encoding="utf-8"))["districts"]}
    newer = {r["lgd_code"] for r in csv.DictReader(open(ROOT / "config" / "new_district_parents.csv", encoding="utf-8", newline=""))}
    nyears = YEARS[1] - YEARS[0] + 1

    s = requests.Session()
    page = s.get(PAGE, headers=UA, timeout=60).text
    token = re.search(r'name="_token" value="([^"]+)"', page).group(1)

    area: dict[str, dict] = {d["lgd_code"]: {} for d in districts}
    reported = set()   # (state, crop) pairs that DES has any rows for
    unmatched = []
    for state in DES_STATE:
        lgd_by_name = {norm(d["name"]): d["lgd_code"] for d in districts if d["state"] == state}
        for crop in DES_CROP:
            got = parse(fetch(s, token, state, crop))
            if got:
                reported.add((state, crop))
            for name, years in got.items():
                if name not in lgd_by_name:
                    unmatched.append(f"{state}/{crop}: {name}")
                    continue
                area[lgd_by_name[name]][crop] = round(sum(years) / nyears)   # a missing year counts as 0 ha
    for d in districts:
        for crop in DES_CROP:
            if crop not in area[d["lgd_code"]]:
                area[d["lgd_code"]][crop] = 0 if (d["state"], crop) in reported and d["lgd_code"] not in newer else None

    # How much of each crop's area lies in districts of each fit rating.
    check = {}
    for crop in DES_CROP:
        by_fit, total = {}, 0
        for d in districts:
            a = area[d["lgd_code"]][crop] or 0
            f = fit.get(d["lgd_code"], {}).get(crop, {}).get("overall", "none")
            by_fit[f] = by_fit.get(f, 0) + a
            total += a
        check[crop] = {"area_ha": total, "share": {k: round(v / total, 3) for k, v in by_fit.items()} if total else {}}

    (ROOT / "data" / "district_area.json").write_text(json.dumps(
        {"source": "DES APY statistics, data.desagri.gov.in", "years": f"{YEARS[0]}-{str(YEARS[0] + 1)[2:]} to {YEARS[1]}-{str(YEARS[1] + 1)[2:]}",
         "area_ha": area, "check": check}, ensure_ascii=False, indent=1), encoding="utf-8")

    for state, crop in sorted({(st, c) for st in DES_STATE for c in DES_CROP} - reported):
        print(f"no DES rows: {state}/{crop}")
    for u in sorted(set(unmatched)):
        print("not matched:", u)
    print(f"\n{'crop':<10}{'area ha':>12}  share of area by fit rating")
    for crop, c in check.items():
        print(f"{crop:<10}{c['area_ha']:>12,}  " + "  ".join(f"{k} {v:.0%}" for k, v in sorted(c["share"].items(), key=lambda x: -x[1])))
    return 0


if __name__ == "__main__":
    sys.exit(main())
