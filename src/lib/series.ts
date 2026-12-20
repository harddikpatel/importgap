// Monthly import values per crop and the main source countries, from data/imports.csv. Pure, so it runs under plain Node tests.
export type Row = Record<string, string>;

export const parseCsv = (text: string): Row[] => {
  const [head, ...lines] = text.trim().split(/\r?\n/);
  const keys = head.split(",");
  return lines.map((l) => Object.fromEntries(l.split(",").map((v, i) => [keys[i], v])));
};

// The last n months in the file, oldest first.
export const lastMonths = (rows: Row[], n: number) => [...new Set(rows.map((r) => r.period))].sort().slice(-n);

// ₹ crore per month for each crop over the given months.
export function monthly(rows: Row[], cropOf: Record<string, string>, months: string[]): Record<string, number[]> {
  const at = new Map(months.map((m, i) => [m, i]));
  const out: Record<string, number[]> = {};
  for (const r of rows) {
    const i = at.get(r.period);
    const crop = cropOf[r.hs_code];
    if (i == null || !crop || !r.value_inr_cr) continue;
    (out[crop] ??= months.map(() => 0))[i] += Number(r.value_inr_cr);
  }
  return out;
}

// Change of the last 12 months against the 12 before, in whole per cent; null without two full years.
export const yearChange = (series: number[]) => {
  if (series.length < 24) return null;
  const sum = (a: number[]) => a.reduce((s, v) => s + v, 0);
  const prev = sum(series.slice(-24, -12));
  return prev > 0 ? Math.round((sum(series.slice(-12)) / prev - 1) * 100) : null;
};

// DGCI&S short forms that title case alone would not make readable.
const COUNTRY: Record<string, string> = {
  "U ARAB EMTS": "UAE", "U S A": "USA", "U K": "UK", "CHINA P RP": "China", "VIETNAM SOC REP": "Vietnam",
  "TANZANIA REP": "Tanzania", "GUINEA BISSAU": "Guinea-Bissau", "KOREA RP": "South Korea", "RUSSIA": "Russia",
  "COTE D' IVOIRE": "Côte d'Ivoire",
};
export const countryName = (c: string) => COUNTRY[c] ?? c.toLowerCase().replace(/\b\w/g, (x) => x.toUpperCase());

// Top n countries per crop by value over the given months, with their share of the crop's total (unspecified left out of the list).
export function topCountries(rows: Row[], cropOf: Record<string, string>, months: string[], n = 3) {
  const keep = new Set(months);
  const by: Record<string, Map<string, number>> = {};
  for (const r of rows) {
    const crop = cropOf[r.hs_code];
    if (!keep.has(r.period) || !crop || !r.value_inr_cr) continue;
    const m = (by[crop] ??= new Map());
    m.set(r.country, (m.get(r.country) ?? 0) + Number(r.value_inr_cr));
  }
  const out: Record<string, { country: string; share: number }[]> = {};
  for (const [crop, m] of Object.entries(by)) {
    const total = [...m.values()].reduce((s, v) => s + v, 0);
    out[crop] = [...m.entries()]
      .filter(([c]) => c !== "UNSPECIFIED")
      .sort((a, b) => b[1] - a[1])
      .slice(0, n)
      .map(([c, v]) => ({ country: countryName(c), share: Math.round((v / total) * 100) }));
  }
  return out;
}
