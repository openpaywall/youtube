"""Forbes · first minute (60s spy titles): original spy big-band cue (E minor, 126 BPM) + paper foley + narration → stems and out/mix.wav.
Stabs = the film's cut points (events.json meta.stabs, already snapped to the 16th grid). Stop-time: the band drops out on the 300,000 stab.
Motif: B3–E4–G4 | F#4–D4–E4 (diatonic, leaps and a turn; no chromatic crawl).
"""
import sys, os, json
import numpy as np, soundfile as sf, soxr
from scipy.signal import butter, sosfilt, fftconvolve
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.path.abspath(os.path.join(HERE, '../..')); sys.path.insert(0, LIB)
from core.audio import sampler as SM
from core.audio import sfx as X
from core.audio.sfx import SR, add
SM.seed(37); RNG = np.random.default_rng(37)

ev = json.load(open(os.path.join(HERE, 'events.json'))); E = ev['ev']; DUR = ev['dur']
meta = next(e for e in E if e['type'] == 'meta'); SS = meta['S']; STABS = meta['stabs']
N = int((DUR + 1.5) * SR)
BPM = 126; BEAT = 60 / BPM; BAR = 4 * BEAT
def B(n, k=1.0): return (n - 1) * BAR + (k - 1) * BEAT
def bar_of(t): return int(round(t / BAR)) + 1
bus = {k: np.zeros((N, 2), np.float32) for k in ['brass', 'guitar', 'bass', 'drums', 'perc', 'keys']}
def put(b, x, t, g=1.0, pan=0.0):
    if 0 <= t < DUR + 1: add(bus[b], x, t, g, pan)
def swing(n, k8): beat, half = divmod(k8, 2); return B(n, 1 + beat + (.6 if half else 0))

ev_t = {s['name']: s['t'] for s in STABS}
t300 = ev_t['freeze']; tRows = ev_t['rows']; tA01 = SS['a01']; tA08 = SS['a08']; t4m = ev_t['4 million']; tCut = ev_t['cut']
STOP = (t300 + .3, tRows - .02)

CH = {
    'Em7':   (['E2', 'E3', 'G3', 'B3', 'D4'], ['B4', 'D5', 'E5', 'G5']),
    'C7s11': (['C3', 'E3', 'A#3', 'F#3'], ['E4', 'A#4', 'C5', 'F#5']),
    'B7s9':  (['B2', 'D#3', 'A3', 'B3'], ['D#4', 'A4', 'D5', 'F#5']),
    'Fm6':   (['F2', 'F3', 'C4', 'D4'], ['G#4', 'C5', 'D5', 'F5']),
    'Em69':  (['E2', 'E3', 'B3', 'C#4', 'F#3'], ['G4', 'B4', 'C#5', 'F#5', 'E5']),
}
PRE = .008
def stab(t, ch, vel=.9, crash=True, dur=.2):
    tb, tp = CH[ch]
    for i, p in enumerate(tb): put('brass', SM.note('trombone_stac', p, dur, vel, release=.08), t - PRE, .55, -.35 + i * .08)
    for i, p in enumerate(tp): put('brass', SM.note('trumpet_stac', p, dur, vel, release=.08), t - PRE, .5, .1 + i * .1)
    put('brass', SM.note('trombone', tb[1], .12, vel * .9, release=.06), t - PRE, .35, -.2)
    if crash and vel > .6: put('drums', SM.hit('drum_kit', 'crash_left', vel), t, .5 * vel, .25)
    put('drums', SM.hit('drum_kit', 'kick_drum_left', vel), t, .6, 0)

# ── surf guitar with a home-made spring reverb ──
def spring_ir(dur=2.0):
    n = int(dur * SR); ir = np.zeros(n, np.float32); L = int(.032 * SR); tt = np.arange(L) / SR
    f = 3800 * np.exp(-tt / .012) + 180; ch = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / .018)
    per = int(.041 * SR); pos = int(.012 * SR); k = 0
    while pos + L < n and k < 50:
        ir[pos:pos + L] += ch * (.72 ** k) * (1 if k % 2 == 0 else -.8); pos += per + (k % 3) * 37; k += 1
    ir += (RNG.standard_normal(n) * np.exp(-np.arange(n) / SR / .5) * .08).astype(np.float32)
    ir = sosfilt(butter(2, [160, 4200], 'band', fs=SR, output='sos'), ir).astype(np.float32)
    return ir / (np.sqrt(np.sum(ir ** 2)) + 1e-9)
