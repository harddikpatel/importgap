"""Landed price of imports: what imported produce costs in India after import duty.

landed Rs/quintal = CIF value x (1 + duty) / quantity, over the last 12 months, per crop and form.
Duty is applied row by row (HS code x source country): duty-free origins (least developed
countries under DFTP, Nepal under SAFTA and the India-Nepal trade treaty) pay 0, everyone else the MFN rate. The landed price is left empty when
less than MIN_COVERAGE of the import value has a known duty rate: no guessing.
Where the crop has an MSP (minimum support price), the landed price is set against it.

Inputs:  data/imports.csv, data/imports_summary.json, config/crop_hs_codes.csv,
         config/import_duty.csv, config/duty_free_origins.csv, config/msp.csv
Output:  data/landed_prices.json
"""
import csv
import json
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MIN_COVERAGE = 0.99   # share of import value that must have a known duty rate
RANK = {"high": 3, "medium": 2, "low": 1}   # a landed price is only as sure as its weakest duty rate
MIN_SHARE = 0.01   # ... among rates that carry at least this share of the value


def read_csv(rel: str) -> list[dict]:
    with open(ROOT / rel, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def add_months(p: str, n: int) -> str:
    i = int(p[:4]) * 12 + int(p[5:7]) - 1 + n
    return f"{i // 12:04d}-{i % 12 + 1:02d}"


def main() -> int:
    latest = json.loads((ROOT / "data" / "imports_summary.json").read_text(encoding="utf-8"))["latest_month"]
    last12 = {add_months(latest, -i) for i in range(12)}
    crop_of = {r["hs_code"]: r for r in read_csv("config/crop_hs_codes.csv")}
    duty_rows = read_csv("config/import_duty.csv")
    duty = {r["hs_code"]: float(r["mfn_duty_pct"]) for r in duty_rows if r["mfn_duty_pct"]}
    conf = {r["hs_code"]: r["confidence"] for r in duty_rows}
    free = {(r["hs_code"], r["country"]): r["confidence"] for r in read_csv("config/duty_free_origins.csv")}
    msp = {(r["crop"], r["form"]): r for r in read_csv("config/msp.csv")}

    agg = defaultdict(lambda: {"kg": 0.0, "cr": 0.0, "cr_known": 0.0, "landed_cr": 0.0, "free_cr": 0.0, "unknown_hs": set(), "conf_cr": defaultdict(float)})
    for r in read_csv("data/imports.csv"):
        if r["period"] not in last12:
            continue
        c = crop_of[r["hs_code"]]
        a = agg[(c["crop"], c["form"], c["relation"])]
        kg, cr = float(r["qty_kg"] or 0), float(r["value_inr_cr"] or 0)
        a["kg"] += kg
        a["cr"] += cr
        if (r["hs_code"], r["country"]) in free:
            rate = 0.0
            a["free_cr"] += cr
        else:
            rate = duty.get(r["hs_code"])
        if rate is None:
            if cr:
                a["unknown_hs"].add(r["hs_code"])
            continue
        a["cr_known"] += cr
        a["conf_cr"][free.get((r["hs_code"], r["country"])) or conf[r["hs_code"]]] += cr
        a["landed_cr"] += cr * (1 + rate / 100)

    out = defaultdict(list)
    for (crop, form, relation), a in sorted(agg.items()):
        coverage = a["cr_known"] / a["cr"] if a["cr"] else 0
        ok = coverage >= MIN_COVERAGE and a["kg"]
        per_qtl = lambda cr: round(cr * 1e7 / (a["kg"] / 100))
        landed = per_qtl(a["landed_cr"] / a["cr_known"] * a["cr"]) if ok else None
        m = msp.get((crop, form))
        out[crop].append({
            "form": form, "relation": relation,
            "cif_inr_per_quintal": per_qtl(a["cr"]) if a["kg"] else None,
            "landed_inr_per_quintal": landed,
            "avg_duty_pct": round((a["landed_cr"] / a["cr_known"] - 1) * 100, 1) if ok else None,
            "duty_free_share_pct": round(a["free_cr"] / a["cr"] * 100) if a["cr"] else 0,
            "duty_coverage_pct": round(coverage * 100),
            "duty_confidence": min((k for k, v in a["conf_cr"].items() if v >= MIN_SHARE * a["cr"]), key=RANK.get, default=None) if ok else None,
            "missing_duty_hs": sorted(a["unknown_hs"]),
            "msp_inr_per_quintal": int(m["msp_inr_per_quintal"]) if m else None,
            "msp_season": f"{m['season']} {m['marketing_year']}" if m else None,
            "landed_vs_msp_pct": round((landed / int(m["msp_inr_per_quintal"]) - 1) * 100) if m and landed else None,
        })
    (ROOT / "data" / "landed_prices.json").write_text(json.dumps(
        {"latest_month": latest, "window": f"{add_months(latest, -11)}..{latest}", "crops": out},
        ensure_ascii=False, indent=1), encoding="utf-8")

    print(f"Window {add_months(latest, -11)}..{latest}: Rs per quintal, CIF -> landed (vs MSP)")
    for crop, forms in out.items():
        for x in forms:
            landed = f"{x['landed_inr_per_quintal']:>7,}  duty {x['avg_duty_pct']:>5}%  {x['duty_confidence']:<6}" if x["landed_inr_per_quintal"] else \
                     f"{'-':>7}  duty known for {x['duty_coverage_pct']}% of value"
            print(f"  {crop:<10}{form_label(x):<20}{x['cif_inr_per_quintal'] or 0:>7,} -> {landed}"
                  f"{'  vs MSP ' + format(x['msp_inr_per_quintal'], ',') + ' ' + format(x['landed_vs_msp_pct'], '+') + '%' if x['landed_vs_msp_pct'] is not None else ''}"
                  f"{'  duty-free origins ' + str(x['duty_free_share_pct']) + '%' if x['duty_free_share_pct'] else ''}")
    return 0


def form_label(x: dict) -> str:
    return x["form"] + (" (substitute)" if x["relation"] == "substitute" else "")


if __name__ == "__main__":
    sys.exit(main())
