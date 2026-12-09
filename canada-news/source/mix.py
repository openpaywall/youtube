"""ENSHITTIFICATION · Canada — news-package sound: the existing narration (shifted onto the new clock) + an original 120 BPM news theme
(VSCO 2 CE / VCSL samples via core/audio/sampler) that plays full under the sting, the rundown and each part bumper, then thins to beds
per chapter + package foley from events.json. Writes out/mix.wav (48 kHz stereo, unmastered) and out/stems/.
Run: /home/user/ref/lemo-opuscar/.venv/bin/python mix.py"""
import json, os, sys, re
import numpy as np, soundfile as sf, soxr
LIB = '/home/user/ref/lemo-opuscar'; sys.path.insert(0, os.path.join(LIB, 'core/audio'))
import sfx as X
import sampler as S
SR = X.SR
HERE = os.path.dirname(os.path.abspath(__file__))
EVD = json.load(open(os.path.join(HERE, 'events.json'))); DUR, EV = EVD['dur'], EVD['ev']
d = open(os.path.join(HERE, 'data.js')).read()
LINES = json.loads(d[d.index('=') + 1:d.index(';\nexport const META')]); META = json.loads(d[d.index('META =') + 6:].rstrip().rstrip(';'))
N = int(DUR * SR) + SR
tt = np.arange(N) / SR

# ———— narration ————
vo = np.zeros(N, np.float32); spans = []
for lid, l in LINES.items():
    x, sr = sf.read(f'/home/user/films/canada/out/voice/{lid}.wav', dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR).astype(np.float32)
    a = int(l['t0'] * SR); n = min(len(x), N - a); vo[a:a + n] += x[:n]; spans.append((l['t0'], l['t0'] + len(x) / SR))
vo = X.hp(vo, 90).astype(np.float32); vo = X.compress(vo / (np.abs(vo).max() + 1e-9) * .8, .3, 3).astype(np.float32)

# ———— score ————
BPM, T0 = 120, 1.5; B = 60 / BPM; BAR = 4 * B
NOTE = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11, 'Bb': 10, 'Eb': 3, 'Ab': 8, 'F#': 6}
def triad(ch, o):
    m = ch.endswith('m'); root = ch[:-1] if m else ch
    r = 12 * (o + 1) + NOTE[root]; return [r, r + (3 if m else 4), r + 7]
PROG = {0: ['Em', 'C', 'G', 'D'], 1: ['Em', 'C', 'G', 'D'], 2: ['Am', 'F', 'C', 'G'], 3: ['Em', 'C', 'Am', 'B'], 4: ['Dm', 'Bb', 'F', 'C'], 5: ['Em', 'C', 'G', 'D'],
        6: ['Am', 'Dm', 'E', 'Am'], 7: ['Cm', 'Ab', 'Eb', 'Bb'], 8: ['G', 'D', 'Em', 'C'], 9: ['Em', 'C', 'Am', 'B'], 10: ['Am', 'F', 'C', 'G']}
BED = {1: 'pulse', 2: 'pad', 3: 'pulse', 4: 'pulse', 5: 'pulse', 6: 'sparse', 7: 'pad', 8: 'pad', 9: 'pulse', 10: 'pad'}
CHS = sorted((float(t), int(c)) for c, t in META['ch'].items())
BUMPS = META['bumps']; CLOSE, END = META['closeT'], META['endT']
FULL = [(0, 6.0 + 8 * BAR)] + [(b, b + META['bump'] + 6 * BAR) for b in BUMPS] + [(CLOSE - .3, END)]
def chap(t):
    c = 1
    for a, k in CHS:
        if t >= a - .01: c = k
    return c
def state(t):
    if t >= END: return 'off'
    for a, b in FULL:
        if a <= t < b: return 'full'
    # one bar of rest before each bumper and before the close, so the hits land on air
    for b in BUMPS + [CLOSE]:
        if b - BAR <= t < b: return 'off'
    return BED[chap(t)]

