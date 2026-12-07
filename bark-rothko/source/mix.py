"""Bark Rothko: score + print-shop foley + narration → stems (voice, music, sfx) and out/mix.wav. Reads events.json."""
import sys, os, json
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '../..'))
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio import sfx as X
from core.audio.sfx import SR, add
S.seed(11)
ev = json.load(open(os.path.join(HERE, 'events.json'))); E = ev['ev']; DUR = ev['dur']
START = json.load(open(os.path.join(HERE, 'starts.json')))
N = int((DUR + 1) * SR)

# ---------- score: sixties lounge / surf, 132 bpm ----------
BPM = 132; B = 60 / BPM; BAR = 4 * B
notes = []
def n(t, inst, p, d, v, pan=0, g=1.0):
    if 0 <= t < DUR: notes.append((t, inst, p, d, v, pan, g))
CH = {'Dm': ['D', 'F', 'A'], 'G7': ['G', 'B', 'F'], 'C': ['C', 'E', 'G'], 'A7': ['A', 'C#', 'G'], 'Bb': ['Bb', 'D', 'F'], 'E7': ['E', 'G#', 'D'], 'F': ['F', 'A', 'C']}
GROOVE = ['Dm', 'G7', 'Dm', 'A7']; TENSE = ['Dm', 'Dm', 'Bb', 'A7']; BRIGHT = ['F', 'C', 'Bb', 'C']
def sec(t0, t1, kind):
    t = t0; bar = 0
    while t < t1 - .05:
        prog = BRIGHT if kind == 'product' else TENSE if kind == 'tension' else GROOVE
        ch = CH[prog[bar % 4]]
        if kind in ('groove', 'product'):
            # walking upright bass
            for i, k in enumerate([0, 1, 2, 1]): n(t + i * B, 'contrabass_pizz', f'{ch[k]}2', B, .7, .05)
            # vibraphone comping on the off-beats, marimba riff
            for i in (1, 3): n(t + i * B + B / 2, 'vibraphone', f'{ch[1]}4', B * .9, .35, -.25, .8); n(t + i * B + B / 2, 'vibraphone', f'{ch[2]}4', B * .9, .3, .25, .8)
            riff = [0, 2, 1, 2, 0, 2, 1, 0] if kind == 'groove' else [0, 1, 2, 1, 2, 1, 0, 2]
            for i, k in enumerate(riff): n(t + i * B / 2, 'marimba', f'{ch[k]}{5 if i % 4 == 2 else 4}', B / 2, .38 if i % 2 == 0 else .28, -.3, .7)
            for i in range(8): n(t + i * B / 2, 'shaker', None, None, .28 if i % 2 else .18, .35, .6)
            for i in (0, 2.5): n(t + i * B, 'conga', None, None, .45, -.2, .6)
            for i in (1, 3): n(t + i * B, 'claps', None, None, .32, .15, .55)
            if kind == 'product': n(t, 'glockenspiel', f'{ch[2]}5', B, .35, .3, .6)
        if kind == 'tension':
            n(t, 'contrabass_pizz', f'{ch[0]}2', B, .8, 0); n(t + 2 * B, 'contrabass_pizz', f'{ch[0]}2', B, .7, 0)
            for i in range(4): n(t + i * B, 'woodblock', None, None, .3 if i else .45, .3, .7)
            for i in range(8): n(t + i * B / 2, 'shaker', None, None, .25 if i % 2 else .15, .35, .55)
            n(t + 3 * B, 'trumpet_stac', f'{ch[0]}4', B / 2, .4, -.15, .55); n(t + 3.5 * B, 'trumpet_stac', f'{ch[2]}4', B / 2, .45, -.15, .55)
            n(t, 'vibraphone', f'{ch[1]}4', BAR * .9, .3, .25, .7)
        t += BAR; bar += 1
CUT = {s['t0']: s for s in []}
sec(0.0, 18.55, 'groove'); sec(18.55, 46.75, 'tension'); sec(49.1, 66.9, 'product')
# muted-trumpet stabs on the headline stamps
for e in E:
    if e['type'] == 'stamp' and e.get('low'): n(e['t'], 'trumpet_mute', 'D5', .35, .55, -.1, .7); n(e['t'], 'trumpet_mute', 'A4', .35, .5, .1, .6)
# rising vibraphone on the colour-wave flicks (one note per copy)
scale = ['D4', 'E4', 'F4', 'G4', 'A4', 'Bb4', 'C5', 'D5', 'E5', 'F5', 'G5', 'A5', 'Bb5', 'C6']
for e in E:
    if e['type'] == 'flick' and 'note' in e: n(e['t'], 'vibraphone_hard', scale[e['note'] % len(scale)], .3, .45, .2, .7)
# the held low note before the turn
n(46.8, 'contrabass_pizz', 'D2', 2.2, .7, 0); n(46.8, 'vibraphone_bowed', 'D3', 2.2, .35, 0, .7)
# punchline: stop-time hits on EXPENSIVE / USEFUL, then the last phrase and a button
for tt, p in [(68.6, 'Dm'), (70.3, 'F')]:
    for q, pan in zip(CH[p], (-.2, 0, .2)): n(tt, 'vibraphone_hard', f'{q}4', 1.2, .55, pan, .9)
    n(tt, 'contrabass_pizz', f'{CH[p][0]}2', 1.0, .8, 0); n(tt, 'trumpet_mute', f'{CH[p][2]}4', .5, .55, -.1, .7)
