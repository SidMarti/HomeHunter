#!/usr/bin/env node
// Pulls listings from the Spark RESO Web API (Doorify MLS) and writes src/data/listings.mls.json.
//
//   SPARK_ACCESS_TOKEN=xxxx node scripts/import_spark.mjs          # live pull
//   node scripts/import_spark.mjs --input scripts/fixtures/reso-sample.json   # offline test
//
// The token is read from the environment only. Never put it in the repo.
import { readFileSync, writeFileSync } from 'node:fs';
import { mapAll } from './lib/reso-map.mjs';

const args = process.argv.slice(2);
const arg = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };
const OUT = arg('--out') || 'src/data/listings.mls.json';
const BASE = process.env.SPARK_API_URL || 'https://replication.sparkapi.com/Reso/OData/Property';
const SOLD_DAYS = Number(process.env.SPARK_SOLD_DAYS || 180);

async function fetchAll() {
  const token = process.env.SPARK_ACCESS_TOKEN;
  if (!token) throw new Error('Set SPARK_ACCESS_TOKEN (or use --input file.json).');
  const since = new Date(Date.now() - SOLD_DAYS * 864e5).toISOString().slice(0, 10);
  const filter = [
    "(City eq 'Cary' or City eq 'Apex' or City eq 'Raleigh')",
    "PropertyType eq 'Residential'",
    `(StandardStatus eq 'Active' or StandardStatus eq 'Active Under Contract' or StandardStatus eq 'Pending' or StandardStatus eq 'Coming Soon' or (StandardStatus eq 'Closed' and CloseDate ge ${since}))`,
  ].join(' and ');
  let url = `${BASE}?$filter=${encodeURIComponent(filter)}&$expand=Media&$top=200`;
  const rows = [];
  while (url) {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' } });
    if (!res.ok) throw new Error(`Spark API ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const body = await res.json();
    rows.push(...(body.value || []));
    url = body['@odata.nextLink'] || null;
    console.error(`fetched ${rows.length}`);
  }
  return rows;
}

const input = arg('--input');
const rows = input ? JSON.parse(readFileSync(input, 'utf8')).value ?? JSON.parse(readFileSync(input, 'utf8')) : await fetchAll();
const listings = mapAll(rows);
// Never replace good data with nothing: a build that fails here keeps the last good site live.
if (!input && listings.length === 0) { console.error('Spark returned no usable listings. Not overwriting ' + OUT); process.exit(1); }
writeFileSync(OUT, JSON.stringify(listings, null, 1) + '\n');
console.log(`Read ${rows.length} records, wrote ${listings.length} listings to ${OUT} (${rows.length - listings.length} skipped).`);
