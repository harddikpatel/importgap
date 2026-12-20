import { defineConfig } from "astro/config";
import amplify from "@aws-amplifygen3/adapter-astro";

// Brief settings (see .env.example) come from .env on your computer and from the Amplify environment when deployed.
try {
  process.loadEnvFile();
} catch {}

// Pages are generated from data/*.json at build time; only the brief page runs on the server.
export default defineConfig({
  // Absolute links in link previews, canonical tags and the sitemap. Set SITE_URL if production gets another address.
  site: process.env.SITE_URL || "https://fasalfit.amplify.app",
  output: "static",
  // Amplify passes server routes their path without the trailing slash, so "always" would redirect forever.
  trailingSlash: "ignore",
  adapter: amplify(),
});
