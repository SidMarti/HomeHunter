// Scans built HTML (dist/) for fair housing and legal basics. Run: npm run build && npm run test:compliance
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
const DIST = 'dist';
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
let files; try { files = walk(DIST).filter((f) => f.endsWith('.html')); } catch { console.error('Run npm run build first.'); process.exit(2); }
// Phrases that steer or describe people. Reviewed in context: a hit is a stop-and-check, not always a bug.
const RISKY = [/\bfamily[- ]friendly\b/i, /\bgood (neighbou?rhood|schools?) for\b/i, /\bsafe (area|neighbou?rhood|community)\b/i, /\bexclusive (area|neighbou?rhood|community)\b/i, /\bno children\b/i, /\badults only\b/i, /\bwalking distance to (church|synagogue|mosque|temple)\b/i, /\bmaster bedroom\b/i, /\bmasterful\b/i, /\bideal for (young|single|couples|families|retirees|seniors)\b/i, /\bperfect for (young|single|couples|families|retirees|seniors)\b/i, /\b(white|black|hispanic|asian|jewish|christian|muslim) (area|neighbou?rhood|community)\b/i, /\bwheelchair[- ]bound\b/i, /\bdemographic/i, /\bup[- ]and[- ]coming\b/i, /\bbad (area|neighbou?rhood|schools?)\b/i];
const SKIP = /\/(privacy|terms|fair-housing|agent-terms|accessibility|glossary)\//; // pages that must discuss these words
const need = [['Choice Residential', 'brokerage name'], ['Equal Housing', 'equal housing statement']];
const bad = [];
let checked = 0;
for (const f of files) {
  const html = readFileSync(f, 'utf8');
  if (/http-equiv="refresh"/i.test(html) && html.length < 1500) continue; // redirect stubs
  checked++;
  const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ');
  if (!SKIP.test('/' + f.replace(DIST + '/', ''))) for (const re of RISKY) { const m = text.match(re); if (m) bad.push(`${f}: risky wording "${m[0]}"`); }
  for (const [s, label] of need) if (!text.toLowerCase().includes(s.toLowerCase())) bad.push(`${f}: missing ${label}`);
}
// Pages that must carry a disclaimer
const mustHave = ['tools/mortgage-calculator', 'tools/cash-to-close', 'tools/seller-net', 'tools/home-value', 'tools/sold-comps', 'tools/school-lookup', 'financing'];
for (const p of mustHave) { try { if (!readFileSync(join(DIST, p, 'index.html'), 'utf8').includes('hh-disclaimer')) bad.push(`${p}: missing disclaimer`); } catch { bad.push(`${p}: page not built`); } }
console.log(`Checked ${checked} pages.`);
if (bad.length) { console.error(bad.slice(0, 60).join('\n') + (bad.length > 60 ? `\n...and ${bad.length - 60} more` : '')); process.exit(1); }
console.log('Compliance scan passed. This is a keyword check only. It does not replace review by your broker-in-charge or an attorney.');