def gtr(t, p, dur=.5, vel=.8, g=.55, pan=-.2, slide=None):
    x = SM.note('electric_guitar', p, dur, vel, release=.25)
    if slide is not None:
        n0 = int(.05 * SR); tail = x[n0:]; r = np.linspace(1, 2 ** (slide / 12), len(tail)); idx = np.cumsum(r); idx = idx[idx < len(tail) - 1]
        x = np.concatenate([x[:n0], np.interp(idx, np.arange(len(tail)), tail).astype(np.float32)])
    put('guitar', x, t, g, pan)

MOTIF = [('B3', 0, .75), ('E4', .75, .5), ('G4', 1.25, 1.0), ('F#4', 2.5, .5), ('D4', 3.0, .5), ('E4', 3.5, 1.0)]
def motif(t, inst='electric_guitar', octv=0, vel=.7, g=.5, pan=-.2, b='guitar'):
    for p, at, d in MOTIF:
        m = SM.midi(p) + 12 * octv
        if inst == 'electric_guitar': gtr(t + at * BEAT, m, d * BEAT * 1.1, vel, g, pan)
        else: put(b, SM.note(inst, m, d * BEAT * .95, vel, release=.12), t + at * BEAT, g, pan)

# ── rhythm section ──
PROG = ['E', 'E', 'C7', 'B7']
ROOT = {'E': 40, 'C7': 36, 'B7': 35}; THIRD = {'E': 3, 'C7': 4, 'B7': 4}
def chord_of(n): return PROG[(n - 1) % 4]
def walk_bar(n, vel=.8):
    c = chord_of(n); r = ROOT[c]; nr = ROOT[chord_of(n + 1)]
    line = [r, r + THIRD[c], r + 7, nr + (1 if RNG.random() < .5 else -1)]
    for k in range(4): put('bass', SM.note('jazz_bass', line[k], BEAT * .9, vel * (1.05 if k == 0 else .9), release=.1), B(n, 1 + k), .9)
def riff_bar(n, vel=.8):   # cold-open ostinato: root-root-fifth-flat7, dotted
    r = ROOT[chord_of(n)] if n > 2 else 40
    for at, iv in [(0, 0), (.75, 0), (1.5, 7), (2.5, 10), (3.0, 7), (3.5, 0)]:
        put('bass', SM.note('jazz_bass', r + iv, BEAT * .55, vel, release=.08), B(n) + at * BEAT, .9)
        gtr(B(n) + at * BEAT, r + iv + 12, BEAT * .4, vel * .7, .28, -.3)
def ride_bar(n, vel=.5):
    for k8 in range(8): put('drums', SM.hit('drum_kit', 'ride_left', .4 + .15 * (k8 % 2 == 0)), swing(n, k8), .32 * vel / .5, .35)
    for bt in (2, 4): put('drums', SM.hit('drum_kit', 'snare_rest_1', .45), B(n, bt), .45, -.1); put('drums', SM.hit('drum_kit', 'hi_hat_closed', .4), B(n, bt), .3, .35)
def hat_bar(n, vel=.45):
    for k8 in range(8): put('drums', SM.hit('drum_kit', 'hi_hat_closed', vel * (1 if k8 % 2 == 0 else .7)), swing(n, k8), .3, .35)
LAT = [(0, 'bongo_high'), (.75, 'bongo_muted'), (1.5, 'bongo_low_high_velocity'), (2, 'bongo_high'), (2.75, 'bongo_muted'), (3.5, 'bongo_low_low_velocity')]
def bongo_bar(n, vel=.7):
    for bt, w in LAT: put('perc', SM.hit('world_perc', w, vel), B(n, 1 + bt), .45, .35)
def shaker_bar(n):
    for k8 in range(8): put('perc', SM.hit('world_perc', 'egg_shaker_soft', .35 + .15 * (k8 % 2 == 0)), swing(n, k8), .3, -.3)
def harpsi_bar(n, vel=.5):
    c = chord_of(n); tones = {'E': ['E4', 'G4', 'B4', 'G4'], 'C7': ['E4', 'G4', 'A#4', 'G4'], 'B7': ['D#4', 'F#4', 'A4', 'F#4']}[c]
    for k8 in range(8): put('keys', SM.note('harpsichord', tones[k8 % 4], BEAT * .45, vel, release=.1), B(n) + k8 * BEAT / 2, .4, .25)
