// Turns public/districts.geojson into SVG paths at build time (no map library, no tiles).
import { readFileSync } from "node:fs";
import { join } from "node:path";

type Ring = number[][];
type Feature = { properties: { lgd_code: string; name: string; state: string }; geometry: { type: string; coordinates: any } };

// The build runs from the repo root; bundled pages lose their own file path, so resolve from there.
const geo = JSON.parse(readFileSync(join(process.cwd(), "public", "districts.geojson"), "utf-8"));
const features: Feature[] = geo.features;

const polygons = (f: Feature): Ring[][] =>
  f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates;

let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
for (const f of features) for (const poly of polygons(f)) for (const [x, y] of poly[0]) {
  minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y);
}
const kx = Math.cos((((minY + maxY) / 2) * Math.PI) / 180); // keep shapes from stretching east-west
export const WIDTH = 800;
const scale = WIDTH / ((maxX - minX) * kx);
export const HEIGHT = Math.round((maxY - minY) * scale);

// Whole pixels and relative steps ("l dx dy") keep the page small; a negative number needs no separator.
const num = (v: number) => (v < 0 ? String(v) : " " + v);
const toPath = (ring: Ring) => {
  let d = "", lx = NaN, ly = NaN;
  for (const [lon, lat] of ring) {
    const x = Math.round((lon - minX) * kx * scale);
    const y = Math.round((maxY - lat) * scale);
    if (Math.abs(x - lx) < 2 && Math.abs(y - ly) < 2) continue; // drop points within a pixel of the last one
    d += d ? num(x - lx) + num(y - ly) : `M${x} ${y}l`;
    lx = x; ly = y;
  }
  return d.endsWith("l") ? "" : d + "z"; // a ring smaller than a pixel is left out
};

export const shapes = features.map((f) => ({
  lgd: f.properties.lgd_code,
  name: f.properties.name,
  d: polygons(f).map((p) => p.map(toPath).join("")).join(""),
}));
