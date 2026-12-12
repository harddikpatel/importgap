// FPO opportunity brief: facts come from data/*.json, the model only writes the words. Server side only.
// The model refers to numbers by name ({key}) and the code fills in the values. A number the model types
// itself must equal a value from the data, or the brief is rejected, so the figures always match the site
// whichever model is used.
import { createAmazonBedrock } from "@ai-sdk/amazon-bedrock";
import { fromNodeProviderChain } from "@aws-sdk/credential-providers";
import { generateText } from "ai";
import { CROP_NAME, type Crop, type Lang } from "./i18n";
import { districts, climate, fit, imports, landed, margin, season, importsLatest } from "./data";

const env = process.env;
export const enabled = () => env.BRIEFS_ENABLED !== "false" && !!env.BEDROCK_MODEL_ID && !!env.BEDROCK_REGION;

// Duty at which profit per acre at the import price reaches zero; 0 when it already pays duty-free.
const breakEvenDuty = (cif: number, price: number, base: number, y: number) =>
  Math.max(0, Math.ceil(((price - base / y) / cif - 1) * 100));

const MONTHS = {
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
  hi: ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"],
};

export function facts(lgd: string, crop: Crop, lang: Lang) {
  const d = districts.find((x) => x.lgd_code === lgd);
  if (!d) return null;
  const c = climate.get(lgd);
  const f = fit.get(lgd)?.[crop];
  const m = margin(crop, d.state);
  const numbers: Record<string, number | string> = {};
  const put = (key: string, v: number | null | undefined) => {
    if (v != null && Number.isFinite(v)) numbers[key] = v;
  };
  // A negative profit is given as a positive loss, so the text never has to show a minus sign.
  const profitOrLoss = (name: string, v: number | null | undefined) =>
    v == null ? undefined : v < 0 ? (put(`loss_${name}`, -v), `loss_${name}`) : (put(`profit_${name}`, v), `profit_${name}`);

  if (c) {
    put("district_rain_per_year_mm", c.rain_annual_mm);
    put("district_rain_june_to_september_mm", c.rain_kharif_mm);
    put("district_mean_temp_kharif_c", c.temp_kharif_c);
    put("district_mean_temp_rabi_c", c.temp_rabi_c);
    put("district_topsoil_ph", c.soil_ph);
  }
  const [y, mo] = importsLatest.split("-");
  Object.assign(numbers, { district: d.name, state: d.state, crop: CROP_NAME[crop][lang], import_data_up_to: `${MONTHS[lang][Number(mo) - 1]} ${y}` });

  const flows = imports[crop].map((r, i) => {
    const p = r.form.replace(/[^a-z]+/gi, "_").toLowerCase();
    const l = landed[crop][i];
    put(`${p}_tonnes_12m`, r.tonnes_12m);
    put(`${p}_value_inr_crore_12m`, r.value_inr_cr_12m);
    const ch = r.tonnes_change_pct;
    if (ch != null) put(ch < 0 ? `${p}_fall_vs_previous_12m_pct` : `${p}_rise_vs_previous_12m_pct`, Math.abs(ch));
    r.top_countries.slice(0, 3).forEach((x: { country: string; share_pct: number }, j: number) => {
      numbers[`${p}_country${j + 1}`] = x.country;
      put(`${p}_country${j + 1}_share_pct`, x.share_pct);
    });
    put(`${p}_landed_inr_per_quintal`, l?.landed_inr_per_quintal);
    put(`${p}_import_duty_pct`, l?.avg_duty_pct);
    return {
      form: r.form,
      top_countries: r.top_countries.slice(0, 3).map((x: { country: string }) => x.country),
      landed_price_known: l?.landed_inr_per_quintal != null,
    };
  });

  let money = null;
  if (m) {
    put("yield_quintal_per_acre", m.yield_qtl_per_acre);
    put("full_cost_c2_inr_per_acre", m.cost_c2_inr_per_acre);
    put("msp_inr_per_quintal", m.msp_inr_per_quintal);
    put("import_price_inr_per_quintal", m.import_inr_per_quintal);
    const atMsp = profitOrLoss("per_acre_at_msp_inr", m.margin_c2_at_msp_inr_per_acre);
    const atImport = profitOrLoss("per_acre_at_import_price_inr", m.margin_c2_at_import_inr_per_acre);
    const l = landed[crop].find((x) => x.relation === "same" && x.landed_inr_per_quintal === m.import_inr_per_quintal);
    const be = l && m.margin_c2_at_import_inr_per_acre != null
      ? breakEvenDuty(l.cif_inr_per_quintal, l.landed_inr_per_quintal, m.margin_c2_at_import_inr_per_acre, m.yield_qtl_per_acre)
      : null;
    if (be != null && be > 0) put("growing_pays_from_import_duty_pct", be);
    money = {
      cost_basis: `${m.cost_basis} state average`,
      at_msp: atMsp ?? "not known",
      at_import_price: atImport ?? "not known",
      growing_pays_at_zero_import_duty: be == null ? "not known" : be === 0,
    };
  }

  return {
    numbers,
    facts: {
      district: d.name,
      state: d.state,
      crop: CROP_NAME[crop][lang],
      season: season(crop),
      imports: flows,
      growing_fit: f?.overall ?? "no data",
      fit_factors: f?.factors,
      soil_texture: c?.texture,
      money_per_acre: money,
    },
  };
}

