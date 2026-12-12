// Puts real values into a brief and checks every number in it. No imports, so tests run with plain Node.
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
