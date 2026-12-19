// Squarified treemap (Bruls, Huizing and van Wijk): boxes with areas in proportion to their values,
// kept as close to square as the layout allows. Pure, so the home page can lay it out at build time.
export type Box<T> = { x: number; y: number; w: number; h: number; item: T; value: number };

export function treemap<T>(items: { value: number; item: T }[], width: number, height: number): Box<T>[] {
  const total = items.reduce((s, i) => s + i.value, 0);
  const rest = [...items].sort((a, b) => b.value - a.value).map((i) => ({ ...i, area: (i.value / total) * width * height }));
  const out: Box<T>[] = [];
  let x = 0, y = 0, w = width, h = height;
  // Worst aspect ratio of a row laid along a side of the given length.
  const worst = (row: { area: number }[], side: number) => {
    const s = row.reduce((a, r) => a + r.area, 0);
    const max = Math.max(...row.map((r) => r.area));
    const min = Math.min(...row.map((r) => r.area));
    return Math.max((side * side * max) / (s * s), (s * s) / (side * side * min));
  };
  while (rest.length) {
    const side = Math.min(w, h);
    const row = [rest.shift()!];
    while (rest.length && worst([...row, rest[0]], side) <= worst(row, side)) row.push(rest.shift()!);
    const thick = row.reduce((a, r) => a + r.area, 0) / side;
    let off = 0;
    for (const r of row) {
      const len = r.area / thick;
      out.push(w >= h ? { x, y: y + off, w: thick, h: len, item: r.item, value: r.value } : { x: x + off, y, w: len, h: thick, item: r.item, value: r.value });
      off += len;
    }
    if (w >= h) { x += thick; w -= thick; } else { y += thick; h -= thick; }
  }
  return out;
}
