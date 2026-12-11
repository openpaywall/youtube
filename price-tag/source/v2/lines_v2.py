import re, json, sys
sys.path.insert(0, 'tools')
old = {l['id']: l for l in json.load(open('lines_v1.json'))}
R = [('$2.99', 'Two ninety-nine'), ('$3.49', 'Three forty-nine'), ('$3.69', 'Three sixty-nine')]
SPEED = 1.18
out, ch, n = [], 0, 0
for raw in open('SCRIPT_V2.md'):
    s = raw.strip()
    if s.startswith('## '): ch = int(s[3:].split('·')[0]); n = 0; continue
    if not ch or not s or s.startswith('#'): continue
    m = re.fullmatch(r'\[(c\d\d_\d\d)\]', s)
    if m: L = dict(old[m.group(1)]); L['ch'] = ch; L['speed'] = SPEED; out.append(L); continue
    n += 1; t = s
    for a, b in R: t = t.replace(a, b)
    assert not re.search(r'\d', t), t
    out.append({'id': f'n{ch:02d}_{n:02d}', 'ch': ch, 'sub': s, 'text': t, 'voice': 'bf_emma', 'lang': 'en-gb', 'speed': SPEED, 'asr': t})
for L in out:   # pronunciation / pacing fixes found by the speech check
    if L['id'] == 'c11_18': L['text'] = L['asr'] = L['text'].replace("what we'll spend", 'what we will spend')
    if L['id'] in ('c04_05', 'c04_12'): L['speed'] = 1.12
json.dump(out, open('lines.json', 'w'), indent=1)
print(len(out), 'lines', sum(len(l['text'].split()) for l in out), 'words')
