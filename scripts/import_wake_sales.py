#!/usr/bin/env python3
"""Turn Wake County's Qualified_Sales_Past_24Months.xlsx into src/data/listings.records.json.

Source: Wake County Tax Administration, https://services.wake.gov/realdata_extracts/ (public records, updated daily).
Usage:  python3 scripts/import_wake_sales.py path/to/Qualified_Sales_Past_24Months.xlsx [per_town]
Needs:  pip install openpyxl
No owner names are in the source file and none are written out.
"""
import json, sys, datetime, os
import openpyxl

src = sys.argv[1]
per_town = int(sys.argv[2]) if len(sys.argv) > 2 else 60
TOWNS = {'CARY': ('cary-nc', 'Cary'), 'APEX': ('apex-nc', 'Apex'), 'RALEIGH': ('raleigh-nc', 'Raleigh')}

wb = openpyxl.load_workbook(src, read_only=True, data_only=True)
it = wb.worksheets[0].iter_rows(values_only=True)
hdr = next(it)
rows = []
for r in it:
    if r[0] is None:
        break
    rows.append(dict(zip(hdr, r)))

def title(s):
    return ' '.join(w.capitalize() for w in str(s or '').split())

def address(r):
    parts = [r['STREET_NUM'], r['DIRECTIONAL_PREFIX'], r['STREET_NAME'], r['STREET_TYPE'], r['DIRECTIONAL_SUFFIX']]
    a = ' '.join(title(p) if not isinstance(p, int) else str(p) for p in parts if p not in (None, '', 0))
    if r['STREET_MISC']:
        a += f", Unit {str(r['STREET_MISC']).strip()}"
    return a

def home_type(r):
    d = r['DESIGN_STYLE_DESC'] or ''
    return 'Townhome' if d == 'Townhouse' else 'Condo' if d == 'Condo' else 'House'

def fmt_date(d):
    return d.strftime('%B %-d, %Y')

ok = []
for r in rows:
    town = TOWNS.get(r['CORP_LIMIT_DESC'])
    if not town: continue
    if r['SALE_TYPE'] != 'Package' or r['BLDG_USE_DESC'] != 'SINGLFAM': continue     # improved homes only, not land
    if not r['SALE_DATE'] or not (100000 <= (r['SALE_PRICE'] or 0) <= 3000000): continue
    if not r['TOTAL_HEATED_AREA_ATSALE'] and not r['TOTAL_HEATED_AREA']: continue
    if not r['YEAR_BUILT'] or not r['STREET_NAME'] or not r['STREET_NUM']: continue
    ok.append((town, r))

out = []
for key, (slug, name) in TOWNS.items():
    mine = sorted([r for t, r in ok if t[0] == slug], key=lambda r: r['SALE_DATE'], reverse=True)[:per_town]
    seen = set()
    for r in mine:
        if r['REID'] in seen: continue      # one record per parcel (most recent sale)
        seen.add(r['REID'])
        sqft = int(r['TOTAL_HEATED_AREA'] or r['TOTAL_HEATED_AREA_ATSALE'])
        price = int(r['SALE_PRICE'])
        assessed = int(r['PARCEL_ASSD_VALUE_ATSALE'] or r['TOTAL_PROP_VALUE_ASSD'] or 0)
        out.append({
            'id': f"sold-{r['REID']}", 'demo': False, 'record': True, 'status': 'Sold',
            'address': address(r), 'town': slug, 'neighborhood': '', 'state': 'NC', 'zip': r['ZIP'] or '',
            'price': price, 'soldDate': r['SALE_DATE'].strftime('%Y-%m-%d'),
            'assessedAtSale': assessed or None,
            'beds': None, 'baths': None, 'sqft': sqft, 'lotAcres': r['DEEDED_ACREAGE'] or None,
            'yearBuilt': int(r['YEAR_BUILT']), 'type': home_type(r), 'daysOnMarket': None, 'hoaMonthly': None,
            'lat': None, 'lng': None,
            'description': f"Sold on {fmt_date(r['SALE_DATE'])} for ${price:,}. {sqft:,} sq ft, built in {int(r['YEAR_BUILT'])}. "
                           "From Wake County public records. This home is not for sale.",
            'features': [],
        })

path = os.path.join(os.path.dirname(__file__), '..', 'src', 'data', 'listings.records.json')
json.dump(out, open(path, 'w'), indent=1)
print(f"{len(rows):,} sales read, {len(ok):,} usable, wrote {len(out)} records to {os.path.normpath(path)}")
