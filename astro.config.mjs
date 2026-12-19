import sitemap from "@astrojs/sitemap";
import { defineConfig } from "astro/config";
import { ADDRESS } from "./site.config.mjs";

const { origin, pathname } = new URL(ADDRESS);

export default defineConfig({
  site: origin,
  base: pathname,
  trailingSlash: "always",
  output: "static",
  integrations: [sitemap()],
  devToolbar: { enabled: false },
  build: { inlineStylesheets: "always" },
  vite: { build: { target: "es2022", assetsInlineLimit: 0 } },
});
