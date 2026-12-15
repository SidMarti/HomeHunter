import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import towns from './src/data/towns.json' with { type: 'json' };
import agents from './src/data/agents.json' with { type: 'json' };

// Neighborhood pages with no local write-up yet are noindex, so they stay out of the sitemap too.
const thinHoods = new Set(towns.flatMap((t) => t.neighborhoods.filter((n) => !String(n.localTake || '').trim()).map((n) => `/${t.slug}/neighborhoods/${n.slug}/`)));

// Sample agent profiles stay out of the sitemap.
const sampleAgents = new Set(agents.filter((a) => a.sample).map((a) => `/agents/${a.slug}/`));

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
  // Sample homes and per-visitor pages stay out of the sitemap. Remove this filter once real listings are connected.
  integrations: [sitemap({ filter: (page) => !/\/(homes|saved|account)\//.test(page) && ![...thinHoods].some((p) => page.endsWith(p)) && ![...sampleAgents].some((p) => page.endsWith(p)) })],
  trailingSlash: 'always',
  build: { format: 'directory' },
});
