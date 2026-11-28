import { defineConfig } from 'astro/config';

// BASE_PATH lets the same build run at a domain root or under a sub-path (e.g. GitHub Pages /repo/).
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site: process.env.SITE_URL || 'https://example.github.io',
  base,
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  image: { responsiveStyles: false },
  devToolbar: { enabled: false },
});
