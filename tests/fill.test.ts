import { test } from "node:test";
import assert from "node:assert/strict";
import { fill } from "../src/lib/fill.ts";

// Values as facts() builds them for tur in Latur (imports up to Sep 2026).
const values = {
  crop: "Tur (arhar)",
  district: "Latur",
  import_data_up_to: "Sep 2026",
  grain_tonnes_12m: 1516847,
  grain_value_inr_crore_12m: 8915.8,
  grain_rise_vs_previous_12m_pct: 42,
  msp_inr_per_quintal: 8450,
  profit_per_acre_at_msp_inr: 9832,
  loss_per_acre_at_import_price_inr: 8269,
  growing_pays_from_import_duty_pct: 20,
};

test("fills names with values in Indian grouping", () => {
  assert.equal(
    fill("{crop} in {district}: {grain_tonnes_12m} tonnes up to {import_data_up_to}.", values),
    "Tur (arhar) in Latur: 15,16,847 tonnes up to Sep 2026.",
  );
});

test("keeps typed numbers that equal a data value, and formats them", () => {
  assert.equal(
    fill("Profit 9832 rupees, worth 8915.8 crore, a 42% rise, pays from 20% duty, last 12 months.", values),
    "Profit 9,832 rupees, worth 8,915.8 crore, a 42% rise, pays from 20% duty, last 12 months.",
  );
});

test("reads Devanagari digits", () => {
  assert.equal(fill("एमएसपी ८४५० रुपये", values), "एमएसपी 8,450 रुपये");
});

test("rejects a wrong number", () => {
  assert.equal(fill("The profit per acre is 98320 rupees.", values), null);
});

test("rejects rounded or converted numbers", () => {
  assert.equal(fill("About 1.5 million tonnes.", values), null);
});

test("rejects a number not in the data", () => {
  assert.equal(fill("Duty applies above 500,000 tonnes.", values), null);
});

test("rejects an unknown name", () => {
  assert.equal(fill("{no_such_name} rupees", values), null);
});

test("rejects a left-over brace", () => {
  assert.equal(fill("Profit {profit_per_acre_at_msp_inr rupees", values), null);
});
