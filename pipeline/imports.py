"""India's monthly imports of the launch crops, by HS-8 code and source country.

Source: TradeStat (Ministry of Commerce, data by DGCI&S), report "Commodity-wise all
countries - Import". There is no official API: GET the form for a CSRF token, then POST.
One query = one HS code, one month, one measure (quantity in kg or value in Rs crore).
Each answer holds the queried month AND the same month a year earlier, by country.

Querying the latest MONTHS_BACK months therefore gives 2 x MONTHS_BACK months of history.
Every run re-fetches that window (TradeStat revises recent months) and keeps older rows.

Outputs:
- data/imports.csv           period, hs_code, country, qty_kg, value_inr_cr, flag
- data/imports_summary.json  per crop: last 12 months tonnes, Rs crore, Rs per quintal, top countries
"""
import calendar
import csv
import html
import json
import re
import sys
import time
from collections import defaultdict
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[1]
URL = "https://tradestat.commerce.gov.in/meidb/commodity_wise_all_countries_import"
UA = {"User-Agent": "Mozilla/5.0 (compatible; importgap/0.1)"}
MONTHS_BACK = 12
PAUSE_S = 1.0                       # be polite to the government server
MEASURES = {"qty_kg": 2, "value_inr_cr": 3}   # form option values: 2 = quantity, 3 = Rs crore
NEW_FLOW_T = 1000   # a flow is "new" if the year before had under this many tonnes ...
NEW_FLOW_SHARE = 0.05   # ... or under this share of this year's tonnes (20x growth): a % change says nothing then

MONTHS = {m: i for i, m in enumerate(calendar.month_abbr) if m}
TOKEN_RE = re.compile(r'name="_token" value="([^"]+)"')
AVAIL_RE = re.compile(r"Data available:\s*\w+\s+\d{4}\s+to\s+([A-Za-z]{3})\s+(\d{4})")
MONTH_COL_RE = re.compile(r"^([A-Z][a-z]{2})-(\d{4})\s*(?:\((\w)\))?$")
FIELDS = ["period", "hs_code", "country", "qty_kg", "value_inr_cr", "flag"]


def period(year: int, month: int) -> str:
    return f"{year:04d}-{month:02d}"


