import { test } from "node:test";
import assert from "node:assert/strict";
import { breakEvenDuty } from "../src/lib/duty.ts";

test("duty at which profit reaches zero, rounded up", () => {
  // Loss of 1000 per acre at 5 qtl: price must rise 200 to 7200, which is 20% over a CIF of 6000.
  assert.equal(breakEvenDuty(6000, 7000, -1000, 5), 20);
  assert.equal(breakEvenDuty(6000, 7000, -1001, 5), 21);
});

test("null when growing already pays at 0% duty", () => {
  assert.equal(breakEvenDuty(6000, 7000, 5000, 5), null);
  assert.equal(breakEvenDuty(6000, 6000, 0, 5), null);
});
