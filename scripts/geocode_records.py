#!/usr/bin/env python3
"""Adds lat/lng to src/data/listings.records.json using the free US Census batch geocoder.
No key needed. Run it on your own computer (the Claude workspace cannot reach the Census site):
    python3 scripts/geocode_records.py
Untested against the live service. Check a few pins on the map afterwards.
"""
import csv, io, json, sys, urllib.request, uuid

PATH = 'src/data/listings.records.json'
URL = 'https://geocoding.geo.census.gov/geocoder/locations/addressbatch'
TOWN = {'cary-nc': 'Cary', 'apex-nc': 'Apex', 'raleigh-nc': 'Raleigh'}

rows = json.load(open(PATH))
buf = io.StringIO()
w = csv.writer(buf)
for i, r in enumerate(rows):
    w.writerow([i, r['address'], TOWN.get(r['town'], ''), r.get('state', 'NC'), r.get('zip', '')])

boundary = uuid.uuid4().hex
def part(name, value, filename=None):
    h = f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"' + (f'; filename="{filename}"\r\nContent-Type: text/csv' if filename else '')
    return (h + f'\r\n\r\n{value}\r\n').encode()
body = part('addressFile', buf.getvalue(), 'a.csv') + part('benchmark', 'Public_AR_Current') + f'--{boundary}--\r\n'.encode()
req = urllib.request.Request(URL, data=body, headers={'Content-Type': f'multipart/form-data; boundary={boundary}'})
text = urllib.request.urlopen(req, timeout=300).read().decode()

found = 0
for rec in csv.reader(io.StringIO(text)):
    # id, input address, match status, match type, matched address, "lon,lat", tiger id, side
    if len(rec) >= 6 and rec[2] == 'Match' and rec[5]:
        lon, lat = rec[5].split(',')
        rows[int(rec[0])]['lat'], rows[int(rec[0])]['lng'] = round(float(lat), 6), round(float(lon), 6)
        found += 1
json.dump(rows, open(PATH, 'w'), indent=1)
print(f'Matched {found} of {len(rows)} addresses.')
if found < len(rows) * 0.5: sys.exit('Fewer than half matched. Check the output before committing.')
