import { art, samplePhoto, USE_SAMPLE_PHOTOS } from './homeArt.js';
import { money, num, fullAddress, townName, listingUrl } from './format.js';

const HEART =
  '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C1 8.6 2.7 5 6.2 5c2 0 3.3 1 3.8 2.1h0C10.5 6 11.8 5 13.8 5c3.5 0 5.2 3.6 3.8 6.8C19.5 16.4 12 21 12 21z" transform="translate(.7 0)"/></svg>';

const shortDate = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

// One card renderer used on the server (Astro) and in the browser (search page).
export function cardHTML(l) {
  const statusClass = l.status === 'Sold' ? ' is-sold' : l.status === 'Pending' ? ' is-pending' : l.status === 'New' || l.status === 'Coming soon' ? ' is-new' : '';
  return `<article class="hh-card" data-id="${l.id}">
  <a class="hh-card-photo" href="${listingUrl(l)}" aria-label="${fullAddress(l)}">
    ${l.photos && l.photos.length ? `<img class="hh-listphoto" src="${l.photos[0]}" alt="Photo of ${l.address}" loading="lazy">` : USE_SAMPLE_PHOTOS ? samplePhoto(l.id, 'sm') : art(l.id, 0, 'Illustration of ' + l.address)}
    <span class="hh-badge${statusClass}">${l.status}</span>
    ${l.mls ? '' : l.demo ? '<span class="hh-badge demo">Sample</span>' : l.record ? `<span class="hh-badge demo">${USE_SAMPLE_PHOTOS ? 'Sample photo' : 'Illustration'}</span>` : ''}
  </a>
  <button class="hh-heart" type="button" data-save="${l.id}" aria-pressed="false" aria-label="Save ${l.address}">${HEART}</button>
  <a class="hh-card-body" href="${listingUrl(l)}">
    <p class="hh-price">${money(l.price)}</p>
    <p class="hh-facts">${l.beds != null ? `<b>${l.beds}</b> bd<i></i><b>${l.baths}</b> ba<i></i>` : ''}<b>${num(l.sqft)}</b> sqft${l.beds == null && l.yearBuilt ? `<i></i>Built <b>${l.yearBuilt}</b>` : ''}</p>
    <p class="hh-addr">${l.address}</p>
    <p class="hh-meta">${townName(l.town)} · ${l.type}${l.soldDate ? ' · Sold ' + shortDate(l.soldDate) : ''}</p>
 ${l.mls && l.listOffice ? `<p class="hh-courtesy">Listing courtesy of ${l.listOffice}</p>` : ''}
    <p class="hh-card-stats" data-card-stats="${l.id}" hidden></p>
  </a>
</article>`;
}
