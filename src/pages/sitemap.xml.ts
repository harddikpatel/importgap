// Every static page in both languages, with each page's other-language twin.
import type { APIRoute } from "astro";
import { LANGS, CROPS } from "../lib/i18n";
import { districts } from "../lib/data";

export const GET: APIRoute = ({ site }) => {
  const paths = [
    "",
    "officer/",
    "sources/",
    "method/",
    ...CROPS.map((c) => `crop/${c}/`),
    ...districts.map((d) => `district/${d.lgd_code}/`),
  ];
  const abs = (lang: string, p: string) => new URL(`/${lang}/${p}`, site).href;
  const urls = paths.flatMap((p) =>
    LANGS.map(
      (lang) =>
        `  <url><loc>${abs(lang, p)}</loc>` +
        LANGS.map((l) => `<xhtml:link rel="alternate" hreflang="${l}" href="${abs(l, p)}"/>`).join("") +
        `</url>`,
    ),
  );
  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    "</urlset>",
    "",
  ].join("\n");
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
};
