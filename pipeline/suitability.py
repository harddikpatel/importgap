"""Can each launch crop grow in each district? Rule-based, indicative only ("check with your KVK").

Each factor is rated against the crop's FAO ECOCROP ranges (config/crop_requirements.csv):
  optimal           inside the optimal range
  possible          inside the absolute range, outside the optimal one
  needs_irrigation  annual rain below the absolute minimum (irrigation can make up for it)
  unsuitable        outside the absolute range
Factors: mean temperature of the crop's season (kharif Jun-Oct, rabi Nov-Feb, perennial: year)
and annual rain (up to 25% over the absolute maximum still counts as "possible").
Topsoil pH outside the absolute range lowers a crop to "possible" and never rules it out: it is one
250 m point per district, and ECOCROP's pH limits are narrower than the black soils these crops are
grown on (urad in Dewas and Vidisha, pH above 7.5). Texture is reported, not scored.
The overall rating is the worst factor. Perennials (cashew, dates) get no optimal/possible grade:
inside the ranges they are "climate_ok" only, because FAO ranges rate the plateau above the Konkan
coast where cashew is grown.

Inputs:  data/district_climate_soil.json, config/crop_requirements.csv
Output:  data/suitability.json
"""
import csv
import json
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RANK = {"optimal": 3, "possible": 2, "needs_irrigation": 1, "unsuitable": 0}
SEASON_TEMP = {"kharif": "temp_kharif_c", "rabi": "temp_rabi_c", "perennial": "temp_annual_c"}
RAIN_HIGH_TOL = 1.25   # up to 25% over the absolute rain maximum is "possible" (Kutch dates: 456 mm vs 400)


def rate(v: float, r: dict, col: str, low: str = "unsuitable", high_tol: float = 1.0) -> str:
    f = lambda k: float(r[col.format(k)])   # col is a column template, e.g. "temp_{}_c"
    if f("opt_min") <= v <= f("opt_max"):
        return "optimal"
    if f("abs_min") <= v <= f("abs_max") * high_tol:
        return "possible"
    return low if v < f("abs_min") else "unsuitable"


def main() -> int:
    crops = list(csv.DictReader(open(ROOT / "config" / "crop_requirements.csv", encoding="utf-8", newline="")))
    districts = json.loads((ROOT / "data" / "district_climate_soil.json").read_text(encoding="utf-8"))["districts"]
    out = []
    for d in districts:
        ratings = {}
        for c in crops:
            f = {"temp": rate(d[SEASON_TEMP[c["season"]]], c, "temp_{}_c"),
                 "rain": rate(d["rain_annual_mm"], c, "rain_{}_mm", low="needs_irrigation", high_tol=RAIN_HIGH_TOL)}
            if d["soil_ph"] is not None:   # one soil point per district: pH can lower a crop, never rule it out
                f["ph"] = "possible" if rate(d["soil_ph"], c, "ph_{}") == "unsuitable" else "optimal"
            overall = min(f.values(), key=RANK.get)
            if c["season"] == "perennial" and overall in ("optimal", "possible"):
                overall = "climate_ok"   # ranges cannot tell coastal cashew country from the plateau
            ratings[c["crop"]] = {"overall": overall, "factors": f,
                                  "texture_listed": d["texture"] in c["texture"].split() if d["texture"] else None}
        out.append({"lgd_code": d["lgd_code"], "name": d["name"], "state": d["state"], "crops": ratings})

    (ROOT / "data" / "suitability.json").write_text(json.dumps(
        {"method": "FAO ECOCROP ranges x NASA POWER climate x SoilGrids topsoil, district centre point; indicative",
         "districts": out}, ensure_ascii=False, indent=1), encoding="utf-8")

    cols = [*RANK, "climate_ok"]
    print(f"{'crop':<10}" + "".join(f"{k:>18}" for k in cols))
    for c in crops:
        n = Counter(x["crops"][c["crop"]]["overall"] for x in out)
        print(f"{c['crop']:<10}" + "".join(f"{n[k]:>18}" for k in cols))
    return 0


if __name__ == "__main__":
    sys.exit(main())
