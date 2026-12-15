// One place that decides which homes the site shows.
//   site.json "dataset": "sample"  = made-up demo homes
//                        "records" = real recent sales from Wake County public records (not for sale)
//                        "mls"     = real listings from the MLS feed (run scripts/import_spark.mjs first)
import sample from './listings.sample.json';
import records from './listings.records.json';
import mls from './listings.mls.json';
import site from './site.json';

export const isRecords = site.dataset === 'records';
export const isMls = site.dataset === 'mls';
const listings = isMls ? mls : isRecords ? records : sample;
export default listings;

export const hasCoords = listings.some((l) => l.lat != null && l.lng != null);
// The map also works from ZIP codes alone (approximate area bubbles) until exact coordinates are added.
export const hasMap = hasCoords || listings.some((l) => l.zip);
export const hasBeds = listings.some((l) => l.beds != null);
export const notice = isMls ? '' : isRecords
  ? 'Recently sold homes from Wake County public records. These homes are not for sale.'
  : site.showSampleListings ? 'Sample homes only. Not real listings.' : '';
export const defaultHeading = isMls ? 'Homes for sale' : isRecords ? 'Recently sold homes' : 'Homes for sale';
export const featuredHeading = isMls ? 'Homes to start with' : isRecords ? 'Recently sold near you' : 'Homes to start with';