M = []
def ev(t, inst, pitch, dur, vel, pan=0, gain=1.0, **kw): M.append(dict(t=t, inst=inst, pitch=pitch, dur=dur, vel=vel, pan=pan, gain=gain, **kw))
def stab(t, notes, v=.9, d=.35): [ev(t, ins, n + o, d, v, pan, g) for ins, o, pan, g in [('trumpet_stac', 12, .15, .9), ('horn_stac', 0, -.2, 1.0), ('trombone_stac', -12, .05, 1.0)] for n in notes]

# sting
for i, p in enumerate([64, 67, 71, 76]): ev(i * .02, 'violins_trem', p, .42, .25 + i * .05, (i - 1.5) * .2, .5, attack=.35)
stab(.4, [64, 67, 71], .95, .5)
ev(.4, 'timpani', 'E3', 1, .95, 0, 1.3); ev(.4, 'bass_drum', None, None, .9, 0, 1.1); ev(.4, 'crash', None, None, .7, .1, .7)
for i, p in enumerate([76, 83, 79, 88]): ev(.82 + i * .1, 'glockenspiel', p, .6, .55, .3 - i * .2, .7)

nb = int((END - T0) / BAR) + 1
for bar in range(nb):
    tb = T0 + bar * BAR; st0 = state(tb + .1); c = chap(tb + .1)
    prog = PROG[c if tb > 6.0 else 0]; ch = prog[bar % 4]; tri = triad(ch, 3)
    pat = [tri[0] + 12, tri[2] + 12, tri[0] + 24, tri[2] + 12]
    full = st0 == 'full'
    for k in range(8):   # spiccato violins
        t = tb + k * B / 2; st = state(t)
        if st == 'off' or st == 'pad': continue
        if st == 'sparse' and k % 4: continue
        if st == 'pulse' and k % 2: continue
        v = (.42 if k % 2 == 0 else .32) * (1 if st == 'full' else .55)
        ev(t, 'violins_spic', pat[k % 4], .2, v, .25, .55 if st == 'full' else .4)
    for k in range(4):   # pizzicato bass
        t = tb + k * B; st = state(t)
        if st == 'off': continue
        if st == 'pad' and k: continue
        if st == 'sparse' and k % 2: continue
        ev(t, 'contrabass_pizz', tri[0] - 12, .4, (.72 if k == 0 else .5) * (1 if st == 'full' else .7), -.1, .9 if st == 'full' else .6)
    if st0 in ('full', 'pad', 'pulse', 'sparse'):   # sustained pad
        g = .5 if full else .32
        ev(tb, 'horn', tri[1], BAR, .3, -.25, g, attack=.3); ev(tb, 'horn', tri[2], BAR, .28, .25, g * .9, attack=.3)
        if st0 == 'pad': ev(tb, 'cellos', tri[0] - 12, BAR, .3, -.1, .45, attack=.4, release=.5); ev(tb, 'violins', tri[2] + 12, BAR, .22, .2, .22, attack=.5, release=.6)
    if full:
        for k in range(4):
            t = tb + k * B
            if state(t) != 'full': continue
            if k in (0, 2): ev(t, 'bass_drum', None, None, .55, 0, .7)
            if k in (1, 3) and t > 3.4: ev(t, 'snare2', None, None, .35, .1, .35)
    elif st0 == 'pulse':
        ev(tb, 'bass_drum', None, None, .35, 0, .45)

# rundown glock rows, bumpers, close, end
for e in EV:
    if e['type'] == 'rowg': ev(e['t'], 'glockenspiel', [76, 79, 83, 88][e.get('i', 0) % 4], .5, .5, .2, .55)
for b in BUMPS:
    stab(b, [64, 67, 71], .85, .4); ev(b, 'timpani', 'E3', 1, .85, 0, 1.1); ev(b, 'crash', None, None, .55, .1, .5); ev(b, 'bass_drum', None, None, .9, 0, 1.0)
