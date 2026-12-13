import { test } from "node:test";
import assert from "node:assert/strict";
import { farmProfit } from "../src/lib/farm.ts";

// Chana, Gujarat state averages: 6.43 q/acre, C2 cost 28,557, MSP 5,958, import price 5,301.
test("profit per acre at MSP and at the import price", () => {
  const r = farmProfit({ yieldQ: 6.43, costPerAcre: 28557, acres: 1, msp: 5958, importPrice: 5301 })!;
  assert.equal(Math.round(r.atMsp), 9753);
  assert.equal(Math.round(r.atImport!), 5528);
});

test("own numbers and area", () => {
  const r = farmProfit({ yieldQ: 8, costPerAcre: 30000, acres: 50, msp: 5958, importPrice: 5301 })!;
  assert.equal(r.atMsp, 8 * 5958 - 30000);
  assert.equal(r.totalAtMsp, (8 * 5958 - 30000) * 50);
  assert.equal(r.totalAtImport, (8 * 5301 - 30000) * 50);
});

test("no import price means no import profit", () => {
  const r = farmProfit({ yieldQ: 5, costPerAcre: 20000, acres: 10, msp: 7000, importPrice: null })!;
  assert.equal(r.atImport, null);
  assert.equal(r.totalAtImport, null);
});

test("refuses negative or missing numbers", () => {
  assert.equal(farmProfit({ yieldQ: -1, costPerAcre: 0, acres: 1, msp: 5000, importPrice: null }), null);
  assert.equal(farmProfit({ yieldQ: NaN, costPerAcre: 0, acres: 1, msp: 5000, importPrice: null }), null);
});
