"""Build the master district list and the district map for the focus states.

Sources:
- District list: LGD (Local Government Directory), daily snapshot mirrored by
  ramSeraph/opendata as Parquet: https://ramseraph.github.io/opendata/lgd/
- Boundaries: LGD_Districts from ramSeraph/indian_admin_boundaries (CC0 1.0; attribute
  datameet and the original government source, LGD/Bharatmaps).

The LGD district code is the key that every other dataset joins on.

Outputs:
- data/districts.json      one row per district, with centre point and boundary status
- public/districts.geojson simplified boundaries for the web map
"""
import csv
import json
import sys
from pathlib import Path

import pyarrow.parquet as pq
import requests
import shapely

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
UA = {"User-Agent": "Mozilla/5.0 (compatible; importgap/0.1)"}

LGD_META = "https://ramseraph.github.io/opendata/lgd/data/metadata.json"
BOUNDARIES = "https://github.com/ramSeraph/indian_admin_boundaries/releases/download/districts/LGD_Districts.parquet"
STATES = {"24": "Gujarat", "27": "Maharashtra", "23": "Madhya Pradesh"}  # LGD state codes
SIMPLIFY_DEG = 0.005   # about 500 m: plenty for a state-level map, keeps the file small
COORD_DECIMALS = 4


def download(url: str, name: str) -> Path:
    RAW.mkdir(parents=True, exist_ok=True)
    path = RAW / name
    if not path.exists():
        r = requests.get(url, headers=UA, timeout=300)
        r.raise_for_status()
        path.write_bytes(r.content)
    return path


def lgd_districts() -> tuple[list[dict], str]:
    """Today's LGD district list for the focus states, and the date LGD was read."""
    meta = requests.get(LGD_META, headers=UA, timeout=60).json()
    daily = meta["datasets"]["districts"]["daily"]
    path = download(daily["file"]["url"], f"lgd_districts_{daily['observed_on']}.parquet")
    rows = [r for r in pq.read_table(path).to_pylist() if r["state_code"] in STATES]
    return rows, daily["observed_on"]


def boundaries() -> dict[str, shapely.Geometry]:
    """LGD district code -> polygon, for the focus states."""
    table = pq.read_table(download(BOUNDARIES, "LGD_Districts.parquet"),
                          columns=["dist_lgd", "state_lgd", "geometry"])
    out = {}
    for r in table.to_pylist():
        if str(r["state_lgd"]) in STATES:
            out[str(r["dist_lgd"])] = shapely.from_wkb(r["geometry"])
    return out


def new_district_parents() -> dict[str, str]:
    """New district LGD code -> parent district name, for districts the boundary file predates."""
    with open(ROOT / "config" / "new_district_parents.csv", encoding="utf-8") as f:
        return {r["lgd_code"]: r["parent_name"] for r in csv.DictReader(f)}


def display_name(name: str) -> str:
    return name.title() if name.isupper() else name   # LGD has a few all-caps names, e.g. MAUGANJ


def main() -> int:
    districts, observed_on = lgd_districts()
    shapes = boundaries()
    parents = new_district_parents()
    code_by_name = {(d["state_code"], d["district_name"].lower()): d["district_code"] for d in districts}

    rows, features = [], []
    for d in sorted(districts, key=lambda r: (STATES[r["state_code"]], display_name(r["district_name"]))):
        code = d["district_code"]
        geom = shapes.get(code)
        parent_code = None
        if geom is None and code in parents:
            parent_code = code_by_name.get((d["state_code"], parents[code].lower()))
        located = geom if geom is not None else shapes.get(parent_code)
        point = located.representative_point() if located is not None else None   # always inside the shape
        rows.append({
            "lgd_code": code,
            "name": display_name(d["district_name"]),
            "state_code": d["state_code"],
            "state": STATES[d["state_code"]],
            "census_2011_code": d["district_census_2011_code"] if d["district_census_2011_code"] not in ("", "0") else None,
            "lon": round(point.x, COORD_DECIMALS) if point else None,
            "lat": round(point.y, COORD_DECIMALS) if point else None,
            "has_boundary": geom is not None,
            "parent_lgd_code": parent_code,   # set for new districts: map and location use the parent until boundaries catch up
        })
        if geom is not None:
            simple = shapely.set_precision(geom.simplify(SIMPLIFY_DEG, preserve_topology=True), 10 ** -COORD_DECIMALS)
            features.append({
                "type": "Feature",
                "properties": {"lgd_code": code, "name": display_name(d["district_name"]), "state": STATES[d["state_code"]]},
                "geometry": json.loads(shapely.to_geojson(simple)),
            })

    current = {r["lgd_code"] for r in rows}
    missing = [r for r in rows if not r["has_boundary"]]
    unlocated = [r for r in rows if r["lat"] is None]   # new district not yet in new_district_parents.csv
    retired = sorted(set(shapes) - current, key=int)   # boundary exists, district no longer in LGD (split or renamed)

    (ROOT / "data").mkdir(exist_ok=True)
    (ROOT / "public").mkdir(exist_ok=True)
    (ROOT / "data" / "districts.json").write_text(json.dumps(
        {"source": "LGD via ramSeraph/opendata", "lgd_observed_on": observed_on, "districts": rows},
        ensure_ascii=False, indent=1), encoding="utf-8")
    (ROOT / "public" / "districts.geojson").write_text(json.dumps(
        {"type": "FeatureCollection", "features": features}, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8")

    print(f"LGD list read on {observed_on}")
    for code, state in STATES.items():
        n = sum(r["state_code"] == code for r in rows)
        m = sum(r["state_code"] == code and not r["has_boundary"] for r in rows)
        print(f"  {state}: {n} districts, {n - m} with boundary, {m} without")
    name_of = {r["lgd_code"]: r["name"] for r in rows}
    print(f"Districts without a boundary ({len(missing)}): " + ", ".join(
        f"{r['name']} ({r['state']}) -> uses {name_of.get(r['parent_lgd_code'], 'NO PARENT')}" for r in missing))
    print(f"Boundary codes no longer in LGD ({len(retired)}): {', '.join(retired) or '-'}")
    print(f"GeoJSON size: {(ROOT / 'public' / 'districts.geojson').stat().st_size / 1024:.0f} KB")
    if unlocated:
        print("FAIL: add these new districts to config/new_district_parents.csv: "
              + ", ".join(f"{r['name']} ({r['lgd_code']})" for r in unlocated))
        return 1
    return 0 if rows else 1


if __name__ == "__main__":
    sys.exit(main())
