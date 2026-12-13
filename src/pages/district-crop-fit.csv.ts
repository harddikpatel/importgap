// All districts and crops in one CSV, built with the site, for officials who work in spreadsheets.
import type { APIRoute } from "astro";
import { CROPS } from "../lib/i18n";
import { districts, fit, margin, importValueCr, season, importsLatest } from "../lib/data";
import { toCsv } from "../lib/rank";

export const GET: APIRoute = () => {
  const header = [
    "state", "district", "lgd_code", "crop", "season", "fit",
    "profit_at_msp_inr_per_acre_state", "profit_at_import_price_inr_per_acre_state", "cost_basis",
    "india_imports_12m_inr_crore", "imports_up_to",
  ];
  const rows = districts.flatMap((d) =>
    CROPS.map((c) => {
      const m = margin(c, d.state);
      return [
        d.state, d.name, d.lgd_code, c, season(c), fit.get(d.lgd_code)?.[c]?.overall ?? "",
        m?.margin_c2_at_msp_inr_per_acre, m?.margin_c2_at_import_inr_per_acre, m?.cost_basis,
        Math.round(importValueCr(c)), importsLatest,
      ];
    }),
  );
  return new Response(toCsv(header, rows), { headers: { "Content-Type": "text/csv; charset=utf-8" } });
};