def add_months(p: str, n: int) -> str:
    i = int(p[:4]) * 12 + int(p[5:7]) - 1 + n
    return period(i // 12, i % 12 + 1)


def cells(row_html: str) -> list[str]:
    raw = re.findall(r"<t[hd][^>]*>(.*?)</t[hd]>", row_html, re.S | re.I)
    return [html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", c))).strip() for c in raw]


def num(s: str):
    try:
        return float(s.replace(",", ""))
    except ValueError:
        return None


class TradeStat:
    def __init__(self):
        self.s = requests.Session()
        self.s.headers.update(UA)
        self.token = None

    def latest(self) -> str:
        """Latest month TradeStat has data for (also gets a fresh CSRF token)."""
        r = self.s.get(URL, timeout=60)
        r.raise_for_status()
        self.token = TOKEN_RE.search(r.text).group(1)
        m = AVAIL_RE.search(r.text)
        if not m:
            raise RuntimeError("TradeStat: 'Data available' text not found - page layout changed?")
        return period(int(m.group(2)), MONTHS[m.group(1)])

    def query(self, hs: str, p: str, measure: int, tries: int = 5) -> dict:
        """{(period, country): (value, flag)} for one HS code, month and measure. Includes month-1yr."""
        form = {"cwacimHSCODE": hs, "cwacimMonth": int(p[5:7]), "cwacimYear": int(p[:4]),
                "cwacimReportVal": measure, "cwacimReportYear": 2}
        for attempt in range(1, tries + 1):
            try:
                r = self.s.post(URL, data={"_token": self.token, **form}, timeout=120)
                if r.status_code == 419:   # session token expired: get a new one and retry at once
                    self.latest()
                    continue
                r.raise_for_status()
                return parse(r.text)
            except requests.RequestException:
                if attempt == tries:
                    raise
                time.sleep(15 * attempt)   # network or server hiccup
                try:
                    self.latest()
                except requests.RequestException:
                    pass   # still down; the next attempt waits longer
        raise RuntimeError(f"TradeStat: no answer for {hs} {p} after {tries} tries")


def parse(text: str) -> dict:
    tables = re.findall(r"<table.*?</table>", text, re.S | re.I)
    if not tables:
        return {}   # no imports of this code in this month or a year earlier
    rows = re.findall(r"<tr.*?</tr>", tables[0], re.S | re.I)
    header = cells(rows[0])
    month_cols = [(i, period(int(m.group(2)), MONTHS[m.group(1)]), m.group(3) or "")
                  for i, h in enumerate(header) if (m := MONTH_COL_RE.match(h))]
    if len(month_cols) != 2 or header[1] != "Country":
        raise RuntimeError(f"TradeStat: unexpected header {header}")
    out = {}
    for r in rows[1:]:
        c = cells(r)
        if len(c) < len(header) or not c[0].isdigit():
            continue   # skips the Total row; totals are rebuilt from countries
        for i, p, flag in month_cols:
            v = num(c[i])
            if v:
                out[(p, c[1])] = (v, flag)
    return out


def load_existing() -> dict:
    path = ROOT / "data" / "imports.csv"
    if not path.exists():
        return {}
    with open(path, encoding="utf-8", newline="") as f:
        return {(r["period"], r["hs_code"], r["country"]): r for r in csv.DictReader(f)}


def summarise(rows: list[dict], crops: list[dict], latest: str) -> dict:
    """Per crop and form: last 12 months tonnes, Rs crore, Rs per quintal, top 5 countries, change vs year before."""
    last12 = {add_months(latest, -i) for i in range(12)}
    prev12 = {add_months(latest, -i) for i in range(12, 24)}
    meta = {c["hs_code"]: c for c in crops}
    agg = defaultdict(lambda: {"kg": 0.0, "cr": 0.0, "kg_prev": 0.0, "countries": defaultdict(float)})
    for r in rows:
        c = meta[r["hs_code"]]
        a = agg[(c["crop"], c["form"], c["relation"])]
        kg, cr = float(r["qty_kg"] or 0), float(r["value_inr_cr"] or 0)
        if r["period"] in last12:
            a["kg"] += kg
            a["cr"] += cr
            a["countries"][r["country"]] += cr
        elif r["period"] in prev12:
            a["kg_prev"] += kg
    out = defaultdict(list)
    for (crop, form, relation), a in sorted(agg.items()):
        base = max(NEW_FLOW_T * 1000, NEW_FLOW_SHARE * a["kg"])
        top = sorted(a["countries"].items(), key=lambda x: -x[1])[:5]
        out[crop].append({
            "form": form, "relation": relation,
            "tonnes_12m": round(a["kg"] / 1000),
            "value_inr_cr_12m": round(a["cr"], 1),
            "inr_per_quintal": round(a["cr"] * 1e7 / (a["kg"] / 100)) if a["kg"] else None,   # CIF, before duty
            "tonnes_change_pct": round((a["kg"] / a["kg_prev"] - 1) * 100) if a["kg_prev"] >= base else None,
            "new_flow": a["kg_prev"] < base and a["kg"] >= NEW_FLOW_T * 1000,
            "top_countries": [{"country": k, "share_pct": round(v / a["cr"] * 100)} for k, v in top if a["cr"]],
        })
    return {"latest_month": latest, "window": f"{add_months(latest, -11)}..{latest}", "crops": out}


def main() -> int:
    with open(ROOT / "config" / "crop_hs_codes.csv", encoding="utf-8") as f:
        crops = list(csv.DictReader(f))
    ts = TradeStat()
    latest = ts.latest()
    months = [add_months(latest, -i) for i in range(MONTHS_BACK)]
    print(f"TradeStat latest month: {latest}; querying {len(crops)} codes x {len(months)} months x {len(MEASURES)} measures")

    cache = ROOT / "data" / "raw" / "tradestat" / latest   # one file per finished HS code, so a rerun resumes
    cache.mkdir(parents=True, exist_ok=True)
    fresh = {}   # (period, hs, country) -> row
    for n, c in enumerate(crops, 1):
        done = cache / f"{c['hs_code']}.json"
        cached = done.exists()
        if cached:
            code_rows = json.loads(done.read_text(encoding="utf-8"))
        else:
            by_key = {}
            for p in months:
                for field, measure in MEASURES.items():
                    for (per, country), (v, flag) in ts.query(c["hs_code"], p, measure).items():
                        row = by_key.setdefault((per, country), {
                            "period": per, "hs_code": c["hs_code"], "country": country,
                            "qty_kg": "", "value_inr_cr": "", "flag": flag})
                        row[field] = f"{v:.0f}" if field == "qty_kg" else f"{v:.2f}"
                    time.sleep(PAUSE_S)
            code_rows = list(by_key.values())
            done.write_text(json.dumps(code_rows), encoding="utf-8")
        for row in code_rows:
            fresh[(row["period"], row["hs_code"], row["country"])] = row
        print(f"  {n}/{len(crops)} {c['hs_code']} {c['product']}{' (cached)' if cached else ''}", flush=True)

    window = {add_months(p, -12 * k) for p in months for k in (0, 1)}
    kept = {k: v for k, v in load_existing().items() if k[0] not in window}
    rows = sorted({**kept, **fresh}.values(), key=lambda r: (r["period"], r["hs_code"], r["country"]))

    with open(ROOT / "data" / "imports.csv", "w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(rows)
    summary = summarise(rows, crops, latest)
    (ROOT / "data" / "imports_summary.json").write_text(json.dumps(summary, ensure_ascii=False, indent=1), encoding="utf-8")

    print(f"Rows: {len(rows)} ({len(fresh)} fetched, {len(kept)} kept from earlier runs)")
    print(f"Window {summary['window']}:")
    for crop, forms in summary["crops"].items():
        for x in forms:
            print(f"  {crop:<10}{x['form']:<8}{x['relation']:<11}{x['tonnes_12m']:>12,} t  Rs {x['value_inr_cr_12m']:>10,.1f} cr"
                  f"  Rs {x['inr_per_quintal'] or 0:>7,}/qtl  {'new' if x['new_flow'] else x['tonnes_change_pct'] if x['tonnes_change_pct'] is not None else '-':>5}%"
                  f"  {', '.join(t['country'] for t in x['top_countries'][:3])}")
    return 0 if fresh else 1


if __name__ == "__main__":
    sys.exit(main())
