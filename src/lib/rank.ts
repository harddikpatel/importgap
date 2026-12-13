// Order of crops for one district: fit first, then profit per acre at MSP (state figure), then import value.
// No imports, so the tests can load it directly.
export const FIT_ORDER = ["optimal", "climate_ok", "possible", "needs_irrigation", "unsuitable"];

export type CropFacts = { crop: string; fit: string | undefined; profitAtMsp: number | null | undefined; importCr: number };

export function rankCrops(rows: CropFacts[]): string[] {
  const fitRank = (f: string | undefined) => {
    const i = FIT_ORDER.indexOf(f ?? "");
    return i < 0 ? FIT_ORDER.length : i;
  };
  const profit = (v: number | null | undefined) => (v == null ? -Infinity : v);
  return [...rows]
    .sort((a, b) => fitRank(a.fit) - fitRank(b.fit) || profit(b.profitAtMsp) - profit(a.profitAtMsp) || b.importCr - a.importCr)
    .map((r) => r.crop);
}

const cell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
};

export const toCsv = (header: string[], rows: unknown[][]) =>
  [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