for i in range(4): ev(CLOSE + .3 + i * .4, 'glockenspiel', [76, 79, 83, 88][i], .6, .55, -.3 + i * .2, .6)
for i in range(10): ev(END - .5 + i * .05, 'timpani', 'B2', .3, .35 + i * .05, 0, .6)
for ins, ns, g in [('trumpet', [76, 80, 83], .7), ('horn', [64, 68, 71], .8), ('trombone', [52, 59], .8), ('violins', [76, 80, 83, 88], .5), ('cellos', [40, 52], .7)]:
    for n in ns: ev(END, ins, n, 3.2, .78, 0, g, attack=.02, release=1.4)
ev(END, 'timpani', 'E3', 1, 1.0, 0, 1.3); ev(END, 'crash', None, None, .8, 0, .8); ev(END, 'tubular_bells', 'E5', 3, .7, .2, .6); ev(END, 'bass_drum', None, None, 1.0, 0, 1.1)
for i, p in enumerate([76, 80, 83, 88]): ev(END + .35 + i * .09, 'glockenspiel', p, .8, .5, -.3 + i * .2, .55)
# chapter hits: timpani on chapter openers
for a, c in CHS:
    if c > 1: ev(a + (.0 if a - META['bump'] not in BUMPS else 0), 'timpani', 'E3', 1, .55, 0, .7)

print('notes', len(M), flush=True)
music = S.render(M, DUR + 1, master=False)[:N]
if len(music) < N: music = np.pad(music, ((0, N - len(music)), (0, 0)))
# synth pulse under 'full' only
def saw(f, d): t = X.t_(d); return 2 * ((t * f) % 1) - 1
for bar in range(nb):
    tb = T0 + bar * BAR; c = chap(tb + .1); ch = PROG[c if tb > 6.0 else 0][bar % 4]
    f = 440 * 2 ** ((12 * 3 + NOTE[ch.rstrip('m')] - 69) / 12)
    for k in range(16):
        t = tb + k * B / 4
        if state(t) != 'full': continue
        x = X.lp(saw(f, .11) * X.env_exp(.11, .045), 900); X.add(music, x.astype(np.float32), t, .14 * (1.0 if k % 4 else .6))
music = S.room(music, .35, .14)

