import towns from '../data/towns.json';

export const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
export const moneyShort = (n) => (n >= 1e6 ? '$' + (n / 1e6).toFixed(n % 1e6 === 0 ? 0 : 2).replace(/0$/, '') + 'M' : '$' + Math.round(n / 1000) + 'K');
export const num = (n) => Number(n).toLocaleString('en-US');

export const townName = (slug) => towns.find((t) => t.slug === slug)?.name ?? slug;
export const hoodName = (townSlug, hoodSlug) =>
  towns.find((t) => t.slug === townSlug)?.neighborhoods.find((n) => n.slug === hoodSlug)?.name ?? '';

export const fullAddress = (l) => `${l.address}, ${townName(l.town)}, ${l.state}`;
export const listingUrl = (l) => `/homes/${l.id}/`;
