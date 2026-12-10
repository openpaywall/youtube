"""Fetch Commons files as 1920px thumbnails, with licence/author from extmetadata. Paced; logs to SOURCES.jsonl.
usage: python3 tools/thumbfetch.py name1='File:...' name2='File:...'"""
import sys, json, time, urllib.request, urllib.parse, re, os
UA = 'PriceTagDocumentary/1.0 (non-commercial research; python-urllib)'
def get(u):
    for i in range(8):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA}), timeout=60).read()
        except urllib.error.HTTPError as e:
            if e.code != 429: raise
            time.sleep(30 + 15 * i)
    raise SystemExit('rate limited: ' + u)
os.makedirs('raw', exist_ok=True)
for arg in sys.argv[1:]:
    name, f = arg.split('=', 1)
    if os.path.exists(f'raw/{name}.jpg'): continue
    q = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode({'action': 'query', 'titles': f, 'prop': 'imageinfo', 'iiprop': 'url|extmetadata|size', 'iiurlwidth': 1920, 'format': 'json'})
    p = next(iter(json.loads(get(q))['query']['pages'].values())); ii = p['imageinfo'][0]; md = ii['extmetadata']
    lic = md.get('LicenseShortName', {}).get('value', ''); art = re.sub('<[^>]+>', '', md.get('Artist', {}).get('value', '')).strip()
    if not re.search(r'CC0|Public domain|CC BY \d|CC BY-\d|^CC BY$', lic) or 'SA' in lic: print('SKIP licence', name, lic); continue
    time.sleep(4); open(f'raw/{name}.jpg', 'wb').write(get(ii.get('thumburl') or ii['url']))
    rec = {'name': name, 'file': f, 'page': ii['descriptionurl'], 'license': lic, 'author': art, 'size': [ii['width'], ii['height']]}
    open('SOURCES.jsonl', 'a').write(json.dumps(rec) + '\n'); print('ok', name, lic, art[:50]); time.sleep(8)