def organ_bar(n, vel=.35):
    tb, tp = CH['Em7' if chord_of(n) == 'E' else 'C7s11' if chord_of(n) == 'C7' else 'B7s9']
    for p in tp[:3]: put('keys', SM.note('organ_soft', SM.midi(p) - 12, BAR * .95, vel, release=.3), B(n), .22, -.1)

def bars(t0, t1): return range(bar_of(t0), bar_of(t1))
# cold open (0 → the cut): riff + hats + bongos; the guitar motif under the claim
for n in bars(0, tCut): riff_bar(n, .75); hat_bar(n); bongo_bar(n, .55)
motif(B(1, 1), octv=0, vel=.6, g=.4)
# the cut → the freeze: bass pulse on E only, vibes tremolo
for n in bars(tCut, t300):
    for k in range(8): put('bass', SM.note('jazz_bass', 40, BEAT * .4, .7, release=.06), B(n) + k * BEAT / 2, .8)
put('keys', SM.note('vibraphone_bowed', 'B4', t300 - tCut, .4, release=.2), tCut, .35, .2)
gtr(tCut, 'E3', .9, .8, .5, -.2, slide=-12)
# the rows: harpsichord ticks + shaker + bass pedal
for n in bars(tRows, tA01): harpsi_bar(n, .5); shaker_bar(n); put('bass', SM.note('jazz_bass', 40, BAR * .8, .7, release=.2), B(n), .8)
# the story: full band
for n in bars(tA01, tA08):
    walk_bar(n, .8); ride_bar(n); organ_bar(n)
    if SS['a03'] <= B(n) < SS['a05']: bongo_bar(n, .6)
    if SS['a06'] <= B(n): shaker_bar(n)
for t in [SS['a01'], SS['a05'], SS['a06'] + 4 * BAR]: motif(B(bar_of(t)) + BAR, octv=0, vel=.65, g=.42)
motif(B(bar_of(SS['a03'])) + BAR, 'trumpet_mute', octv=1, vel=.55, g=.3, pan=.25, b='brass')
# the discrepancy: drums out, bass pedal + bongos + timpani roll into the big stab
for n in bars(tA08, t4m):
    put('bass', SM.note('jazz_bass', 40, BEAT * .9, .8, release=.1), B(n), .9); put('bass', SM.note('jazz_bass', 40, BEAT * .9, .7, release=.1), B(n, 3), .9)
    bongo_bar(n, .5)
roll0 = t4m - 1.6
for i in range(int(1.6 / .06)): put('perc', SM.hit('drum_kit', 'snare_2', .25 + .6 * i / 26), roll0 + i * .06, .35, 0)
# button: low E surf guitar with a long spring tail, bass in unison
gtr(t4m, 'E2', 2.6, .9, .6, -.15); put('bass', SM.note('jazz_bass', 40, 2.4, .9, release=.8), t4m, .9)
# stabs
for s in STABS: stab(s['t'], s['chord'], s['v'], crash=s['v'] >= .75)
for e in E:
    if e['type'] == 'vib': put('keys', SM.note('vibraphone_hard', ['B5', 'D6', 'E6', 'G6'][e['k']], 1.2, .55, release=.8), e['t'], .4, .3)

# spring on the guitar
gb = bus['guitar']; ir = spring_ir()
wet = np.stack([fftconvolve(gb[:, c], ir)[:N] for c in range(2)], 1).astype(np.float32)
bus['guitar'] = gb * .8 + wet * .5
# stop-time: everything but the stab's own tail drops out
a, b = int(STOP[0] * SR), int(STOP[1] * SR); fo = int(.08 * SR)
for k in bus:
    if k in ('brass',): continue
    x = bus[k]; x[a:a + fo] *= np.linspace(1, 0, fo)[:, None]; x[a + fo:b] = 0
x = bus['brass']; x[a + int(.35 * SR):b] *= 0
music = sum(bus.values()); music = SM.room(music, size=.3, mix=.14)[:N]

# ── foley ──
fx = np.zeros((N, 2), np.float32)
def nz(d): return RNG.standard_normal(int(round(d * SR)))
def n1(x, p=1.0): m = np.abs(x).max(); return x * p / m if m > 0 else x
def env_ad(d, a, tau): tt = X.t_(d); return np.minimum(1, tt / max(a, 1e-4)) * np.exp(-np.maximum(0, tt - a) / tau)
def card_slap():
    d = .14; tt = X.t_(d); return n1(np.sin(2 * np.pi * 95 * tt) * X.env_exp(d, .025) * .9 + X.bp(nz(d), 700, 4500) * X.env_exp(d, .012) * 1.1) * .8
