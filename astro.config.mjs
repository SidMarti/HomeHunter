import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Set SITE_URL in your build environment (Cloudflare Pages > Settings > Variables)
const site = process.env.SITE_URL || 'https://househunt.example';

export default defineConfig({
  site,
  integrations: [sitemap()],
  trailingSlash: 'always',
  build: { format: 'directory' },
});
