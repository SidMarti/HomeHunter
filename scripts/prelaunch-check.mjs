// Run `npm run prelaunch` any time. Lists what is still unfinished before the site goes live.
import { readFileSync } from 'node:fs';
const site = JSON.parse(readFileSync(new URL('../src/data/site.json', import.meta.url), 'utf8'));
const open = [];
for (const [k, v] of Object.entries(site)) if (typeof v === 'string' && v.startsWith('FILL IN')) open.push(`site.json "${k}" still says FILL IN`);
if (site.dataset !== 'mls') open.push(`Homes shown are "${site.dataset || 'sample'}" data, not live MLS listings. Connect the MLS feed and set dataset to "mls".`);
if (!site.indexable) open.push('Site is still hidden from search engines (indexable: false). Flip it, and edit public/robots.txt, at launch.');
console.log('\nHouse Hunter pre-launch check\n');
if (open.length) { open.forEach((x) => console.log('  [ ] ' + x)); } else console.log('  Nothing open in the site settings.');
console.log('\nSee LAUNCH_CHECKLIST.md for the full list (legal, email, Cloudflare, content).\n');
