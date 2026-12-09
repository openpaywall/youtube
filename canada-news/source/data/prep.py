# timeline.json + words.json → data.js (absolute times on the new film clock), shifted for the sting/rundown and the part bumpers
import json, re
TL = json.load(open('/home/user/films/canada/timeline.json'))
WD = json.load(open('/home/user/films/canada-news/data/words.json'))
PART = {1: 0, 2: 0, 3: 0, 4: 1, 5: 2, 6: 2, 7: 2, 8: 3, 9: 3, 10: 3}
OPEN, BUMP = 6.0, 3.5
off = lambda ch: OPEN + BUMP * PART[ch]
chs = {c['ch']: c['t'] for c in TL['chapters']}
lines = {}
for l in TL['lines']:
    o = off(l['ch']); w = [[re.sub('[^a-z0-9]', '', x[0].lower()), round(l['t0'] + x[1] + o, 3)] for x in WD.get(l['id'], [])]
    lines[l['id']] = dict(t0=round(l['t0'] + o, 3), t1=round(l['t1'] + o, 3), ch=l['ch'], sub=l['sub'], w=w)
CH = {c: round(t + off(c), 3) for c, t in chs.items()}
bumps = [round(CH[c] - BUMP, 3) for c in (4, 5, 8)]
last = max(l['t1'] for l in lines.values())
closeT = round(last + 1.2, 3); endT = round(closeT + 3.2, 3); dur = round(endT + 6.8, 3)
meta = dict(dur=dur, openEnd=OPEN, bump=BUMP, closeT=closeT, endT=endT, ch=CH, bumps=bumps, off={c: off(c) for c in range(1, 11)})
open('/home/user/films/canada-news/data.js', 'w').write('export const LINES = ' + json.dumps(lines) + ';\nexport const META = ' + json.dumps(meta) + ';\n')
print(meta)
