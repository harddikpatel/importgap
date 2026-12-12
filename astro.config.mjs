import { defineConfig } from "astro/config";

// Static build: every page is generated from data/*.json at build time, no server.
export default defineConfig({
  output: "static",
  trailingSlash: "always",
});