const fmt = (v: number | string) => (typeof v === "number" ? v.toLocaleString("en-IN") : v);
const toNum = (s: string) =>
  Number(s.replace(/[०-९]/g, (x) => String(x.charCodeAt(0) - 0x0966)).replace(/,/g, ""));

// Fills {key} with its value and shows typed numbers that equal a data value in Indian grouping.
// Returns null for an unknown {key} or a typed number that is not in the data ("12", as in 12 months, is allowed).
export function fill(text: string, values: Record<string, number | string>) {
  const known = new Map<number, number | string>();
  for (const v of Object.values(values)) {
    if (typeof v === "number") known.set(v, v);
    else for (const s of v.match(/\d+/g) ?? []) known.set(Number(s), s);
  }
  known.set(12, "12");
  let bad = false;
  const out = text
    .replace(/\{([a-z0-9_]+)\}/gi, (_, k: string) => {
      if (!(k in values)) bad = true;
      return `\u0000${k in values ? fmt(values[k]) : ""}\u0001`;
    })
    .replace(/(\u0000[^\u0001]*\u0001)|[0-9०-९]+(?:[.,][0-9०-९]+)*/g, (m, filled) => {
      if (filled) return filled;
      const v = known.get(toNum(m));
      if (v == null) bad = true;
      return v == null ? m : String(fmt(v));
    });
  if (bad || /[{}]/.test(out)) return null;
  return out.replace(/[\u0000\u0001]/g, "");
}

const INSTRUCTIONS = {
  en: "Write in plain, simple English.",
  hi: "Write in simple Hindi (Devanagari) that a farmer can read. Keep each {name} exactly as it is, in English letters.",
};

export async function writeBrief(lang: Lang, b: NonNullable<ReturnType<typeof facts>>) {
  const bedrock = createAmazonBedrock({ region: env.BEDROCK_REGION, credentialProvider: fromNodeProviderChain() });
  const instructions = [
    "You write a one-page crop opportunity brief for a Farmer Producer Organisation (FPO) in India.",
    INSTRUCTIONS[lang],
    "The user sends JSON with 'facts' (words) and 'numbers' (name: value).",
    "Wherever a number belongs, write its name in curly braces, for example {msp_inr_per_quintal}; the site puts in the value.",
    "Use only names that are in 'numbers'. Never round, convert or calculate a number (no 'million', no totals).",
    "Write the unit after the name: rupees per quintal, rupees per acre, tonnes, crore rupees, %, mm, degrees C.",
    "A name starting with loss_ is a loss: write 'a loss of {name}'. Do not add a minus sign.",
    "Use only these facts. Do not add any price, scheme name or claim that is not in them. If a fact is missing, say it is not known.",
    "Format: five sections, each starting with a line '## ' and a short heading:",
    "1 the import opportunity, 2 can it grow in this district, 3 money per acre (at MSP, at the import price, and the import duty from which growing pays, or that it pays even at zero duty),",
    "4 risks (import duty changes, rain, prices), 5 next steps.",
    "Under each heading write 2 to 4 short sentences. No tables, no bold, no emoji. About 300 words in total.",
    "End the last section with: check with your Krishi Vigyan Kendra (KVK) before deciding.",
  ].join("\n");
  // A brief that fails the number check is written once more, then given up.
  for (let attempt = 1; attempt <= 2; attempt++) {
    const { text } = await generateText({
      model: bedrock(env.BEDROCK_MODEL_ID!),
      temperature: 0.2,
      maxOutputTokens: 1500,
      instructions,
      prompt: JSON.stringify(b),
    });
    const filled = fill(text, b.numbers);
    if (filled) return filled;
    console.error("brief rejected by number check", { attempt, text });
  }
  throw new Error("brief failed the number check twice");
}
