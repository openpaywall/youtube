"""ENSH*TTIFICATION · Act I: restrained investigative score + instrument foley + narration → stems and out/mix.wav."""
import sys, os, json
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.environ.get('LIB') or os.path.abspath(os.path.join(HERE, '../..')); sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio import sfx as X
from core.audio.sfx import SR, add
S.seed(3)
ev = json.load(open(os.path.join(HERE, 'events.json'))); E = ev['ev']; DUR = ev['dur']
START = json.load(open(os.path.join(HERE, 'act1_starts.json'))); N = int((DUR + 1) * SR)
notes = []
def n(t, inst, p, d, v, pan=0, g=1.0):
    if 0 <= t < DUR: notes.append((t, inst, p, d, v, pan, g))
# 76 bpm, D minor; sections follow the act's turns
BPM = 76; B = 60 / BPM; BAR = 4 * B
PROG = [['D', 'F', 'A'], ['Bb', 'D', 'F'], ['G', 'Bb', 'D'], ['A', 'C#', 'E']]
def sec(t0, t1, kind):
    t, bar = t0, 0
    while t < t1 - .1:
        ch = PROG[bar % 4]
        if kind in ('pulse', 'tense', 'drive'):
            for i in range(4): n(t + i * B, 'contrabass_pizz', f'{ch[0]}2', B * .9, .55 if i % 2 == 0 else .4, 0, .9)
        if kind in ('pulse', 'drive'):
            for i, k in enumerate([0, 2, 1, 2, 0, 2, 1, 2]): n(t + i * B / 2, 'marimba', f'{ch[k]}4', B / 2, .26 if i % 2 else .32, -.25, .55)
        if kind == 'tense':
            n(t, 'vibraphone_bowed', f'{ch[1]}3', BAR * .95, .3, .25, .7); n(t + 2 * B, 'vibraphone_bowed', f'{ch[2]}4', BAR * .45, .22, -.2, .6)
        if kind == 'drive':
            for i in range(8): n(t + i * B / 2, 'shaker', None, None, .16 if i % 2 else .1, .35, .5)
            n(t, 'vibraphone', f'{ch[2]}4', B, .3, .2, .6)
        if kind == 'air':
            n(t, 'vibraphone_bowed', f'{ch[0]}3', BAR * .95, .28, -.2, .7); n(t, 'vibraphone_bowed', f'{ch[2]}3', BAR * .95, .22, .2, .7)
        t += BAR; bar += 1
meta = next(e for e in E if e['type'] == 'meta'); SS = meta['S']; TT = meta['TT']
sec(0.0, SS['a01'], 'tense'); sec(SS['a01'], SS['a03'], 'air'); sec(SS['a03'], SS['a08'], 'pulse'); sec(SS['a08'], SS['a13'], 'tense'); sec(SS['a13'], SS['a19'], 'pulse')
sec(SS['a19'], SS['a22'], 'tense'); sec(SS['a22'], SS['a23'], 'air'); sec(SS['a23'], SS['a30'], 'drive'); sec(SS['a30'], TT, 'tense')
for e in E:
    if e['type'] == 'meta': continue
    if e['type'] == 'lock' and e.get('bell'): n(e['t'], 'glockenspiel', 'A5', .8, .3, .3, .6)
    if e['type'] == 'hit' and e.get('low'): n(e['t'], 'timpani', 'D2', 1.5, .5, 0, .8); n(e['t'], 'contrabass_pizz', 'D2', 1.4, .7, 0)