# ———— foley ————
fx = np.zeros((N, 2), np.float32)
R = np.random.default_rng(3)
for e in EV:
    t, ty = e['t'], e['type']
    if t < 0: continue
    if ty == 'swish': X.add(fx, X.whoosh(.32, .7), t, .6, -.4)
    elif ty == 'whoosh': X.add(fx, X.whoosh(.38, .8), t - .1, .5, .3)
    elif ty == 'glint': X.add(fx, X.ding(.4), t, .25, .4)
    elif ty == 'sting': X.add(fx, X.thump(.9, 60), t, .6)
    elif ty == 'hit': X.add(fx, X.thump(.9, 60), t, .55)
    elif ty == 'cut': X.add(fx, X.thump(.45, 85), t, .28); X.add(fx, X.whoosh(.12, .3), t - .04, .12, (R.random() - .5) * .6)
    elif ty == 'slam': X.add(fx, X.thump(.55, 80), t, .3); X.add(fx, X.whoosh(.16, .45), t - .08, .2, .3)
    elif ty == 'slam_l': X.add(fx, X.whoosh(.13, .35), t - .06, .14, -.2)
    elif ty == 'row': X.add(fx, X.click(.8, .7), t, .22, .3); X.add(fx, X.thump(.35, 110), t, .18)
    elif ty == 'tick_ok': X.add(fx, X.pop(.5), t, .2, .3)
    elif ty == 'tick_x': X.add(fx, X.thump(.4, 140), t, .2); X.add(fx, X.click(.6, .6), t, .16, -.2)
    elif ty == 'pop': X.add(fx, X.pop(.6), t, .25, (R.random() - .5) * .6)
    elif ty == 'tick': X.add(fx, X.click(1.5, .5), t, .14, (R.random() - .5) * .8)
    elif ty == 'mark': X.add(fx, (X.bp(X.noise(.35), 2500, 7000) * np.sin(np.pi * X.t_(.35) / .35)).astype(np.float32), t, .08, .3)
    elif ty == 'flap':
        for i in range(2): X.add(fx, X.click(1.1 + i * .15, .6), t + i * .04, .2, .2)
    elif ty == 'card': X.add(fx, X.thump(.6, 65), t, .4); X.add(fx, X.whoosh(.2, .5), t - .08, .25)
    elif ty == 'bar': X.add(fx, X.lp(X.whoosh(.4, .6), 2200), t, .25, -.2)
    elif ty == 'swipe': X.add(fx, X.whoosh(.2, .45), t, .18, .3)
    elif ty == 'stamp': X.add(fx, X.thump(.9, 90), t, .5); X.add(fx, X.clack(.7, .8), t, .3)
    elif ty == 'stamp_l': X.add(fx, X.thump(.6, 110), t, .3); X.add(fx, X.clack(.9, .6), t, .2)
    elif ty == 'quote': X.add(fx, X.thump(.6, 95), t, .3); X.add(fx, X.whoosh(.25, .5), t - .05, .2, -.2)
    elif ty == 'hit_s': X.add(fx, X.thump(.6, 70), t, .3)
    elif ty == 'paper':
        X.add(fx, (X.bp(X.noise(.35), 1200, 6000) * X.env_exp(.35, .12)).astype(np.float32), t, .2, .4); X.add(fx, X.whoosh(.3, .6), t, .25, .4)
    elif ty == 'roll':
        for i in range(10): X.add(fx, X.click(1.8, .4), t + i * .05, .1, .3)
    elif ty == 'draw': X.add(fx, (X.bp(X.noise(e.get('dur', 1)), 3000, 7000) * np.sin(np.pi * X.t_(e.get('dur', 1)) / e.get('dur', 1))).astype(np.float32), t, .04, -.2)
    elif ty == 'ding': X.add(fx, X.ding(.7), t, .3, .3)
    elif ty == 'type':
        for i in range(10): X.add(fx, X.clack(1.4 + R.random() * .3, .5), t + i * .08, .1, .3)
    elif ty == 'print':
        for i in range(14): X.add(fx, X.click(2.2 + R.random() * .4, .5), t + i * .025, .08, .2)
    elif ty == 'pulse': tt2 = X.t_(.3); X.add(fx, (np.sin(2 * np.pi * 880 * tt2) * X.env_exp(.3, .08)).astype(np.float32), t, .18)
    elif ty == 'zoom': X.add(fx, X.lp(X.whoosh(.7, .9), 1800), t, .35)
    elif ty == 'end': X.add(fx, X.thump(1.0, 55), t, .5)
fx = S.room(fx, .2, .08)

# ———— ducking + sum ————
duck = np.ones(N, np.float32)
for a, b in spans:
    i0, i1 = max(0, int((a - .15) * SR)), min(N, int((b + .3) * SR))
    duck[i0:i1] = .45
# smooth the duck curve (≈120 ms)
k = int(.12 * SR); duck = np.convolve(duck, np.ones(k, np.float32) / k, mode='same').astype(np.float32)
music *= duck[:, None]
cut = (1 - duck) / .55
band = np.stack([X.bp(music[:, c], 1200, 5000) for c in range(2)], 1).astype(np.float32)
music -= band * (cut * .5)[:, None]
fxd = fx * (.75 + .25 * duck)[:, None]

os.makedirs(os.path.join(HERE, 'out', 'stems'), exist_ok=True)
for name, x in (('music', music), ('fx', fxd), ('vo', np.stack([vo, vo], 1))):
    sf.write(os.path.join(HERE, 'out', 'stems', name + '.wav'), x[:int(DUR * SR)], SR, subtype='PCM_16')
mix = music * .8 + fxd * .7 + np.stack([vo, vo], 1) * 1.25
fade = np.clip((DUR - tt) / 1.0, 0, 1); mix *= fade[:, None]
mix = mix[:int(DUR * SR)]
mix = np.stack([X.limit(mix[:, 0], .95), X.limit(mix[:, 1], .95)], 1)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix, SR, subtype='PCM_24')
print('mix', mix.shape, 'peak', float(np.abs(mix).max()))
print('\n'.join(S.credits(sorted({e['inst'] for e in M}))))
