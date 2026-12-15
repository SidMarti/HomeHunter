// Maps one RESO Web API Property record (what Spark / Doorify MLS returns) to a House Hunter listing.
// Field names are the standard RESO Data Dictionary names. Confirm any MLS-specific ones against the
// live feed once the key arrives (see LAUNCH_CHECKLIST.md).

const TOWNS = { cary: 'cary-nc', apex: 'apex-nc', raleigh: 'raleigh-nc' };

const STATUS = {
  Active: 'For sale',
  'Active Under Contract': 'Pending',
  Pending: 'Pending',
  'Coming Soon': 'Coming soon',
  Closed: 'Sold',
};

const TYPE = (r) => {
  const sub = String(r.PropertySubType || '').toLowerCase();
  if (sub.includes('condo')) return 'Condo';
  if (sub.includes('town')) return 'Townhome';
  return 'House';
};

const num = (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));
const slug = (s) => String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function townSlug(city) {
  return TOWNS[String(city || '').toLowerCase().trim()] || null;
}

export function mapProperty(r, now = new Date()) {
  const town = townSlug(r.City);
  const key = r.ListingKey || r.ListingId;
  if (!town || !key) return null;                       // outside our towns, or no id
  const status = STATUS[r.StandardStatus];
  if (!status) return null;                             // Withdrawn, Expired, Canceled, etc. are never shown
  const price = num(status === 'Sold' ? r.ClosePrice ?? r.ListPrice : r.ListPrice);
  if (!price) return null;
  if (r.InternetEntireListingDisplayYN === false) return null;   // seller opted out of internet display
  if (r.InternetAddressDisplayYN === false) return null;         // address cannot be shown, so skip

  const onMarket = r.OnMarketDate || r.ListingContractDate;
  const dom = num(r.DaysOnMarket) ?? (onMarket ? Math.max(0, Math.round((now - new Date(onMarket)) / 864e5)) : null);
  const photos = (r.Media || [])
    .filter((m) => m.MediaURL && (!m.MediaCategory || /photo/i.test(m.MediaCategory)))
    .sort((a, b) => (num(a.Order) ?? 0) - (num(b.Order) ?? 0))
    .map((m) => m.MediaURL);
  const lotSqft = num(r.LotSizeSquareFeet);
  const lotAcres = num(r.LotSizeAcres) ?? (lotSqft ? Math.round((lotSqft / 43560) * 100) / 100 : null);
  const hoa = num(r.AssociationFee);
  const hoaMonthly = hoa == null ? null : /annual/i.test(r.AssociationFeeFrequency || '') ? Math.round(hoa / 12)
    : /quarter/i.test(r.AssociationFeeFrequency || '') ? Math.round(hoa / 3) : Math.round(hoa);

  const out = {
    id: 'mls-' + slug(key),
    mls: true,
    mlsNumber: r.ListingId || key,
    status: status === 'For sale' && dom != null && dom <= 7 ? 'New' : status,
    address: [r.StreetNumber, r.StreetName, r.StreetSuffix].filter(Boolean).join(' ') || String(r.UnparsedAddress || '').split(',')[0],
    town,
    neighborhood: slug(r.SubdivisionName),
    subdivision: r.SubdivisionName || '',
    state: r.StateOrProvince || 'NC',
    zip: r.PostalCode || '',
    price,
    beds: num(r.BedroomsTotal),
    baths: num(r.BathroomsTotalInteger) != null ? num(r.BathroomsTotalInteger) + (num(r.BathroomsHalf) ? 0.5 * num(r.BathroomsHalf) : 0) : null,
    sqft: num(r.LivingArea),
    lotAcres,
    yearBuilt: num(r.YearBuilt),
    type: TYPE(r),
    daysOnMarket: dom,
    hoaMonthly,
    garage: num(r.GarageSpaces),
    stories: num(r.StoriesTotal),
    pool: r.PoolPrivateYN === true || (Array.isArray(r.PoolFeatures) && r.PoolFeatures.length > 0),
    fireplace: r.FireplaceYN === true || num(r.FireplacesTotal) > 0,
    basement: Array.isArray(r.Basement) ? r.Basement.some((b) => !/none/i.test(b)) : !!r.Basement && !/none/i.test(String(r.Basement)),
    newConstruction: r.NewConstructionYN === true,
    age55: r.SeniorCommunityYN === true,
    priceCutPct: num(r.OriginalListPrice) && num(r.ListPrice) && num(r.OriginalListPrice) > num(r.ListPrice) ? Math.round((1 - num(r.ListPrice) / num(r.OriginalListPrice)) * 1000) / 10 : 0,
    lat: num(r.Latitude),
    lng: num(r.Longitude),
    description: String(r.PublicRemarks || '').trim(),
    features: [...new Set([...(r.InteriorFeatures || []), ...(r.ExteriorFeatures || []), ...(r.Appliances || [])])].slice(0, 12),
    photos,
    listOffice: r.ListOfficeName || '',
    listAgent: r.ListAgentFullName || '',
    listedAt: onMarket || null,
    modifiedAt: r.ModificationTimestamp || null,
  };
  if (status === 'Sold') out.soldDate = String(r.CloseDate || '').slice(0, 10) || null;
  return out;
}

export function mapAll(rows, now) {
  return rows.map((r) => mapProperty(r, now)).filter(Boolean);
}
