import site from '../data/site.json';
import { REVIEWED, sources } from '../data/pathways.js';

// "December 2026" -> "2026-12"
const MONTHS = ['january','february','march','april','may','june','july','august','september','october','november','december'];
export const reviewedISO = (() => {
  const [m, y] = REVIEWED.toLowerCase().split(' ');
  const i = MONTHS.indexOf(m);
  return i >= 0 && y ? `${y}-${String(i + 1).padStart(2, '0')}` : undefined;
})();

const abs = (base, path) => new URL(path, base).href;

// Site-wide: who we are and how to search us. Added to every page.
export function siteGraph(base) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': abs(base, '/#website'),
        name: site.brand,
        url: abs(base, '/'),
        description: site.tagline,
        publisher: { '@id': abs(base, '/#org') },
        potentialAction: { '@type': 'SearchAction', target: { '@type': 'EntryPoint', urlTemplate: abs(base, '/homes/') + '?q={search_term_string}' }, 'query-input': 'required name=search_term_string' },
      },
      {
        '@type': 'Organization',
        '@id': abs(base, '/#org'),
        name: site.brand,
        url: abs(base, '/'),
        areaServed: ['Cary, NC', 'Apex, NC', 'Raleigh, NC'],
        ...(site.brokerage ? { parentOrganization: { '@type': 'Organization', name: site.brokerage } } : {}),
      },
    ],
  };
}

// One step of the Buy/Sell guides, as an article that cites its official sources.
export function stepArticle(base, path, step) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: step.title,
    description: step.intro,
    url: abs(base, `${path.base}${step.slug}/`),
    inLanguage: 'en-US',
    ...(reviewedISO ? { dateModified: reviewedISO } : {}),
    about: path.title,
    author: { '@id': abs(base, '/#org') },
    publisher: { '@id': abs(base, '/#org') },
    isPartOf: { '@type': 'CreativeWorkSeries', name: path.title, url: abs(base, path.base) },
    citation: (step.sources || []).map((k) => ({ '@type': 'CreativeWork', name: sources[k].title, url: sources[k].url })),
  };
}

// The whole guide as a how-to.
export function pathHowTo(base, path) {
  return {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: path.title,
    description: path.lead,
    ...(reviewedISO ? { dateModified: reviewedISO } : {}),
    step: path.steps.map((s, i) => ({ '@type': 'HowToStep', position: i + 1, name: s.title, text: s.intro, url: abs(base, `${path.base}${s.slug}/`) })),
  };
}

export function glossarySet(base, glossary) {
  return {
    '@context': 'https://schema.org',
    '@type': 'DefinedTermSet',
    name: 'Real estate glossary for North Carolina home buyers and sellers',
    url: abs(base, '/glossary/'),
    hasDefinedTerm: glossary.map(([t, d]) => ({ '@type': 'DefinedTerm', name: t, description: d })),
  };
}

// Only for real MLS listings (never sample or public-record homes).
export function listingSchema(base, l) {
  return {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    name: `${l.address}, ${l.zip ? l.zip : ''}`.trim().replace(/,$/, ''),
    url: abs(base, `/homes/${l.id}/`),
    ...(l.listedAt ? { datePosted: l.listedAt } : {}),
    offers: { '@type': 'Offer', price: l.price, priceCurrency: 'USD' },
    about: {
      '@type': 'SingleFamilyResidence',
      address: { '@type': 'PostalAddress', streetAddress: l.address, addressLocality: l.town.replace('-nc', '').replace(/^./, (c) => c.toUpperCase()), addressRegion: l.state, postalCode: l.zip },
      ...(l.beds != null ? { numberOfBedrooms: l.beds } : {}),
      ...(l.sqft ? { floorSize: { '@type': 'QuantitativeValue', value: l.sqft, unitCode: 'FTK' } } : {}),
      ...(l.yearBuilt ? { yearBuilt: l.yearBuilt } : {}),
      ...(l.photos?.length ? { image: l.photos.slice(0, 3) } : {}),
    },
  };
}

// JSON for a <script type="application/ld+json"> block. Escapes "<" so listing text can never close the script tag.
export const ld = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c');
