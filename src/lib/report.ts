// Checks a "Report a wrong number" form. No imports, so the tests can load it directly.
export const MAX_TEXT = 500;

export type Report = { page: string; figure: string; problem: string; correct: string; source: string };
export type Checked = { ok: true; report: Report } | { ok: false; bot: boolean };

// Paths as Base.astro gets them: "", "sources/", "officer/", "method/", "crop/<crop>/", "district/<lgd>/", "brief/<lgd>/<crop>/".
export function isKnownPage(path: string, crops: readonly string[], lgds: ReadonlySet<string>): boolean {
  if (path === "" || path === "sources/" || path === "officer/" || path === "method/") return true;
  const p = path.split("/");
  if (p.length === 3 && p[2] === "") {
    if (p[0] === "crop") return crops.includes(p[1]);
    if (p[0] === "district") return lgds.has(p[1]);
  }
  if (p.length === 4 && p[3] === "" && p[0] === "brief") return lgds.has(p[1]) && crops.includes(p[2]);
  return false;
}

const clean = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");

// "website" is a field people don't see; bots fill it in.
export function checkReport(form: FormData, known: (path: string) => boolean): Checked {
  if (clean(form.get("website"))) return { ok: false, bot: true };
  const report = {
    page: clean(form.get("page")),
    figure: clean(form.get("figure")),
    problem: clean(form.get("problem")),
    correct: clean(form.get("correct")),
    source: clean(form.get("source")),
  };
  const tooLong = Object.values(report).some((v) => v.length > MAX_TEXT);
  if (!known(report.page) || !report.problem || tooLong) return { ok: false, bot: false };
  return { ok: true, report };
}
