import { test } from "node:test";
import assert from "node:assert/strict";
import { rankCrops, toCsv } from "../src/lib/rank.ts";

test("puts better fit first, whatever the profit", () => {
  const order = rankCrops([
    { crop: "a", fit: "possible", profitAtMsp: 20000, importCr: 9000 },
    { crop: "b", fit: "optimal", profitAtMsp: -500, importCr: 10 },
    { crop: "c", fit: "unsuitable", profitAtMsp: 30000, importCr: 9000 },
  ]);
  assert.deepEqual(order, ["b", "a", "c"]);
});

test("within the same fit, higher profit at MSP first, then larger imports", () => {
  const order = rankCrops([
    { crop: "a", fit: "optimal", profitAtMsp: 1000, importCr: 50 },
    { crop: "b", fit: "optimal", profitAtMsp: 5000, importCr: 10 },
    { crop: "c", fit: "optimal", profitAtMsp: 1000, importCr: 900 },
  ]);
  assert.deepEqual(order, ["b", "c", "a"]);
});

test("missing fit and missing profit go last", () => {
  const order = rankCrops([
    { crop: "a", fit: undefined, profitAtMsp: 9000, importCr: 1 },
    { crop: "b", fit: "unsuitable", profitAtMsp: null, importCr: 1 },
    { crop: "c", fit: "unsuitable", profitAtMsp: -100, importCr: 1 },
  ]);
  assert.deepEqual(order, ["c", "b", "a"]);
});

test("writes CSV with quotes where needed", () => {
  assert.equal(toCsv(["name", "n"], [["Ahmadabad", 1], ['Dang, "x"', null]]), 'name,n\r\nAhmadabad,1\r\n"Dang, ""x""",\r\n');
});
