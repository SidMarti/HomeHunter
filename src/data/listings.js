// One place that decides which homes the site shows.
//   site.json "dataset": "sample"  = made-up demo homes
//                        "records" = real recent sales from Wake County public records (not for sale)
// When the MLS feed is connected, add an "mls" dataset here.
import sample from './listings.sample.json';
import records from './listings.records.json';
import site from './site.json';

export const isRecords = site.dataset === 'records';
const listings = isRecords ? records : sample;
export default listings;

export const hasCoords = listings.some((l) => l.lat != null && l.lng != null);
export const hasBeds = listings.some((l) => l.beds != null);
export const notice = isRecords
  ? 'Recently sold homes from Wake County public records. These homes are not for sale.'
  : site.showSampleListings ? 'Sample homes only. Not real listings.' : '';
export const defaultHeading = isRecords ? 'Recently sold homes' : 'Homes for sale';
export const featuredHeading = isRecords ? 'Recently sold near you' : 'Homes to start with';
