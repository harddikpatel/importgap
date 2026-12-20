// Reads the pipeline output in data/ at build time.
import districtsJson from "../../data/districts.json";
import climateJson from "../../data/district_climate_soil.json";
import suitabilityJson from "../../data/suitability.json";
import marginsJson from "../../data/crop_margins.json";
import importsJson from "../../data/imports_summary.json";
import landedJson from "../../data/landed_prices.json";
import areaJson from "../../data/district_area.json";
import { CROPS, type Crop } from "./i18n";
import importsCsv from "../../data/imports.csv?raw";
import hsCsv from "../../config/crop_hs_codes.csv?raw";
import { parseCsv, lastMonths, monthly, topCountries } from "./series";

export type District = { lgd_code: string; name: string; state: string; lon: number; lat: number; has_boundary: boolean };
export type Climate = (typeof climateJson.districts)[number];
export type Fit = { overall: string; factors: Record<string, string>; texture_listed: boolean | null };
export type Margin = (typeof marginsJson.rows)[number];

export const STATES = ["Gujarat", "Maharashtra", "Madhya Pradesh"];

export const districts: District[] = [...districtsJson.districts].sort(
  (a, b) => STATES.indexOf(a.state) - STATES.indexOf(b.state) || a.name.localeCompare(b.name),
);
export const climate = new Map(climateJson.districts.map((d) => [d.lgd_code, d]));
export const fit = new Map(
  suitabilityJson.districts.map((d) => [d.lgd_code, d.crops as unknown as Record<Crop, Fit>]),
);

export const imports = importsJson.crops as Record<Crop, any[]>;
export const landed = landedJson.crops as Record<Crop, any[]>;
export const importsWindow = importsJson.window;
export const importsLatest = importsJson.latest_month;

export const margin = (crop: Crop, state: string): Margin | undefined =>
  marginsJson.rows.find((r) => r.crop === crop && r.state === state);

export const importValueCr = (crop: Crop) => imports[crop].reduce((s, r) => s + r.value_inr_cr_12m, 0);
export const importTonnes = (crop: Crop) => imports[crop].reduce((s, r) => s + r.tonnes_12m, 0);
export const totalImportCr = CROPS.reduce((s, c) => s + importValueCr(c), 0);

// Same rule as pipeline/margins.py: smaller flows (seed for sowing) would mislead.
export const MIN_IMPORT_T = 50_000;

// Landed price vs MSP for the form a farmer sells (grain or seed), only for real import flows.
export const importVsMsp = (crop: Crop): number | null => {
  const l = landed[crop].find((r) => r.msp_inr_per_quintal != null);
  if (!l) return null;
  const tonnes = imports[crop].find((r) => r.form === l.form && r.relation === l.relation)?.tonnes_12m ?? 0;
  return tonnes >= MIN_IMPORT_T ? l.landed_vs_msp_pct : null;
};

// Hectares a year under the crop (DES, mean of areaYears). null: district formed after those years; undefined: crop not in DES.
export const areaHa = (lgd: string, crop: Crop): number | null | undefined =>
  (areaJson.area_ha as Record<string, Record<string, number | null>>)[lgd]?.[crop];
export const areaYears = areaJson.years;
export const areaYearsText = (lang: "en" | "hi") => (lang === "hi" ? areaYears.replace(" to ", " से ") : areaYears);
export const areaCheck = areaJson.check as Record<string, { area_ha: number; share: Record<string, number> }>;

export const season = (crop: Crop) =>
  crop === "cashew" || crop === "dates" ? "perennial" : ["chana", "masoor", "mustard"].includes(crop) ? "rabi" : "kharif";

// Monthly imports per crop (₹ crore, last 24 months) and the main source countries over the last 12.
const importRows = parseCsv(importsCsv);
const cropOfHs = Object.fromEntries(parseCsv(hsCsv).map((r) => [r.hs_code, r.crop]));
export const months24 = lastMonths(importRows, 24);
export const monthlyCr = monthly(importRows, cropOfHs, months24) as Record<Crop, number[]>;
export const sources = topCountries(importRows, cropOfHs, months24.slice(-12)) as Record<Crop, { country: string; share: number }[]>;
