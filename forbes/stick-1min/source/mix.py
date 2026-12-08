"""Forbes · first minute (stick-figure): light pitched score + hand foley + narration → stems and out/mix.wav."""
import sys, os, json
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '../..')); sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio import sfx as X
from core.audio.sfx import SR, add
S.seed(5)
ev = json.load(open(os.path.join(HERE, 'events.json'))); E = ev['ev']; DUR = ev['dur']
meta = next(e for e in E if e['type'] == 'meta'); SS = meta['S']; N = int((DUR + 1) * SR)
notes = []
def n(t, inst, p, d, v, pan=0, g=1.0):
    if 0 <= t < DUR: notes.append((t, inst, p, d, v, pan, g))
BPM = 92; B = 60 / BPM; BAR = 4 * B
PROG = [['D', 'F', 'A'], ['Bb', 'D', 'F'], ['F', 'A', 'C'], ['C', 'E', 'G']]
def sec(t0, t1, kind):
    t, bar = t0, 0
    while t < t1 - .1:
        ch = PROG[bar % 4]
        if kind in ('walk', 'pulse'):
            for i, k in enumerate([0, 2, 1, 2]): n(t + i * B, 'contrabass_pizz', f'{ch[k]}2', B * .9, .55, 0, .9)
        if kind == 'pulse':
            for i, k in enumerate([0, 1, 2, 1]): n(t + i * B + B / 2, 'marimba', f'{ch[k]}4', B / 2, .28, -.25, .55)
        if kind == 'walk':
            for i, k in enumerate([0, 2, 1, 2, 0, 1, 2, 1]): n(t + i * B / 2, 'marimba', f'{ch[k]}4', B / 2, .3 if i % 2 == 0 else .22, -.25, .55)
        if kind == 'held':
            n(t, 'vibraphone_bowed', f'{ch[0]}3', BAR * .95, .3, -.2, .7); n(t, 'vibraphone_bowed', f'{ch[2]}3', BAR * .95, .24, .2, .7)
        t += BAR; bar += 1
sec(0, SS['a01'], 'held'); sec(SS['a01'], SS['a05'], 'pulse'); sec(SS['a05'], SS['a08'], 'walk'); sec(SS['a08'], DUR, 'held')
scale = ['D5', 'E5', 'F5', 'G5', 'A5', 'Bb5', 'C6', 'D6', 'E6', 'F6', 'G6', 'A6', 'Bb6', 'C7', 'D7', 'E7']
for e in E:
    if e['type'] == 'meta': continue
    if e['type'] == 'clasp': n(e['t'], 'kalimba', scale[e.get('note', 0) % len(scale)] if 'note' in e else 'A5', .6, .45 if e.get('big') else .35, .2, .8)
    if e['type'] == 'clasp' and e.get('big'): n(e['t'], 'vibraphone', 'D4', 1.6, .4, 0, .8); n(e['t'], 'contrabass_pizz', 'D2', 1.2, .6, 0)
    if e['type'] == 'node': n(e['t'], 'glockenspiel', ['A5', 'C6', 'D6', 'F6'][e['note']], .8, .4, .3, .7)
    if e['type'] == 'letgo': n(e['t'], 'harp', 'A4', .9, .3, -.2, .6); n(e['t'] + .12, 'harp', 'F4', .9, .28, -.1, .6); n(e['t'] + .24, 'harp', 'D4', 1.2, .26, 0, .6)
music = S.render(notes, dur=DUR + 1); music = S.room(music, size=.35, mix=.16)
fx = np.zeros((N, 2), np.float32)
def nb(d, lo, hi, tau): return X.bp(X.noise(d), lo, hi) * X.env_exp(d, tau)
for e in E:
    t, ty = e['t'], e['type']
    if ty == 'clasp': add(fx, X.lp(nb(.08, 300, 2500, .02), 2500) * 1.2, t, .5, .1)          # a soft rounded tap: two palms
    elif ty == 'pop': add(fx, X.click(1.5, .4), t, .25 * e.get('g', 1), 0)
    elif ty == 'pops':
        for i in range(e.get('n', 4)): add(fx, X.click(1.6, .35), t + i * .04, .2, 0)
    elif ty == 'letgo': add(fx, X.lp(X.whoosh(e.get('d', .6), .35), 3000), t, .3, 0)
    elif ty == 'tick': add(fx, X.click(1.1, .5), t, .3, .1)
    elif ty == 'cut': add(fx, X.thump(.5, f=80), t, .35, 0)
    elif ty == 'walk':
        d = e.get('d', 6); k = int(d / .42)
        for i in range(k): add(fx, X.lp(nb(.05, 200, 1500, .015), 1500) * .8, t + i * .42, .3, -.1 + .2 * (i % 2))
room = X.lp(X.brown(DUR + 1), 400); room = room / (np.abs(room).max() + 1e-9) * .006
fx[:len(room), 0] += room[:N]; fx[:len(room), 1] += room[:N]
voc = np.zeros((N, 2), np.float32)
for id_, t in SS.items():
    if t >= DUR: continue
    x, sr = sf.read(os.path.join(HERE, 'voice', f'{id_}.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR); x = X.compress(x / (np.abs(x).max() + 1e-9) * .8, thr=.22, ratio=3.0); add(voc, x, t, 1.0, 0)
def rms(a):
    m = np.abs(a).sum(1) > 1e-4
    return float(np.sqrt(np.mean(a[m] ** 2))) if m.any() else 1e-9
voc *= .25 / rms(voc); music = music[:N]; music *= (.25 / rms(music)) * 10 ** (-11 / 20)
env = np.abs(voc).max(1); k = int(.25 * SR); env = np.convolve(env, np.ones(k) / k, 'same')
music *= (1 - .3 * np.clip(env / (env.max() + 1e-9) * 3, 0, 1))[:len(music), None]
fx *= (.25 / max(rms(fx), 1e-9)) * 10 ** (-15 / 20); fx = X.limit(fx, .6)
L = int(DUR * SR); os.makedirs(os.path.join(HERE, 'out'), exist_ok=True); os.makedirs(os.path.join(HERE, 'stems'), exist_ok=True)
for nm, a in [('narration', voc), ('music', music), ('sfx', fx)]: sf.write(os.path.join(HERE, 'stems', f'{nm}.wav'), a[:L], SR)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), X.limit(voc + music + fx, .9)[:L], SR)
print('mix', round(DUR, 2), 's · voice', round(rms(voc), 3), 'music', round(rms(music), 3), 'sfx', round(rms(fx), 3))
