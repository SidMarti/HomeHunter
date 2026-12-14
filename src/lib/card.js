import { art } from './homeArt.js';
import { money, num, fullAddress, hoodName, townName, listingUrl } from './format.js';

const HEART =
  '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M12 21s-7.5-4.6-9.6-9.2C1 8.6 2.7 5 6.2 5c2 0 3.3 1 3.8 2.1h0C10.5 6 11.8 5 13.8 5c3.5 0 5.2 3.6 3.8 6.8C19.5 16.4 12 21 12 21z" transform="translate(.7 0)"/></svg>';

// One card renderer used on the server (Astro) and in the browser (search page).
export function cardHTML(l) {
  const hood = hoodName(l.town, l.neighborhood);
  const statusClass = l.status === 'Pending' ? ' is-pending' : l.status === 'New' || l.status === 'Coming soon' ? ' is-new' : '';
  return `<article class="hh-card" data-id="${l.id}">
  <a class="hh-card-photo" href="${listingUrl(l)}" aria-label="${fullAddress(l)}">
    ${art(l.id, 0, 'Sample illustration of ' + l.address)}
    <span class="hh-badge${statusClass}">${l.status}</span>
    ${l.demo ? '<span class="hh-badge demo">Sample</span>' : ''}
  </a>
  <button class="hh-heart" type="button" data-save="${l.id}" aria-pressed="false" aria-label="Save ${l.address}">${HEART}</button>
  <a class="hh-card-body" href="${listingUrl(l)}">
    <p class="hh-price">${money(l.price)}</p>
    <p class="hh-facts"><b>${l.beds}</b> bd <i></i> <b>${l.baths}</b> ba <i></i> <b>${num(l.sqft)}</b> sqft</p>
    <p class="hh-addr">${fullAddress(l)}</p>
    <p class="hh-meta">${l.type}${hood ? ' · ' + hood : ' · ' + townName(l.town)}</p>
  </a>
</article>`;
}
