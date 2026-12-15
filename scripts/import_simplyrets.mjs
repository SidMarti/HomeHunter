#!/usr/bin/env node
// Pulls listings from SimplyRETS and writes src/data/listings.mls.json.
//
//   SIMPLYRETS_USER=xxx SIMPLYRETS_PASS=yyy node scripts/import_simplyrets.mjs
//   node scripts/import_simplyrets.mjs --input scripts/fixtures/simplyrets-sample.json   (offline test)
//
// Credentials come from the environment only. Never commit them. (simplyrets / simplyrets is SimplyRETS's public demo login.)
import { readFileSync, writeFileSync } from 'node:fs';
import { mapAll } from './lib/simplyrets-map.mjs';

const args = process.argv.slice(2);
const arg = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : null; };
const OUT = arg('--out') || 'src/data/listings.mls.json';
const BASE = process.env.SIMPLYRETS_URL || 'https://api.simplyrets.com/properties';
const SOLD_DAYS = Number(process.env.SOLD_DAYS || 180);
const PAGE = 500;

async function fetchAll() {
  const { SIMPLYRETS_USER: u, SIMPLYRETS_PASS: p } = process.env;
  if (!u || !p) throw new Error('Set SIMPLYRETS_USER and SIMPLYRETS_PASS (or use --input file.json).');
  const auth = 'Basic ' + Buffer.from(`${u}:${p}`).toString('base64');
  const since = new Date(Date.now() - SOLD_DAYS * 864e5).toISOString().slice(0, 10);
  const rows = [];
  // Open listings first, then recent sales.
  for (const q of [{ status: ['Active', 'ActiveUnderContract', 'Pending', 'ComingSoon'] }, { status: ['Closed'], mindate: since }]) {
    for (let offset = 0; ; offset += PAGE) {
      const qs = new URLSearchParams({ limit: String(PAGE), offset: String(offset), type: 'residential' });
      for (const c of ['Cary', 'Apex', 'Raleigh']) qs.append('cities', c);
      for (const s of q.status) qs.append('status', s);
      if (q.mindate) qs.set('mindate', q.mindate);
      const res = await fetch(`${BASE}?${qs}`, { headers: { Authorization: auth, Accept: 'application/json' } });
      if (!res.ok) throw new Error(`SimplyRETS ${res.status}: ${(await res.text()).slice(0, 300)}`);
      const page = await res.json();
      rows.push(...page);
      console.error(`fetched ${rows.length}`);
      if (page.length < PAGE) break;
    }
  }
  return rows;
}

const input = arg('--input');
const rows = input ? JSON.parse(readFileSync(input, 'utf8')) : await fetchAll();
const listings = mapAll(rows);
writeFileSync(OUT, JSON.stringify(listings, null, 1) + '\n');
console.log(`Read ${rows.length} records, wrote ${listings.length} listings to ${OUT} (${rows.length - listings.length} skipped).`);
