// Turns public/districts.geojson into SVG paths at build time. No tiles and no map code in the browser.
// Where neighbours share a border in the source, TopoJSON simplifies it once for both. Most borders in the
// source are drawn twice with slightly different points, so the component hides sub-pixel gaps when drawing.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { geoConicEqualArea, geoPath } from "d3-geo";
import { topology } from "topojson-server";
import { presimplify, quantile, simplify } from "topojson-simplify";
import { feature, merge } from "topojson-client";

type Props = { lgd_code: string; name: string; state: string };

// The build runs from the repo root; bundled pages lose their own file path, so resolve from there.
const geo = JSON.parse(readFileSync(join(process.cwd(), "public", "districts.geojson"), "utf-8"));

// d3-geo wants outer rings clockwise (in lon/lat), holes anticlockwise; fix any ring that is the other way.
const area = (r: number[][]) => r.reduce((s, [x, y], i) => (i ? s + (r[i - 1][0] * y - x * r[i - 1][1]) : s), 0);
const rewind = (poly: number[][][]) => poly.map((r, i) => ((area(r) < 0) === (i === 0) ? r : [...r].reverse()));
for (const f of geo.features) {
  const g = f.geometry;
  g.coordinates = g.type === "Polygon" ? rewind(g.coordinates) : g.coordinates.map(rewind);
}

let topo: any = presimplify(topology({ districts: geo }, 1e5));
topo = simplify(topo, quantile(topo, 0.85)); // keep the 15% of points that carry the most shape
const obj = topo.objects.districts;
const all = feature(topo, obj) as any;

export const WIDTH = 800;
const projection = geoConicEqualArea().parallels([16, 24]).rotate([-76, 0]).fitWidth(WIDTH - 16, all);
projection.translate([projection.translate()[0] + 8, projection.translate()[1] + 8]);
const path = geoPath(projection);
export const HEIGHT = Math.ceil(path.bounds(all)[1][1] + 8);

// Whole pixels and relative steps ("l dx dy") keep the page small; a negative number needs no separator.
const num = (v: number) => (v < 0 ? String(v) : " " + v);
const toPath = (ring: number[][], tol = 2) => {
  let d = "", lx = NaN, ly = NaN;
  for (const p of ring) {
    const [x, y] = projection(p as [number, number])!.map(Math.round);
    if (Math.abs(x - lx) < tol && Math.abs(y - ly) < tol) continue; // drop points within tol pixels of the last one
    d += d ? num(x - lx) + num(y - ly) : `M${x} ${y}l`;
    lx = x; ly = y;
  }
  return d.endsWith("l") ? "" : d + "z"; // a ring smaller than a pixel is left out
};
const rings = (g: { type: string; coordinates: any }): number[][][] => (g.type === "Polygon" ? g.coordinates : g.coordinates.flat());

export const shapes = all.features.map((f: { properties: Props; geometry: any }) => ({
  lgd: f.properties.lgd_code,
  name: f.properties.name,
  state: f.properties.state,
  d: rings(f.geometry).map((r) => toPath(r)).join(""),
  box: path.bounds(f as any).flat().map(Math.round) as [number, number, number, number], // x0 y0 x1 y1
}));

// One label per state, at the centre of its area.
export const stateLabels = [...new Set<string>(geo.features.map((f: { properties: Props }) => f.properties.state))].map((state) => {
  const [x, y] = path.centroid(merge(topo, obj.geometries.filter((g: any) => g.properties.state === state)) as any);
  return { state, x: Math.round(x), y: Math.round(y) };
});

// Each state as one outline, for the small locator map on district pages; coarser, as it is drawn small.
export const stateOutline: Record<string, string> = Object.fromEntries(
  stateLabels.map(({ state }) => [state, rings(merge(topo, obj.geometries.filter((g: any) => g.properties.state === state)) as any).map((r) => toPath(r, 6)).join("")]), // drawn about a third of full size
);

// Coarser district shapes for the small per-crop maps on the officer page (drawn at about a quarter of full size).
export const miniShapes = all.features.map((f: { properties: Props; geometry: any }) => ({
  lgd: f.properties.lgd_code,
  d: rings(f.geometry).map((r) => toPath(r, 5)).join(""),
}));
