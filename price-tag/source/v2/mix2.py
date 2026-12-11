"""ENSH*TTIFICATION — The Death of the Price Tag · v2 (retention cut) · score + foley + narration → stems and out/mix.wav
v2: music drives from the first second, sits 4 dB higher under the voice, chapter hits on every chapter card.
120 BPM throughout (cuts sit on the half-beat grid). D minor. One cue per chapter mood; music leaves before the last lines.
"""
import sys, os, json
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.path.abspath(os.path.join(HERE, '../..')); sys.path.insert(0, LIB)
from core.audio import sampler as SM
from core.audio import sfx as X
from core.audio.sfx import SR, add
SM.seed(11); RNG = np.random.default_rng(11)

ev = json.load(open(os.path.join(HERE, 'events.json'))); E = ev['ev']; DUR = ev['dur']
N = int((DUR + 2) * SR)
VO = {e['id']: e['t'] for e in E if e['type'] == 'vo'}
VD = os.path.join(HERE, 'voice2'); dur = json.load(open(os.path.join(VD, 'dur.json')))
LCH = {l['id']: l['ch'] for l in json.load(open(os.path.join(HERE, 'lines.json')))}; NCH = max(LCH.values())
CH0 = {c: min(t for i, t in VO.items() if LCH[i] == c) for c in range(1, NCH + 1)}
def chs(c): return 0.0 if c == 1 else CH0[c] - .45
def che(c): return CH0[c + 1] - .45 if c < NCH else DUR
BEAT = .5; BAR = 2.0
def bars(t0, t1): b = np.ceil(t0 / BAR - 1e-6) * BAR; out = []
for _ in [0]: pass
def barlist(t0, t1):
    b = np.ceil(t0 / BAR - 1e-6) * BAR; out = []
    while b < t1 - .01: out.append(b); b += BAR
    return out
