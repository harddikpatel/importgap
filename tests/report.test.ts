import { test } from "node:test";
import assert from "node:assert/strict";
import { isKnownPage, checkReport, MAX_TEXT } from "../src/lib/report.ts";

const crops = ["tur", "soybean"];
const lgds = new Set(["532", "435"]);
const known = (p: string) => isKnownPage(p, crops, lgds);

const form = (fields: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(fields)) f.set(k, v);
  return f;
};

test("knows the site's pages", () => {
  for (const p of ["", "sources/", "officer/", "method/", "crop/tur/", "district/532/", "brief/435/soybean/"]) assert.ok(known(p), p);
});

test("refuses pages that are not on the site", () => {
  for (const p of ["crop/wheat/", "district/999/", "brief/532/wheat/", "crop/tur", "https://example.org/", "../x/", "crop/tur/extra/"]) {
    assert.equal(known(p), false, p);
  }
});

test("accepts a report and tidies the spaces", () => {
  const r = checkReport(form({ page: "crop/tur/", figure: " MSP ", problem: "Old\n  value", correct: "", source: "" }), known);
  assert.deepEqual(r, { ok: true, report: { page: "crop/tur/", figure: "MSP", problem: "Old value", correct: "", source: "" } });
});

test("needs a description of the problem", () => {
  assert.deepEqual(checkReport(form({ page: "crop/tur/", problem: "   " }), known), { ok: false, bot: false });
});

test("refuses text over the limit", () => {
  const long = "x".repeat(MAX_TEXT + 1);
  assert.deepEqual(checkReport(form({ page: "crop/tur/", problem: "wrong", source: long }), known), { ok: false, bot: false });
});

test("refuses an unknown page", () => {
  assert.deepEqual(checkReport(form({ page: "crop/wheat/", problem: "wrong" }), known), { ok: false, bot: false });
});

test("marks a filled hidden field as a bot", () => {
  assert.deepEqual(checkReport(form({ page: "crop/tur/", problem: "wrong", website: "spam" }), known), { ok: false, bot: true });
});
