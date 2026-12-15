import records from '../data/listings.records.json';
const median = (a) => { const v = [...a].sort((x, y) => x - y); const m = v.length >> 1; return v.length ? (v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2) : null; };

// Real numbers for a town from the Wake County sold records. A recent sample, not the whole market.
export function townStats(slug) {
  const s = records.filter((r) => r.town === slug);
  const dates = s.map((r) => r.soldDate).sort();
  return {
    count: s.length,
    from: dates[0] || null,
    to: dates[dates.length - 1] || null,
    medianPrice: median(s.map((r) => r.price)),
    medianPpsf: median(s.filter((r) => r.sqft).map((r) => r.price / r.sqft)),
    medianSqft: median(s.filter((r) => r.sqft).map((r) => r.sqft)),
    medianYearBuilt: median(s.filter((r) => r.yearBuilt).map((r) => r.yearBuilt)),
  };
}

export const SOURCES = {
  osbm: { title: 'NC Office of State Budget and Management: Municipal Population Change', url: 'https://osbm.nc.gov/facts-figures/population-demographics/state-demographer/municipal-population-estimates/municipal-population-change' },
  wakeTax: { title: 'Wake County Tax Administration: qualified real estate sales', url: 'https://www.wake.gov/departments-government/tax-administration' },
};

export const hasTake = (o) => Boolean(o && String(o.localTake || '').trim());
