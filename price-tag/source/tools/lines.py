import re, json
R = [('Washington, D.C.', 'Washington, D C'), ('$114.34', 'one hundred and fourteen dollars and thirty-four cents'),
 ('$123.93', 'one hundred and twenty-three dollars and ninety-three cents'), ('$1.70', 'a dollar seventy'),
 ('December 22, 2025', 'December twenty-second, twenty twenty-five'), ('March 5, 2026', 'March fifth, twenty twenty-six'),
 ('January 17, 2025', 'January seventeenth, twenty twenty-five'), ('October 1, 2026', 'October first, twenty twenty-six'),
 ('October 28', 'October twenty-eighth'), ('2001 to 2015', 'two thousand and one to twenty fifteen'),
 ('1,099', 'one thousand and ninety-nine'), ('437', 'four hundred and thirty-seven'), ('150', 'a hundred and fifty'),
 ('250', 'two hundred and fifty'), ('PC Optimum', 'P C Optimum'), ('PCid', 'P C I D'), ('Food & Environment', 'Food and Environment'),
 ('2024', 'twenty twenty-four'), ('2025', 'twenty twenty-five'), ('2026', 'twenty twenty-six'), ('2023', 'twenty twenty-three'),
 ('2017', 'twenty seventeen'), ('2027', 'twenty twenty-seven'), ('Sobeys', 'Sobeys')]
out, ch = [], 0
for raw in open('SCRIPT_CUT.md'):
    s = raw.strip()
    if s.startswith('## '): ch = int(s[3:].split('·')[0]); n = 0; continue
    if not ch or not s or s.startswith('#') or s.startswith('---'): continue
    s = s.replace('✎ ', '').replace('✂ ', '').strip(); n += 1
    t = s
    for a, b in R: t = t.replace(a, b)
    assert not re.search(r'\d', t), t
    out.append({'id': f'c{ch:02d}_{n:02d}', 'ch': ch, 'sub': s, 'text': t, 'voice': 'bf_emma', 'lang': 'en-gb', 'speed': 1.08, 'asr': t})
json.dump(out, open('lines.json', 'w'), indent=1)
print(len(out), sum(len(l['sub'].split()) for l in out))
