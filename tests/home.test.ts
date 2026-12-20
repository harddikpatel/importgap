import { test } from "node:test";
import assert from "node:assert/strict";
import { treemap } from "../src/lib/treemap.ts";
import { parseCsv, lastMonths, monthly, yearChange, topCountries, countryName } from "../src/lib/series.ts";

test("treemap fills the box, with each area in proportion to its value", () => {
  const items = [70, 35, 19, 9, 8, 8, 3, 1].map((v, i) => ({ value: v, item: i }));
  const boxes = treemap(items, 1000, 440);
  const total = items.reduce((s, i) => s + i.value, 0);
  assert.equal(boxes.length, items.length);
  const area = boxes.reduce((s, b) => s + b.w * b.h, 0);
  assert.ok(Math.abs(area - 1000 * 440) < 1e-6);
  for (const b of boxes) {
    assert.ok(Math.abs((b.w * b.h) / (1000 * 440) - b.value / total) < 1e-9);
    assert.ok(b.x >= -1e-9 && b.y >= -1e-9 && b.x + b.w <= 1000 + 1e-6 && b.y + b.h <= 440 + 1e-6);
  }
});

const CSV = `period,hs_code,country,qty_kg,value_inr_cr,flag
2024-01,A,CANADA,1,10,R
2024-01,A,U ARAB EMTS,1,5,R
2024-02,B,CANADA,1,3,R
2024-02,A,UNSPECIFIED,1,20,R
2024-02,A,HUNGARY,10,,R`;

test("monthly sums ₹ crore per crop and month, and skips blank values", () => {
  const rows = parseCsv(CSV);
  const months = lastMonths(rows, 24);
  assert.deepEqual(months, ["2024-01", "2024-02"]);
  assert.deepEqual(monthly(rows, { A: "tur", B: "urad" }, months), { tur: [15, 20], urad: [0, 3] });
});

test("top countries leave out unspecified and use readable names", () => {
  const rows = parseCsv(CSV);
  const top = topCountries(rows, { A: "tur" }, lastMonths(rows, 24), 2);
  assert.deepEqual(top.tur, [{ country: "Canada", share: 29 }, { country: "UAE", share: 14 }]);
  assert.equal(countryName("GUINEA BISSAU"), "Guinea-Bissau");
  assert.equal(countryName("SOUTH AFRICA"), "South Africa");
  assert.equal(countryName("COTE D' IVOIRE"), "Côte d'Ivoire");
});

test("year change compares the last 12 months with the 12 before", () => {
  assert.equal(yearChange([...Array(12).fill(1), ...Array(12).fill(1.5)]), 50);
  assert.equal(yearChange(Array(12).fill(1)), null);
});