sec(71.2, 75.6, 'product')
for q, pan in zip(['F3', 'A3', 'C4', 'F4', 'A4'], (-.3, -.15, 0, .15, .3)): n(75.6, 'vibraphone', q, 1.8, .5, pan, .9)
n(75.6, 'contrabass_pizz', 'F2', 1.2, .85, 0); n(75.6, 'trumpet_mute', 'C5', .6, .5, 0, .7); n(75.6, 'glockenspiel', 'F6', .8, .4, .3, .7)
music = S.render(notes, dur=DUR + 1); music = S.room(music, size=.3, mix=.14)

# ---------- print-shop foley ----------
fx = np.zeros((N, 2), np.float32)
def noise_burst(d, lo, hi, tau): return X.bp(X.noise(d), lo, hi) * X.env_exp(d, tau)
for e in E:
    t, ty, g = e['t'], e['type'], e.get('g', 1.0)
    if ty == 'stamp':
        add(fx, X.thump(.9 * g, f=70 if e.get('low') else 95), t, .8 * g, 0); add(fx, noise_burst(.12, 800, 5000, .03) * .6, t + .005, g, .1)
    elif ty == 'press':   # printing-press clatter: two quick clacks + a squeegee drag
        add(fx, X.clack(1.1, .7), t, .45 * g, -.2); add(fx, X.clack(.9, .6), t + .09, .4 * g, .2); add(fx, noise_burst(.35, 300, 2500, .15) * .5, t + .05, .5 * g, 0)
    elif ty == 'slip': add(fx, noise_burst(.25, 1500, 7000, .08) * .7, t, .5, .2); add(fx, X.click(1.4, .5), t + .04, .3, .2)
    elif ty == 'whoosh': add(fx, X.whoosh(e.get('d', .5), .5), t, .35, 0)
    elif ty == 'flick': add(fx, X.click(1.8, .8), t, .35 * g, .25); add(fx, noise_burst(.07, 2000, 8000, .02), t, .3 * g, .25)
    elif ty == 'splat': add(fx, X.lp(noise_burst(.3, 200, 3000, .08), 2500) * 1.2, t, .6, -.2)
    elif ty == 'gavel': add(fx, X.clack(.6, 1.0), t, .85 * g, .2); add(fx, X.thump(1.0, f=110), t, .7 * g, .2)
    elif ty == 'vault': add(fx, X.thump(1.0, f=55), t, .8, 0); add(fx, X.creak(.8), t + .05, .45, -.2); add(fx, X.clack(.4, .6), t + .02, .5, 0)
    elif ty == 'slam': add(fx, X.thump(1.2, f=45), t, 1.0, 0); add(fx, X.clack(.35, 1.0), t, .7, 0); add(fx, X.rumble(.8, .6), t, .4, 0)
    elif ty == 'paper':
        d = e.get('d', 1.2); add(fx, noise_burst(d, 1200, 6000, d) * np.abs(np.sin(np.linspace(0, 18, int(round(d * SR))))) * .5, t, .5, .1)
    elif ty == 'pry': add(fx, X.creak(1.0), t, .6, .1); add(fx, X.clack(1.6, .6), t + .3, .5, .1)
    elif ty == 'pop': add(fx, X.pop(1.0), t, .8, 0); add(fx, X.clack(1.2, .5), t, .4, 0)
    elif ty == 'rustle':
        d = e.get('d', .6); add(fx, noise_burst(d, 2000, 9000, d * .6) * .5, t, .5, -.1)
    elif ty == 'register': add(fx, X.click(.9, .7), t, .35, -.3); add(fx, X.click(1.1, .6), t + .05, .3, .3)
room = X.lp(X.brown(DUR + 1), 500); room = room / (np.abs(room).max() + 1e-9) * .012
fx[:len(room), 0] += room[:N]; fx[:len(room), 1] += room[:N]

# ---------- narration ----------
voc = np.zeros((N, 2), np.float32)
for id_, t in START.items():
    x, sr = sf.read(os.path.join(HERE, 'voice', f'{id_}.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR); x = X.compress(x / (np.abs(x).max() + 1e-9) * .8, thr=.22, ratio=3.0)
    add(voc, x, t, 1.0, 0)
def rms(a):
    m = np.abs(a).sum(1) > 1e-4
    return float(np.sqrt(np.mean(a[m] ** 2))) if m.any() else 1e-9
voc *= .25 / rms(voc)
music = music[:N]; music *= (.25 / rms(music)) * 10 ** (-10 / 20)
env = np.abs(voc).max(1); k = int(.2 * SR); env = np.convolve(env, np.ones(k) / k, 'same')
duck = 1 - .3 * np.clip(env / (env.max() + 1e-9) * 3, 0, 1); music *= duck[:len(music), None]
fx *= (.25 / max(rms(fx), 1e-9)) * 10 ** (-12 / 20)
fx = X.limit(fx, .7)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True); os.makedirs(os.path.join(HERE, 'stems'), exist_ok=True)
L = int(DUR * SR)
sf.write(os.path.join(HERE, 'stems', 'narration.wav'), voc[:L], SR); sf.write(os.path.join(HERE, 'stems', 'music.wav'), music[:L], SR); sf.write(os.path.join(HERE, 'stems', 'sfx.wav'), fx[:L], SR)
mix = X.limit(voc + music + fx, .9)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix[:L], SR)
print('mix', DUR, 's · voice', round(rms(voc), 3), 'music', round(rms(music), 3), 'sfx', round(rms(fx), 3))