def scissor(k=2):
    out = np.zeros(int(.35 * SR))
    for i, f in enumerate([4200, 3600, 3900][:k]):
        d = .12; tt = X.t_(d); x = X.hp(nz(d), 3000) * X.env_exp(d, .004) + np.sin(2 * np.pi * f * tt) * X.env_exp(d, .02) * .5
        s = int(i * .075 * SR); out[s:s + len(x)] += x
    return n1(out) * .7
def paper_slide(): d = .24; return n1(X.bp(nz(d), 1200, 6000) * env_ad(d, .16, .04)) * .5
def paper_whoosh(): d = .42; return n1(X.bp(nz(d), 500, 5000) * np.sin(np.pi * X.t_(d) / d) ** 2) * .55
def paper_flip():
    out = np.zeros(int(.25 * SR))
    for k in range(2): x = X.bp(nz(.05), 900, 5000) * X.env_exp(.05, .01); s = int(k * .07 * SR); out[s:s + len(x)] += x
    return n1(out) * .45
def step(): d = .08; tt = X.t_(d); return n1(X.bp(nz(d), 300, 3000) * X.env_exp(d, .012) + np.sin(2 * np.pi * 120 * tt) * X.env_exp(d, .015) * .6) * .45
for e in E:
    t, ty, gg = e['t'], e['type'], e.get('g', 1)
    if ty == 'stamp': add(fx, card_slap(), t, 1.0, .1); add(fx, X.thump(.4, f=70), t, .5, 0)
    elif ty == 'scissor': add(fx, scissor(2), t - .1, .9, 0)
    elif ty == 'snip': add(fx, scissor(1), t - .02, .5 * gg, -.2 + .4 * RNG.random())
    elif ty == 'snip_mass':
        for i in range(10): add(fx, scissor(1), t + .3 + i * .055, .35, -.5 + RNG.random())
        add(fx, paper_whoosh(), t + .4, .5, 0)
    elif ty == 'card_slap': add(fx, card_slap(), t, .8 * gg, 0)
    elif ty == 'paper_slide': add(fx, paper_slide(), t, .7 * gg, .2)
    elif ty == 'paper_whoosh': add(fx, paper_whoosh(), t, .7 * gg, 0)
    elif ty == 'paper_flip': add(fx, paper_flip(), t, .7, 0)
    elif ty == 'iris': add(fx, paper_whoosh(), t - .2, .5, 0)
    elif ty == 'tie': add(fx, paper_whoosh(), t - .2, .3, -.3)
    elif ty == 'step': add(fx, step(), t, .6 * gg, -.1)

# ── narration ──
voc = np.zeros((N, 2), np.float32)
for id_, t in SS.items():
    if id_ not in ('c01','c02','c03','a01','a03','a04','a05','a06','a07','a08','a09'): continue
    x, sr = sf.read(os.path.join(HERE, 'voice', f'{id_}.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR); x = X.compress(x / (np.abs(x).max() + 1e-9) * .8, thr=.22, ratio=3.0); add(voc, x, t, 1.0, 0)
def rms(a):
    m = np.abs(a).sum(1) > 1e-4
    return float(np.sqrt(np.mean(a[m] ** 2))) if m.any() else 1e-9
voc *= .25 / rms(voc); music *= (.25 / rms(music)) * 10 ** (-9 / 20)
env = np.abs(voc).max(1); k = int(.2 * SR); env = np.convolve(env, np.ones(k) / k, 'same')
music *= (1 - .35 * np.clip(env / (env.max() + 1e-9) * 3, 0, 1))[:, None]
fx *= (.25 / max(rms(fx), 1e-9)) * 10 ** (-13 / 20); fx = X.limit(fx, .7)
L = int(DUR * SR); fade = int(.6 * SR)
os.makedirs(os.path.join(HERE, 'out'), exist_ok=True); os.makedirs(os.path.join(HERE, 'stems'), exist_ok=True)
mixed = X.limit(voc + music + fx, .9)[:L]; mixed[-fade:] *= np.linspace(1, 0, fade)[:, None]
for nm, a_ in [('narration', voc), ('music', music), ('sfx', fx)]: sf.write(os.path.join(HERE, 'stems', f'{nm}.wav'), a_[:L], SR)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mixed, SR)
print('mix', round(DUR, 2), 's · voice', round(rms(voc), 3), 'music', round(rms(music), 3), 'sfx', round(rms(fx), 3))
