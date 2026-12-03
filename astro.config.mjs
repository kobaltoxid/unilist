// @ts-check
import { defineConfig } from 'astro/config';

// Fully static build: every page is pre-rendered to HTML and served by
// Cloudflare Workers Static Assets (free + unlimited requests).
export default defineConfig({
  site: 'https://unilist.bg',
  output: 'static',
  trailingSlash: 'ignore',
  build: { format: 'directory' },
});