# title: a held chord and a low hit
for p, pan in [('D3', -.3), ('A3', -.1), ('F4', .1), ('D5', .3)]: n(TT + .3, 'vibraphone_bowed', p, 5.5, .35, pan, .8)
music = S.render(notes, dur=DUR + 1); music = S.room(music, size=.45, mix=.2)
# foley of the instrument
fx = np.zeros((N, 2), np.float32)
def nb(d, lo, hi, tau): return X.bp(X.noise(d), lo, hi) * X.env_exp(d, tau)
for e in E:
    if e['type'] == 'meta': continue
    t, ty, gg = e['t'], e['type'], e.get('g', 1.0)
    if ty == 'blip': add(fx, X.ding(.35 * gg), t, .3, 0)
    elif ty == 'blips':
        for i in range(e.get('n', 8)): add(fx, X.click(1.6 + i * .08, .35), t + i * .035, .22, .2)
    elif ty == 'whoosh': add(fx, X.lp(X.whoosh(min(e.get('d', .6), 3.0), .4), 2500), t, .35, 0)
    elif ty == 'dive': add(fx, X.whoosh(.9, .5), t, .4, 0)
    elif ty == 'wipe': add(fx, nb(.3, 2000, 7000, .1) * .4, t, .3, -.2)
    elif ty == 'lock': add(fx, X.click(1.0, .6), t, .4, .1)
    elif ty == 'pop': add(fx, X.click(1.3, .5), t, .35, 0)
    elif ty == 'hit': add(fx, X.thump(.8, f=60), t, .5, 0)
    elif ty == 'fall':
        d = e.get('d', 2); s = nb(d, 300, 3000, d * .5) * .35; add(fx, s, t, .5, 0)
    elif ty == 'ticks':
        d = e.get('d', 2); k = int(d / .06)
        for i in range(k): add(fx, X.click(2.0, .3), t + i * .06, .12, .3)
    elif ty == 'shimmer': add(fx, nb(1.2, 4000, 9000, .6) * .25, t, .3, 0)
    elif ty == 'thump': add(fx, X.thump(.7, f=90), t + .3, .45, 0)
    elif ty == 'paper': add(fx, nb(.5, 1500, 6000, .2) * .5, t, .35, -.1)
    elif ty == 'coins':
        for i in range(10): add(fx, X.ding(.25), t + i * .55, .12, .2)
    elif ty == 'rise': add(fx, X.whoosh(e.get('d', 1.5), .35), t, .3, 0)
room = X.lp(X.brown(DUR + 1), 400); room = room / (np.abs(room).max() + 1e-9) * .008
fx[:len(room), 0] += room[:N]; fx[:len(room), 1] += room[:N]
voc = np.zeros((N, 2), np.float32)
for id_, t in START.items():
    x, sr = sf.read(os.path.join(HERE, 'voice', f'{id_}.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR); x = X.compress(x / (np.abs(x).max() + 1e-9) * .8, thr=.22, ratio=3.0); add(voc, x, t, 1.0, 0)
def rms(a):
    m = np.abs(a).sum(1) > 1e-4
    return float(np.sqrt(np.mean(a[m] ** 2))) if m.any() else 1e-9
voc *= .25 / rms(voc); music = music[:N]; music *= (.25 / rms(music)) * 10 ** (-12 / 20)
env = np.abs(voc).max(1); k = int(.25 * SR); env = np.convolve(env, np.ones(k) / k, 'same')
music *= (1 - .3 * np.clip(env / (env.max() + 1e-9) * 3, 0, 1))[:len(music), None]
fx *= (.25 / max(rms(fx), 1e-9)) * 10 ** (-16 / 20); fx = X.limit(fx, .6)
L = int(DUR * SR); os.makedirs(os.path.join(HERE, 'out'), exist_ok=True); os.makedirs(os.path.join(HERE, 'stems'), exist_ok=True)
sf.write(os.path.join(HERE, 'stems', 'act1_narration.wav'), voc[:L], SR); sf.write(os.path.join(HERE, 'stems', 'act1_music.wav'), music[:L], SR); sf.write(os.path.join(HERE, 'stems', 'act1_sfx.wav'), fx[:L], SR)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), X.limit(voc + music + fx, .9)[:L], SR)
print('mix', DUR, 's · voice', round(rms(voc), 3), 'music', round(rms(music), 3), 'sfx', round(rms(fx), 3))
