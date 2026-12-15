// Maps one SimplyRETS /properties record to a House Hunter listing (same shape as reso-map.mjs).
// Field names come from SimplyRETS's public listing schema. Not yet checked against a live feed.

const TOWNS = { cary: 'cary-nc', apex: 'apex-nc', raleigh: 'raleigh-nc' };
const STATUS = { Active: 'For sale', ActiveUnderContract: 'Pending', Pending: 'Pending', ComingSoon: 'Coming soon', Closed: 'Sold' };

const num = (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
const slug = (s) => String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const typeOf = (p) => {
  const t = `${p.type || ''} ${p.subType || ''} ${p.style || ''}`.toLowerCase();
  return t.includes('condo') || /\bcnd\b/.test(t) ? 'Condo' : t.includes('town') ? 'Townhome' : 'House';
};

export function mapListing(r, now = new Date()) {
  const a = r.address || {}, p = r.property || {}, m = r.mls || {};
  const town = TOWNS[String(a.city || '').toLowerCase().trim()];
  const key = r.mlsId || r.listingId;
  const status = STATUS[String(m.status || '').replace(/\s+/g, '')];
  if (!town || !key || !status) return null;
  const price = num(status === 'Sold' ? r.sales?.closePrice ?? r.listPrice : r.listPrice);
  if (!price) return null;

  const listed = r.listDate || m.originalEntryTimestamp || null;
  const dom = num(m.daysOnMarket) ?? (listed ? Math.max(0, Math.round((now - new Date(listed)) / 864e5)) : null);
  const fee = num(r.association?.fee);
  const freq = String(r.association?.frequency || '');
  const hoaMonthly = fee == null ? null : /annual|year/i.test(freq) ? Math.round(fee / 12) : /quarter/i.test(freq) ? Math.round(fee / 3) : Math.round(fee);
  const lot = num(p.lotSizeArea);
  const lotAcres = lot == null ? null : /acre/i.test(p.lotSizeAreaUnits || '') ? lot : /sq/i.test(p.lotSizeAreaUnits || '') || lot > 500 ? Math.round((lot / 43560) * 100) / 100 : lot;
  const half = num(p.bathsHalf) || 0;
  const baths = num(p.bathsFull) != null ? num(p.bathsFull) + half * 0.5 : null;
  const agent = [r.agent?.firstName, r.agent?.lastName].filter(Boolean).join(' ');

  const out = {
    id: 'mls-' + slug(key),
    mls: true,
    mlsNumber: String(r.mlsId || key),
    status: status === 'For sale' && dom != null && dom <= 7 ? 'New' : status,
    address: [a.streetNumberText || a.streetNumber, a.streetName].filter(Boolean).join(' ') || String(a.full || '').split(',')[0],
    town,
    neighborhood: slug(p.subdivision),
    subdivision: p.subdivision || '',
    state: a.state || 'NC',
    zip: a.postalCode || '',
    price,
    beds: num(p.bedrooms),
    baths,
    sqft: num(p.area),
    lotAcres,
    yearBuilt: num(p.yearBuilt),
    type: typeOf(p),
    daysOnMarket: dom,
    hoaMonthly,
    lat: num(r.geo?.lat),
    lng: num(r.geo?.lng),
    description: String(r.remarks || '').trim(),
    features: [...new Set([...(p.interiorFeatures ? String(p.interiorFeatures).split(/,\s*/) : []), ...(p.exteriorFeatures ? String(p.exteriorFeatures).split(/,\s*/) : [])])].filter(Boolean).slice(0, 12),
    photos: Array.isArray(r.photos) ? r.photos.filter(Boolean) : [],
    listOffice: r.office?.name || '',
    listAgent: agent,
    listedAt: listed,
    modifiedAt: m.lastModified || r.modified || null,
    disclaimer: r.disclaimer || '',
  };
  if (status === 'Sold') out.soldDate = String(r.sales?.closeDate || '').slice(0, 10) || null;
  return out;
}

export const mapAll = (rows, now) => rows.map((r) => mapListing(r, now)).filter(Boolean);
