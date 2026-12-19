// All districts and crops in one CSV, built with the site, for officials who work in spreadsheets.
import type { APIRoute } from "astro";
import { CROPS } from "../lib/i18n";
import { districts, fit, margin, importValueCr, season, importsLatest } from "../lib/data";
import { toCsv } from "../lib/rank";

// Say in every row which figures are official and which are ours, so a copied row keeps it.
const FIT_METHOD = "Calculated by FasalFit, not an official rating: FAO ECOCROP crop ranges vs NASA POWER climate 2001-2025 and ISRIC SoilGrids 2.0 soil at the district centre; rules at /en/method/";
const PROFIT_METHOD = "Calculated by FasalFit from official figures: (price - CACP C2 cost per quintal) x CACP yield, state average; MSP from Union Cabinet decisions (PIB), import price from DGCI&S unit value plus CBIC duty";
const IMPORTS_SOURCE = "Official: DGCI&S foreign trade data via TradeStat";

export const GET: APIRoute = () => {
  const header = [
    "state", "district", "lgd_code", "crop", "season", "fit",
    "profit_at_msp_inr_per_acre_state", "profit_at_import_price_inr_per_acre_state", "cost_basis",
    "india_imports_12m_inr_crore", "imports_up_to",
    "fit_method", "profit_method", "imports_source",
  ];
  const rows = districts.flatMap((d) =>
    CROPS.map((c) => {
      const m = margin(c, d.state);
      return [
        d.state, d.name, d.lgd_code, c, season(c), fit.get(d.lgd_code)?.[c]?.overall ?? "",
        m?.margin_c2_at_msp_inr_per_acre, m?.margin_c2_at_import_inr_per_acre, m?.cost_basis,
        Math.round(importValueCr(c)), importsLatest,
        FIT_METHOD, PROFIT_METHOD, IMPORTS_SOURCE,
      ];
    }),
  );
  return new Response(toCsv(header, rows), { headers: { "Content-Type": "text/csv; charset=utf-8" } });
};