music = np.zeros((N, 2), np.float32)
def seg_buf(t0, t1): return np.zeros((int((t1 - t0 + 6) * SR), 2), np.float32)
CHORDS = {'Dm': [38, 50, 53, 57], 'Bb': [34, 46, 50, 53], 'Gm': [43, 50, 55, 58], 'A': [33, 45, 49, 52], 'F': [41, 48, 53, 57], 'C': [36, 48, 52, 55]}
PROG = ['Dm', 'Dm', 'Bb', 'Bb', 'Gm', 'Gm', 'A', 'A']
def chord_at(t, prog=PROG): return prog[int(t // BAR) % len(prog)]

def cue(c, fn, size=.35, wet=.18, fin=1.0, fout=1.5, g=1.0):
    t0, t1 = chs(c), che(c); b = seg_buf(t0, t1)
    def put(x, t, gg=1.0, pan=0.0):
        if t0 - .05 <= t < t1: add(b, x, t - t0, gg, pan)
    fn(t0, t1, put)
    b = SM.room(b, size=size, mix=wet)
    n = int((t1 - t0 + fout) * SR); b = b[:n]
    a = int(fin * SR); b[:a] *= np.linspace(0, 1, a)[:, None]
    f = int(fout * SR); b[-f:] *= np.linspace(1, 0, f)[:, None]
    s = int(t0 * SR); e = min(N, s + len(b)); music[s:e] += b[:e - s] * g

# ── 1 · hook: drives from the first frame. Cello spiccato 16ths on a D pedal, pizz bass, a hit on every price, timpani roll into the title.
def c1(t0, t1, put):
    put(SM.note('contrabass', 'D1', t1 - t0, .5, attack=.3, release=2), t0, .5, 0)
    for b in barlist(t0, t1):
        for k in range(16): put(SM.note('cellos_spic', 'D3' if k % 4 else 'D2', .12, .45 + .25 * (k % 4 == 0)), b + k * BEAT / 4, .34, -.15)
        for k in (0, 2): put(SM.note('contrabass_pizz', 'D2', .4, .7), b + k * BEAT, .6, -.1)
        for k in (1, 3): put(SM.hit('drum_kit', 'snare_rest_1', .35), b + k * BEAT, .12)
        put(SM.note('violins_trem', ['A4', 'F4', 'Bb4', 'A4'][int(b // BAR) % 4], BAR, .3, attack=.2, release=.3), b, .16, .4)
    for id_ in ('n01_02', 'n01_03', 'n01_04'):
        put(SM.hit('gran_cassa', 'hit', .8), VO[id_], .7); put(SM.hit('timpani', 'drum3', .6), VO[id_], .45)
    for id_ in ('n01_06', 'n01_07', 'n01_08', 'n01_09'): put(SM.hit('timpani', 'drum3', .45), VO[id_], .4)
    tt = VO['n01_09'] + dur['n01_09'] - 1.6
    for i in range(14): put(SM.hit('timpani', 'drum3', .2 + .05 * i), tt + i * .11, .4)
cue(1, c1, fin=.02, fout=.3)
# title sting
tT = next(e['t'] for e in E if e['type'] == 'title')
for p in [38, 50, 53, 57]: add(music, SM.note('horn', p, 2.0, .7, release=1.2), tT, .45, -.1)
for p in [26, 38]: add(music, SM.note('trombone', p, 2.0, .7, release=1.0), tT, .4, .1)
add(music, SM.hit('gran_cassa', 'hit', .9), tT, .8); add(music, SM.hit('gong', None, .5), tT, .35)

# ── 2–3 · Instacart: rhythmic, precise. Marimba 8ths, pizz offbeats, shaker; xylophone counts in the fees chapter.
ARP = {'Dm': [62, 65, 69, 72], 'Bb': [58, 62, 65, 69], 'Gm': [55, 58, 62, 67], 'A': [57, 61, 64, 67]}
def c23(fees):
    def f(t0, t1, put):
        for b in barlist(t0 + .5, t1):
            ch = chord_at(b); a = ARP[ch]
            for k in range(8): put(SM.note('marimba', a[[0, 2, 1, 3, 2, 0, 3, 1][k]], .25, .5 + .15 * (k % 2 == 0)), b + k * BEAT / 2, .38, .2)
            put(SM.note('contrabass_pizz', CHORDS[ch][0], .4, .7), b, .6, -.1); put(SM.note('contrabass_pizz', CHORDS[ch][0], .4, .55), b + 2 * BEAT, .5, -.1)
            for k in (1, 3): put(SM.note('violins_pizz', CHORDS[ch][3] + 12, .2, .45), b + k * BEAT, .25, .35)
            for k in range(8): put(SM.hit('shaker', None, .3 + .1 * (k % 2 == 0)), b + k * BEAT / 2, .14, -.35)
            if fees and int(b // BAR) % 2 == 0:
                for k in range(4): put(SM.note('xylophone', a[3] + 12, .15, .4), b + 2 * BEAT + k * BEAT / 4, .16, .4)
                put(SM.note('bassoon_stac', CHORDS[ch][0] + 12, .3, .6), b + BEAT * 1.5, .3, -.25)
    return f
cue(2, c23(False)); cue(3, c23(True))

# ── 4 · loyalty: mechanical, transactional. Woodblock/claves machine, cello spiccato 16ths, low clicks.
def c4(t0, t1, put):
    for b in barlist(t0 + .5, t1):
        ch = chord_at(b, ['Dm', 'Dm', 'Gm', 'A']); r = CHORDS[ch][0] + 12
        for k in range(16): put(SM.note('cellos_spic', r + (7 if k % 4 == 3 else 0), .12, .45 + .2 * (k % 4 == 0)), b + k * BEAT / 4, .3, -.15)
        for k in (0, 3, 6): put(SM.hit('woodblock', 'a', .5), b + k * BEAT / 2, .22, .3)
        for k in (2, 5): put(SM.hit('claves', None, .45), b + k * BEAT / 2, .18, -.3)
        put(SM.note('tuba_stac', CHORDS[ch][0], .3, .6), b, .35)
        if int(b // BAR) % 4 == 2: put(SM.note('glockenspiel', CHORDS[ch][3] + 24, .3, .3), b + 3.5 * BEAT, .12, .4)
cue(3 + 1, c4)

# ── 5 · electronic shelf labels: supermarket room tone (fridge hum, HVAC, distant beeps) + bowed vibraphone.
def c5(t0, t1, put):
    d = t1 - t0 + 2
    hvac = X.lp(X.brown(d), 300) * .5 + X.bp(X.noise(d), 200, 1800) * .03
    tt = X.t_(d); hum = (np.sin(2 * np.pi * 60 * tt) * .5 + np.sin(2 * np.pi * 120 * tt) * .25) * (1 + .15 * np.sin(2 * np.pi * .13 * tt))
    amb = X.norm(hvac[:len(tt)] + hum * .25, .5).astype(np.float32); put(amb, t0, .22, 0)
    k = t0 + 3
    while k < t1 - 2:
        x = (np.sin(2 * np.pi * 2900 * X.t_(.08)) * X.env_exp(.08, .03)).astype(np.float32); put(x, k, .03, RNG.uniform(-.8, .8)); k += RNG.uniform(5, 11)
    for b in barlist(t0 + .5, t1)[::2]:
        ch = chord_at(b, ['Dm', 'Dm', 'Bb', 'Bb', 'F', 'F', 'A', 'A'])
        for p in CHORDS[ch][1:]: put(SM.note('vibraphone_bowed', p + 12, 3.6, .35, release=1.5), b, .16, .1)
def c5b(t0, t1, put):
    c5(t0, t1, put)
    for b in barlist(t0 + .5, t1):
        cc = CHORDS[chord_at(b, ['Dm', 'Dm', 'Bb', 'A'])]
        for k in range(8): put(SM.note('violins_pizz', cc[1 + k % 3] + 12, .2, .4 + .2 * (k % 2 == 0)), b + k * BEAT / 2, .2, .3)
        for k in (0, 2): put(SM.note('contrabass_pizz', cc[0], .4, .65), b + k * BEAT, .5, -.1)
cue(5, c5b, size=.5, wet=.25)

# ── 6 · bread: restrained, historical. Horn chorale over low strings; soft timpani on phrase starts.
def c6(t0, t1, put):
    prog = ['Dm', 'Gm', 'Bb', 'A']
    for i, b in enumerate(barlist(t0 + .5, t1)[::2]):
        ch = prog[i % 4]; cc = CHORDS[ch]
        put(SM.note('cellos', cc[0] + 12, 4.0, .45, attack=.6, release=1.2), b, .4, -.2)
        put(SM.note('violas', cc[2], 4.0, .4, attack=.6, release=1.2), b, .3, .15)
        put(SM.note('horn', cc[3], 3.6, .45, attack=.2, release=1.0), b, .3, .05)
        if i % 4 == 0: put(SM.hit('timpani', 'drum3', .35), b, .35)


# ── 7–8 · profiling / the market: tense but controlled. Cello spiccato 8ths, high tremolo, timpani swells; ch8 adds kino machine (snare 16ths, tuba/trombone).
def c78(market):
    def f(t0, t1, put):
        for b in barlist(t0 + .5, t1):
            ch = chord_at(b, ['Dm', 'Dm', 'Bb', 'A']); cc = CHORDS[ch]
            for k in range(8): put(SM.note('cellos_spic', cc[0] + 12 + (12 if k in (3, 7) else 0), .2, .5 + .2 * (k % 2 == 0)), b + k * BEAT / 2, .32, -.15)
            put(SM.note('violins_trem', cc[3] + 12, BAR, .25, attack=.3, release=.3), b, .12, .35)
            if int(b // BAR) % 4 == 3:
                for i in range(8): put(SM.hit('timpani', 'drum1', .15 + .07 * i), b + i * BEAT / 4, .3)
            if market:
                for k in range(16): put(SM.hit('snare2', 'taps' if k % 4 else 'on', .25 + .2 * (k % 4 == 0)), b + k * BEAT / 4, .1, .2)
                put(SM.note('tuba_stac', cc[0], .3, .7), b, .35); put(SM.note('trombone_stac', cc[1], .25, .6), b + 3 * BEAT, .25, -.2)
    return f
cue(6, c78(False)); cue(7, c78(True))

# ── 9 · regulation: authoritative newsroom. Pizz pulse, brass stabs on bars 1/5, light snare, horn line.
def c9(t0, t1, put):
    for i, b in enumerate(barlist(t0 + .5, t1)):
        ch = chord_at(b, ['Dm', 'Bb', 'F', 'A']); cc = CHORDS[ch]
        for k in range(4): put(SM.note('contrabass_pizz', cc[0], .4, .65), b + k * BEAT, .5)
        for k in range(8): put(SM.hit('drum_kit', 'hi_hat_closed', .3 + .15 * (k % 2 == 0)), b + k * BEAT / 2, .12, .35)
        put(SM.hit('drum_kit', 'snare_rest_1', .4), b + BEAT, .15); put(SM.hit('drum_kit', 'snare_rest_1', .4), b + 3 * BEAT, .15)
        if i % 4 == 0:
            for p in cc[1:]: put(SM.note('trumpet_stac', p + 12, .25, .6), b, .22, .15)
            for p in cc[:2]: put(SM.note('trombone_stac', p, .25, .6), b, .25, -.15)
        if i % 8 == 2: put(SM.note('horn', cc[3], 3.0, .4, attack=.2, release=1), b, .22)
cue(8, c9)

# ── 10 · consumer protection: faster, practical. Marimba 16ths, glock, brighter (D dorian / F), pizz.
def c10(t0, t1, put):
    prog = ['Dm', 'F', 'C', 'Gm']
    for b in barlist(t0 + .5, t1):
        ch = prog[int(b // BAR) % 4]; cc = CHORDS[ch]
        for k in range(16): put(SM.note('marimba', cc[1 + k % 3] + 12, .12, .45 + .15 * (k % 4 == 0)), b + k * BEAT / 4, .3, .2)
        for k in range(4): put(SM.note('contrabass_pizz', cc[0], .3, .65), b + k * BEAT, .5)
        put(SM.note('glockenspiel', cc[3] + 24, .3, .3), b + 2.5 * BEAT, .1, .4)
        for k in (1, 3): put(SM.hit('drum_kit', 'snare_rest_1', .35), b + k * BEAT, .12)
cue(9, c10)

# ── 11 · ending: low strings descend and thin out; gone before the last two lines (only the narrator remains).
def c11(t0, t1, put):
    stop = VO['c11_17']; prog = ['Dm', 'Bb', 'Gm', 'A']
    for i, b in enumerate(barlist(t0 + .5, stop)[::2]):
        cc = CHORDS[prog[i % 4]]
        put(SM.note('cellos', cc[0] + 12, 4.0, .4, attack=.8, release=1.5), b, .35, -.2)
        put(SM.note('violins', cc[3] + 12, 4.0, .3, attack=.8, release=1.5), b, .2, .2)
        if i % 2 == 0: put(SM.note('vibraphone_bowed', cc[3] + 24, 3.5, .3, release=1.5), b, .1, .3)
def c11_wrap():
    t0 = chs(NCH); stop = VO['c11_17']
    b = seg_buf(t0, stop)
    def put(x, t, gg=1.0, pan=0.0):
        if t0 <= t < stop: add(b, x, t - t0, gg, pan)
    c11(t0, stop, put); b = SM.room(b, size=.6, mix=.28)
    n = int((stop - t0 + 3) * SR); b = b[:n]; f = int(9 * SR); fade = np.ones(len(b)); fade[-f:] = np.linspace(1, 0, f) ** 2; b *= fade[:, None]
    s = int(t0 * SR); music[s:s + len(b)] += b
c11_wrap()
# end title: one low hit
tE = [e['t'] for e in E if e['type'] == 'title'][-1]
add(music, SM.hit('gran_cassa', 'hit', .7), tE, .6); add(music, SM.note('contrabass', 'D1', 4, .5, release=3), tE, .35)

# ── foley ──
fx = np.zeros((N, 2), np.float32)
def flapclicks(d=1.2):
    out = np.zeros(int((d + .2) * SR)); n = int(d / .035)
    for i in range(n):
        x = X.click(1.0 + RNG.uniform(-.3, .3), .6 * (1 - i / n * .5)); s = int(i * .035 * SR); out[s:s + len(x)] += x[:len(out) - s]
    return X.norm(out, .6)
def eink():
    out = np.zeros(int(.4 * SR))
    for i in range(3): x = X.hp(X.noise(.03), 2500) * X.env_exp(.03, .006); s = int(i * .08 * SR); out[s:s + len(x)] += x
    return X.norm(out, .35)
for e in E:
    t, ty = e['t'], e['type']
    if ty == 'slam': add(fx, SM.hit('gran_cassa', 'hit', .7), t, .45); add(fx, SM.hit('snare', 'on', .7), t, .25, .1)
    elif ty == 'wipe': add(fx, X.whoosh(.35, .8), t - .1, .4, -.2 if e.get('style') == 'band' else .2)
    elif ty == 'flap': add(fx, flapclicks(), t, .5, .1)
    elif ty == 'stamp': add(fx, X.thump(.8, f=80), t, .7); add(fx, X.clack(1.2, .6), t, .4)
    elif ty == 'pop': add(fx, X.pop(.6), t, .35)
    elif ty == 'eink': add(fx, eink(), t - .1, .6)
    elif ty == 'chap': add(fx, X.whoosh(.4, .9), t - .15, .5); add(fx, SM.hit('gran_cassa', 'hit', .6), t + .05, .5); add(fx, SM.hit('snare', 'on', .5), t + .05, .2)

# ── narration ──
voc = np.zeros((N, 2), np.float32)
for id_, t in VO.items():
    x, sr = sf.read(os.path.join(VD, f'{id_}.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR); x = X.compress(x / (np.abs(x).max() + 1e-9) * .8, thr=.22, ratio=3.0); add(voc, x, t, 1.0, 0)
def rms(a):
    m = np.abs(a).sum(1) > 1e-4
    return float(np.sqrt(np.mean(a[m] ** 2))) if m.any() else 1e-9
voc *= .25 / rms(voc); music *= (.25 / rms(music)) * 10 ** (-6 / 20)
env = np.abs(voc).max(1); k = int(.25 * SR); env = np.convolve(env, np.ones(k) / k, 'same')
music *= (1 - .38 * np.clip(env / (env.max() + 1e-9) * 3, 0, 1))[:, None]
fx *= (.25 / max(rms(fx), 1e-9)) * 10 ** (-11 / 20); fx = X.limit(fx, .7)
L = int(DUR * SR)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True); os.makedirs(os.path.join(HERE, 'stems'), exist_ok=True)
mixed = X.limit(voc + music + fx, .9)[:L]; fade = int(1.0 * SR); mixed[-fade:] *= np.linspace(1, 0, fade)[:, None]
for nm, a_ in [('narration', voc), ('music', music), ('sfx', fx)]: sf.write(os.path.join(HERE, 'stems', f'{nm}.wav'), a_[:L], SR)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mixed, SR)
print('mix', round(DUR, 2), 's · voice', round(rms(voc), 3), 'music', round(rms(music), 3), 'sfx', round(rms(fx), 3))
