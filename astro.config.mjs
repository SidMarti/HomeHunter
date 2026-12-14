import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// SITE_URL (Cloudflare Pages > Settings > Variables) should be the final address,
// e.g. https://homehunter.pages.dev. A missing https:// is added; an unusable
// value falls back to a placeholder so the build never fails on it.
function resolveSite() {
  let v = (process.env.SITE_URL || '').trim().replace(/\/+$/, '');
  if (!v) return 'https://househunt.example';
  if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
  try { return new URL(v).origin; } catch { return 'https://househunt.example'; }
}

export default defineConfig({
  site: resolveSite(),
  integrations: [sitemap()],
  trailingSlash: 'always',
  build: { format: 'directory' },
});
