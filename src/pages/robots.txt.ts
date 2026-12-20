// Lets search engines read the static pages, keeps them off the pages that call the model or take reports.
import type { APIRoute } from "astro";

export const GET: APIRoute = ({ site }) =>
  new Response(
    [
      "User-agent: *",
      "Disallow: /en/brief/",
      "Disallow: /hi/brief/",
      "Disallow: /en/report/",
      "Disallow: /hi/report/",
      "",
      `Sitemap: ${new URL("/sitemap.xml", site)}`,
      "",
    ].join("\n"),
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
