"""Long-term climate and topsoil per district, at the district's centre point.

Sources (no key needed):
- Climate: NASA POWER climatology API, monthly averages 2001-2025 (MERRA-2 based, about 50 km grid).
  https://power.larc.nasa.gov/docs/services/api/temporal/climatology/
- Soil: ISRIC SoilGrids 2.0 (250 m), 0-30 cm, CC BY 4.0. Fair use: at most 5 calls a minute.
  https://rest.isric.org/soilgrids/v2.0/docs

One point per district is a rough summary: good enough for "can this crop grow here at all",
not for a field decision. Raw answers are cached in data/raw/, so a rerun only fetches what is missing.

Input:   data/districts.json
Output:  data/district_climate_soil.json
"""
import json
import sys
import time
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
UA = {"User-Agent": "Mozilla/5.0 (compatible; importgap/0.1)"}
POWER = "https://power.larc.nasa.gov/api/temporal/climatology/point"
SOIL = "https://rest.isric.org/soilgrids/v2.0/properties/query"
SOIL_PAUSE_S = 13   # stays under 5 calls a minute
MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"]
DAYS = dict(zip(MONTHS, [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]))
KHARIF_RAIN, KHARIF_TEMP = ["JUN", "JUL", "AUG", "SEP"], ["JUN", "JUL", "AUG", "SEP", "OCT"]
RABI_RAIN, RABI_TEMP = ["OCT", "NOV", "DEC", "JAN", "FEB"], ["NOV", "DEC", "JAN", "FEB"]
DEPTHS = {"0-5cm": 5, "5-15cm": 10, "15-30cm": 15}   # cm thickness, for a 0-30 cm weighted mean


def fetch(url: str, params: dict, path: Path, pause: float) -> dict:
    if path.exists():
        return json.loads(path.read_text(encoding="utf-8"))
    for attempt in range(1, 5):
        try:
            r = requests.get(url, params=params, headers=UA, timeout=120)
        except (requests.Timeout, requests.ConnectionError):   # slow or dropped: back off and retry
            time.sleep(60 * attempt)
            continue
        if r.status_code == 429 or r.status_code >= 500:   # rate limit or server trouble: back off
            time.sleep(60 * attempt)
            continue
        r.raise_for_status()
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(r.text, encoding="utf-8")
        time.sleep(pause)
        return r.json()
    raise RuntimeError(f"No answer from {url} for {path.stem}")


def climate(p: dict) -> dict:
    rain = {m: p["PRECTOTCORR"][m] * DAYS[m] for m in MONTHS}   # mm/day -> mm per month
    t = p["T2M"]
    mean = lambda ms: round(sum(t[m] for m in ms) / len(ms), 1)
    return {
        "rain_annual_mm": round(sum(rain.values())),
        "rain_kharif_mm": round(sum(rain[m] for m in KHARIF_RAIN)),
        "rain_rabi_mm": round(sum(rain[m] for m in RABI_RAIN)),
        "temp_annual_c": round(t["ANN"], 1),
        "temp_kharif_c": mean(KHARIF_TEMP),
        "temp_rabi_c": mean(RABI_TEMP),
        "temp_hottest_month_c": round(max(t[m] for m in MONTHS), 1),
        "temp_coldest_month_c": round(min(t[m] for m in MONTHS), 1),
        "temp_min_c": round(p["T2M_MIN"]["ANN"], 1),   # lowest daily minimum in the period
    }


def soil(layers: list) -> dict:
    out = {}
    for layer in layers:
        vals = [(d["values"]["mean"], DEPTHS[d["label"]]) for d in layer["depths"] if d["values"]["mean"] is not None]
        if not vals:
            out[layer["name"]] = None
            continue
        out[layer["name"]] = sum(v * w for v, w in vals) / sum(w for _, w in vals) / layer["unit_measure"]["d_factor"]
    if out.get("phh2o") is None:
        return {"soil_ph": None, "clay_pct": None, "sand_pct": None, "soc_g_per_kg": None, "texture": None}
    clay, sand = out["clay"], out["sand"]
    texture = "heavy" if clay >= 35 else "light" if sand >= 60 and clay < 20 else "medium"
    return {"soil_ph": round(out["phh2o"], 1), "clay_pct": round(clay), "sand_pct": round(sand),
            "soc_g_per_kg": round(out["soc"], 1), "texture": texture}


def main() -> int:
    districts = json.loads((ROOT / "data" / "districts.json").read_text(encoding="utf-8"))["districts"]
    rows = []
    for n, d in enumerate(districts, 1):
        lon, lat, code = d["lon"], d["lat"], d["lgd_code"]
        c = fetch(POWER, {"parameters": "PRECTOTCORR,T2M,T2M_MIN", "community": "AG", "longitude": lon,
                          "latitude": lat, "format": "JSON"}, RAW / "climate" / f"{code}.json", 1.0)
        s = fetch(SOIL, [("lon", lon), ("lat", lat), *[("property", p) for p in ("phh2o", "clay", "sand", "soc")],
                         *[("depth", x) for x in DEPTHS], ("value", "mean")], RAW / "soil" / f"{code}.json", SOIL_PAUSE_S)
        rows.append({"lgd_code": code, "name": d["name"], "state": d["state"],
                     **climate(c["properties"]["parameter"]), **soil(s["properties"]["layers"])})
        print(f"  {n}/{len(districts)} {d['state'][:3]} {d['name']}", flush=True)

    (ROOT / "data" / "district_climate_soil.json").write_text(json.dumps({
        "climate_source": "NASA POWER climatology 2001-2025, district centre point",
        "soil_source": "ISRIC SoilGrids 2.0, 0-30 cm weighted mean, district centre point (CC BY 4.0)",
        "districts": rows}, ensure_ascii=False, indent=1), encoding="utf-8")
    no_soil = [r["name"] for r in rows if r["soil_ph"] is None]
    print(f"Districts: {len(rows)}; without soil data at the centre point: {len(no_soil)} {no_soil}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
