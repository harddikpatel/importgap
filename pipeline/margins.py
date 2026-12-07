"""Rs per acre margin of growing each launch crop, at MSP and at the import (landed) price.

Per crop and focus state: yield and cost of production (CACP projections, state level).
States CACP does not project fall back to the All India row, marked in cost_basis.
  revenue = yield x price;  margin = yield x (price - cost per quintal)
Costs: A2+FL (paid-out cost + family labour, the basis of MSP) and C2 (also land rent and
interest on own capital: the full economic cost).
The import price is used only where imports are large enough to set the market price
(MIN_IMPORT_T); small flows such as seed for sowing would mislead.

Inputs:  config/cost_of_cultivation.csv, config/msp.csv, data/landed_prices.json, data/imports_summary.json
Output:  data/crop_margins.json
"""
import csv
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STATES = ["Gujarat", "Maharashtra", "Madhya Pradesh"]
ACRES_PER_HA = 2.471
MIN_IMPORT_T = 50_000   # tonnes in 12 months


def read_csv(rel: str) -> list[dict]:
    with open(ROOT / rel, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def main() -> int:
    cost = {(r["crop"], r["state"]): r for r in read_csv("config/cost_of_cultivation.csv")}
    msp = {r["crop"]: r for r in read_csv("config/msp.csv")}
    landed = json.loads((ROOT / "data" / "landed_prices.json").read_text(encoding="utf-8"))
    summary = json.loads((ROOT / "data" / "imports_summary.json").read_text(encoding="utf-8"))
    tonnes = {(crop, x["form"], x["relation"]): x["tonnes_12m"] for crop, forms in summary["crops"].items() for x in forms}
    import_price = {crop: x["landed_inr_per_quintal"] for crop, forms in landed["crops"].items() for x in forms
                    if x["relation"] == "same" and crop in msp and x["form"] == msp[crop]["form"]
                    and tonnes[(crop, x["form"], x["relation"])] >= MIN_IMPORT_T}

    out = []
    for crop in sorted({c for c, _ in cost}):
        for state in STATES:
            c = cost.get((crop, state)) or cost[(crop, "All India")]
            y = float(c["yield_qtl_per_ha"]) / ACRES_PER_HA
            a2fl, c2 = float(c["cop_a2fl_inr_per_qtl"]), float(c["cop_c2_inr_per_qtl"])
            row = {"crop": crop, "state": state, "cost_basis": c["state"], "season": f"{c['season']} {c['marketing_year']}",
                   "yield_qtl_per_acre": round(y, 2),
                   "cost_a2fl_inr_per_acre": round(y * a2fl), "cost_c2_inr_per_acre": round(y * c2)}
            for label, price in (("msp", int(msp[crop]["msp_inr_per_quintal"]) if crop in msp else None),
                                 ("import", import_price.get(crop))):
                row[f"{label}_inr_per_quintal"] = price
                row[f"margin_a2fl_at_{label}_inr_per_acre"] = round(y * (price - a2fl)) if price else None
                row[f"margin_c2_at_{label}_inr_per_acre"] = round(y * (price - c2)) if price else None
            out.append(row)

    (ROOT / "data" / "crop_margins.json").write_text(json.dumps(
        {"import_window": landed["window"], "acres_per_ha": ACRES_PER_HA, "rows": out},
        ensure_ascii=False, indent=1), encoding="utf-8")

    print("Rs per acre margin over C2 (full cost): at MSP | at import price   [cost basis if not the state]")
    for r in out:
        fmt = lambda v: f"{v:>8,}" if v is not None else f"{'-':>8}"
        print(f"  {r['crop']:<10}{r['state']:<16}{r['yield_qtl_per_acre']:>5} qtl/acre  "
              f"cost {r['cost_c2_inr_per_acre']:>7,}  {fmt(r['margin_c2_at_msp_inr_per_acre'])} | {fmt(r['margin_c2_at_import_inr_per_acre'])}"
              f"{'   [' + r['cost_basis'] + ']' if r['cost_basis'] != r['state'] else ''}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
