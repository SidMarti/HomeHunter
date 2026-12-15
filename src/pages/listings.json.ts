import listings from '../data/listings.js';

// Slim copy of the listings for the search page, saved page and the Worker. Built at deploy time so the
// big text fields (descriptions, feature lists, extra photos) never ship to the browser.
export function GET() {
  const slim = listings.map((l: any) => {
    const { description, features, listAgent, photos, modifiedAt, listedAt, ...rest } = l;
    return { ...rest, ...(photos?.length ? { photos: [photos[0]] } : {}) };
  });
  return new Response(JSON.stringify(slim), { headers: { 'Content-Type': 'application/json' } });
}
