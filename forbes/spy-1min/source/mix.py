"""Forbes · first minute, 60s spy titles: original big-band score (D minor, 132 BPM, sections restart on each cut),
paper foley, the approved narration (unchanged words, from forbes/stick-1min/stems/narration.wav) and the mix.
Run from the library root: .venv/bin/python films/forbes-spy/mix.py  →  stems/{narration,music,sfx}.wav, out/mix.wav
Only CC0 instruments (VSCO 2 CE, VCSL, FreePats, Karoryfer): no attribution required."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.path.abspath(os.path.join(HERE, '../..')); sys.path.insert(0, LIB)
import numpy as np, soundfile as sf, soxr
from scipy.signal import butter, sosfilt, fftconvolve
from core.audio import sampler as S
from core.audio import sfx as X
from core.audio.sfx import SR, add

S.seed(11); RNG = np.random.default_rng(11)
K = json.load(open(os.path.join(HERE, 'cues.json'))); DUR = K['end']; N = int((DUR + 1.5) * SR)
BPM = 132; BEAT = 60 / BPM; BAR = 4 * BEAT
bus = {k: np.zeros((N, 2), np.float32) for k in ['brass', 'guitar', 'bass', 'drums', 'perc', 'keys']}
def put(b, x, t, g=1.0, pan=0.0):
    if 0 <= t < DUR + 1: add(bus[b], x, t, g, pan)
# sections with no music at all (stop-time): everything starting or ringing here is cut to true zero
SILENT = [(K['freeze'], K['sept'] - .01), (K['stop'] + .02, DUR + 2)]

# ───────── brass stabs = the cuts ─────────
CH = {
    'Dm7':  (['D2', 'D3', 'F3', 'A3', 'C4'], ['A4', 'C5', 'D5', 'F5']),
    'Bb7':  (['A#2', 'A#3', 'D4', 'G#3'], ['D4', 'G#4', 'A#4', 'E5']),
    'A7b9': (['A2', 'C#3', 'G3', 'A3'], ['C#4', 'G4', 'A#4', 'E5']),
    'Gm6':  (['G2', 'G3', 'A#3', 'E4'], ['A#4', 'D5', 'E5', 'G5']),
    'Dm6':  (['D2', 'D3', 'A3', 'B3'], ['F4', 'A4', 'B4', 'D5']),
    'Ebm':  (['D#2', 'D#3', 'F#3', 'A#3'], ['F#4', 'A#4', 'D#5', 'F#5']),
    'Dm9':  (['D2', 'D3', 'A3', 'C4', 'E3'], ['F4', 'A4', 'C5', 'E5']),
}
PRE = .008
def stab(t, ch, vel=.9, crash=True, dur=.18, g=1.0):
    tb, tp = CH[ch]
    for i, p in enumerate(tb): put('brass', S.note('trombone_stac', p, dur, vel, release=.08), t - PRE, .55 * g, -.35 + i * .08)
    for i, p in enumerate(tp): put('brass', S.note('trumpet_stac', p, dur, vel, release=.08), t - PRE, .5 * g, .1 + i * .1)
    put('brass', S.note('trombone', tb[1], .12, vel * .9, release=.06), t - PRE, .35 * g, -.2)
    if crash: put('drums', S.hit('crash', None, vel * .8), t, .45 * g, .25)
    put('drums', S.hit('bass_drum', None, vel), t, .7 * g, 0)
def long_chord(t, ch, dur, vel=.6, g=.35, att=.3):
    tb, tp = CH[ch]
    for i, p in enumerate(tb): put('brass', S.note('trombone', p, dur, vel, release=.8, attack=att), t, g, -.35 + i * .08)
    for i, p in enumerate(tp[:2]): put('brass', S.note('trumpet_mute', p, dur, vel * .8, release=.8, attack=att), t, g * .7, .2 + i * .1)

# original motif (dotted, D minor): D–F–E–C# | D  (a turn round the tonic, not a chromatic crawl)
MOTIF = [('D', 1.5), ('F', .5), ('E', .5), ('C#', 1.5), ('D', 2)]
def motif(inst, t, octv, vel=.6, g=.4, pan=0, stac=False, b='brass'):
    x = t
    for nm, bt in MOTIF:
        put(b, S.note(inst, f'{nm}{octv}', bt * BEAT * (.55 if stac else .9), vel, release=.15), x, g, pan); x += bt * BEAT

# surf guitar through a home-made spring (dispersive chirp echoes)
def spring_ir(dur=2.0):
    n = int(dur * SR); ir = np.zeros(n, np.float32); L = int(.032 * SR); tt = np.arange(L) / SR
    f = 3800 * np.exp(-tt / .012) + 180; ch = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / .018)
    per = int(.043 * SR); pos = int(.012 * SR); k = 0
    while pos + L < n and k < 50:
        ir[pos:pos + L] += ch * (.7 ** k) * (1 if k % 2 == 0 else -.8); pos += per + (k % 3) * 31; k += 1
    ir += (RNG.standard_normal(n) * np.exp(-np.arange(n) / SR / .5) * .08).astype(np.float32)
    ir = sosfilt(butter(2, [160, 4200], 'band', fs=SR, output='sos'), ir).astype(np.float32)
    return ir / (np.sqrt(np.sum(ir ** 2)) + 1e-9)
def gtr(t, p, dur=.6, vel=.85, g=.6, pan=-.15, slide=None):
    x = S.note('electric_guitar', p, dur, vel, release=.25)
    if slide is not None:
        n0 = int(.06 * SR); tail = x[n0:]; r = np.linspace(1, 2 ** (slide / 12), len(tail)); idx = np.cumsum(r); idx = idx[idx < len(tail) - 1]
        x = np.concatenate([x[:n0], np.interp(idx, np.arange(len(tail)), tail).astype(np.float32)])
    put('guitar', x, t, g, pan)

# grooves that restart on a cut: walking bass, brushes, rail snare, bongos
ROOTS = {'Dm': 38, 'Gm': 43, 'Bb': 34, 'A7': 33}
def walk(t0, t1, prog=('Dm', 'Dm', 'Gm', 'A7'), vel=.78, g=.9):
    t, k = t0, 0
    while t < t1 - .05:
        c = prog[(k // 4) % len(prog)]; r = ROOTS[c]; nxt = ROOTS[prog[((k // 4) + 1) % len(prog)]]
        line = [r, r + (4 if c == 'A7' else 3), r + 7, nxt + (1 if (k // 4) % 2 else -1)]
        put('bass', S.note('jazz_bass', line[k % 4], BEAT * .9, vel * (1.05 if k % 4 == 0 else .9), release=.1), t, g, 0)
        t += BEAT; k += 1
def brushes(t0, t1, vel=.3):
    t, k = t0, 0
    while t < t1 - .05:
        sw = t + (.6 * BEAT if k % 2 else 0) - (0 if k % 2 == 0 else .5 * BEAT) if False else t
        put('perc', S.hit('world_perc', 'egg_shaker_soft', .3 + .15 * (k % 2 == 0)), t + (BEAT * .1 if k % 2 else 0), .3, .3)
        if k % 4 == 2: put('drums', S.hit('snare2', 'taps', vel), t, .45, -.1)
        t += BEAT / 2; k += 1
def rail(t0, t1, vel=.45):
    t, k = t0, 0
    while t < t1 - .02:
        put('drums', S.hit('snare2', 'stick', vel * (1 if k % 4 == 0 else .7 if k % 4 == 2 else .45)), t, .4, -.05); t += BEAT / 4; k += 1
def bongos(t0, t1):
    PAT = [(0, 'bongo_high'), (.75, 'bongo_muted'), (1.5, 'bongo_low_high_velocity'), (2, 'bongo_high'), (2.75, 'bongo_muted'), (3.5, 'bongo_low_low_velocity')]
    t = t0
    while t < t1 - .05:
        for bt, w in PAT:
            if t + bt * BEAT < t1: put('perc', S.hit('world_perc', w, .6), t + bt * BEAT, .5, .3)
        for k in range(8):
            if t + k * BEAT / 2 < t1: put('perc', S.hit('world_perc', 'maracas_fw' if k % 2 == 0 else 'maracas_bw', .45), t + k * BEAT / 2, .28, -.3)
        t += BAR
def bongo(t, w='bongo_high', v=.75, g=.55, pan=.3): put('perc', S.hit('world_perc', w, v), t, g, pan)
def vib(t, p, d, v=.5, g=.4, pan=.2): put('keys', S.note('vibraphone', p, d, v), t, g, pan)

# ═══════ score ═══════
# cold open: a tape click, a low guitar note, two bongo pickups into the number
gtr(.1, 'D2', 1.6, .6, .35, slide=-2)
bongo(K['num'] - 2 * BEAT / 2, 'bongo_low_high_velocity', .7); bongo(K['num'] - BEAT / 2, 'bongo_high', .8)
stab(K['num'], 'Dm7', .95)
walk(K['num'], K['real'], vel=.72); brushes(K['num'], K['real'])
stab(K['real'], 'Bb7', .92, dur=.14); gtr(K['real'], 'A#2', 1.0, .9, .55, slide=-7)
walk(K['real'] + BEAT, K['rows'], prog=('Bb', 'A7'), vel=.6)
vib(K['three'], 'D5', 1.2, .5); vib(K['three'] + BEAT / 2, 'A4', 1.2, .45)
stab(K['rows'], 'Dm7', .9); rail(K['rows'], K['cust'], .42)
stab(K['cust'], 'A7b9', .95, dur=.12); gtr(K['cust'], 'A2', 1.1, .9, .6, slide=-12)
rail(K['cust'] + .5, K['freeze'], .3)
# stop-time (K.freeze → K.sept): true silence
stab(K['sept'], 'Dm7', .95)
walk(K['sept'], K['frank']); brushes(K['sept'], K['frank'])
motif('trumpet_mute', K['sept'] + 2 * BEAT, 4, vel=.55, g=.32, pan=.25)
stab(K['bank'], 'Gm6', .9)
stab(K['money'], 'Dm7', .8, crash=False, dur=.12, g=.8)
stab(K['aid'], 'Bb7', .88)
motif('electric_guitar', K['aid'] + BEAT, 2, vel=.6, g=.42, pan=-.2, b='guitar')
stab(K['frank'], 'Dm7', .85, dur=.12)
for i in range(5): put('drums', S.hit('snare2', 'stick', .55 + .06 * i), K['frankWord'] + i * .07, .45, -.1)
# the founder: a quieter scene, vibraphone and bass alone
stab(K['founder'], 'Ebm', .8, crash=False, dur=.14)
walk(K['founder'] + BEAT, K['crowd'], prog=('Dm', 'Gm'), vel=.6, g=.8)
for i, (dt, p) in enumerate([(0, 'D5'), (1.5, 'F5'), (2, 'E5'), (2.5, 'C#5'), (4, 'D5'), (6, 'A4'), (7.5, 'C5'), (8, 'A#4'), (8.5, 'G4'), (10, 'A4')]):
    vib(K['founder'] + .6 + dt * BEAT, p, BEAT * 1.6, .42, .4)
# the crowd: bongos and maracas
stab(K['crowd'], 'Dm7', .92); bongos(K['crowd'], K['forbes']); walk(K['crowd'], K['forbes'], vel=.75)
stab(K['cred'], 'A7b9', .7, crash=False, dur=.1, g=.7)
# the credential: the biggest chord so far
stab(K['forbes'], 'Gm6', 1.0); long_chord(K['forbes'] + .05, 'Gm6', 1.6, .55, .3)
stab(K['jpm'], 'Dm7', .9); walk(K['jpm'], K['stud']); brushes(K['jpm'], K['stud'])
stab(K['stud'], 'Bb7', .88); walk(K['stud'], K['early'], prog=('Dm', 'Gm', 'Dm', 'A7')); brushes(K['stud'], K['early'], .34)
motif('trumpet', K['stud'] + BEAT, 4, vel=.5, g=.26, pan=.2, stac=True)
for k, ch in zip(['mort', 'card', 'inv', 'ret'], ['Dm7', 'Gm6', 'Bb7', 'A7b9']): stab(K[k], ch, .85, dur=.12, g=.85)
# early: the handshake; a vibraphone line that climbs over forty years
stab(K['early'], 'Dm9', .8, crash=False)
walk(K['early'] + BEAT, K['disc'], prog=('Dm', 'Gm', 'Bb', 'A7'), vel=.62, g=.8)
stab(K['cheap'], 'Dm7', .7, crash=False, dur=.1, g=.7)
for i, p in enumerate(['D4', 'F4', 'A4', 'C5', 'D5', 'F5', 'A5', 'C6']): vib(K['big'] + i * BEAT, p, BEAT * 1.4, .4 + .03 * i, .38)
long_chord(K['big'] + 1.0, 'Dm9', K['forty'] - K['big'] - .6, .5, .26, att=1.5)
stab(K['forty'], 'Dm9', .85, dur=.2)
# the discrepancy: low trombones and a snare roll under the cut line; the big stab takes the four million away
stab(K['disc'], 'Ebm', .85, crash=False)
long_chord(K['disc'] + .2, 'Ebm', K['four'] - K['disc'] - .3, .45, .24, att=.8)
put('drums', S.hit('snare2', 'roll', .35), K['slight'], .35, 0)
stab(K['four'], 'A7b9', 1.0, dur=.22)
stab(K['stop'], 'Dm6', 1.0, dur=.16)
for b in bus.values():                                         # stop-time: true zero
    for a, z in SILENT: b[int(a * SR):int(z * SR)] = 0
bongo(DUR - .55, 'bongo_low_high_velocity', .8, .6, 0)         # one dry bongo after the silence

# mix the music buses (spring on guitar, a little room on the band)
gbus = bus['guitar']; spr = spring_ir()
for c in range(2): gbus[:, c] = gbus[:, c] * .75 + fftconvolve(gbus[:, c], spr)[:N] * .35
music = sum(bus.values()); music = S.room(music, size=.32, mix=.12)
music = music[:N]
for a, z in SILENT[:1]: music[int((a) * SR):int((z) * SR)] = 0
music[int((K['stop'] + .25) * SR):int((DUR - .56) * SR)] = 0

# ───────── foley: paper ─────────
fx = np.zeros((N, 2), np.float32)
def nb(d, lo, hi, tau): return X.bp(X.noise(d), lo, hi) * X.env_exp(d, tau)
slap = lambda v=1: X.lp(nb(.06, 250, 3500, .012), 3500) * v           # a card slapped down
shh = lambda d=.25: X.bp(X.noise(d), 1500, 7000) * np.sin(np.linspace(0, np.pi, int(round(d * SR)))) ** 2 * .6   # a cut / slide
tear = lambda d=.45: X.bp(X.noise(d), 900, 6000) * np.abs(np.sin(np.linspace(0, 40, int(round(d * SR))))) * X.env_exp(d, .25)
def letters(t0, n, step=60 / 132 / 4, v=.8):
    for i in range(n): add(fx, slap(v), t0 + i * step, .5, -.3 + .6 * i / max(1, n - 1))
add(fx, X.click(1.2, .5), .02, .25, 0)                                   # tape click
letters(K['num'], 9, .055); letters(K['rows'], 15, .035, .5); letters(K['bank'], 22, .04, .45)
letters(K['frankWord'], 5, .07, 1); letters(K['forbes'], 6, .045); letters(K['forbes'] + .32, 1); letters(K['forbes'] + .46, 5, .04); letters(K['forbes'] + .7, 2, .06)
letters(K['mortW'] - .3, 9, .03, .6); letters(K['inv'], 11, .025, .5); letters(K['ret'], 10, .03, .6); letters(K['early'] + .7, 5, .05, .5); letters(K['forty'], 8, .05, .6)
for t in [K['sept'], K['money'], K['name'], K['crowd'] + .35, K['acq'], K['card'] + .1, K['three'], K['disc']]: add(fx, shh(.22), t, .5, .1)
for t in [K['real'], K['crowd'], K['four']]: add(fx, tear(.5), t, .55, 0)
for r in range(11): add(fx, slap(.4), K['rows'] + .05 + r * .045 + .18, .3, .2)           # rows slide in and stop
for i in range(13): add(fx, X.pop(.5), K['three'] - .35 + abs(i - 10) * .03, .12, .2)      # thirteen customers lifted out
for i in range(11): add(fx, X.pop(.4), K['cust'] + i * .025, .1, -.2)
for i in range(16): add(fx, X.click(1.6, .3), K['cred'] + .1 + i * .02, .12, -.4 + .05 * i)  # blinds flip
add(fx, X.thump(.6, f=90), K['early'] + .55, .35, 0)                                       # the handshake
add(fx, X.click(1.0, .6), K['stop'] + .02, .25, 0)
room = X.lp(X.brown(DUR + 1.5), 400); room = room / (np.abs(room).max() + 1e-9) * .004
fx[:len(room), 0] += room[:N]; fx[:len(room), 1] += room[:N]

# ───────── narration (approved, unchanged) ─────────
x, sr = sf.read(os.path.join(HERE, 'narration_src.wav'), dtype='float32')
if sr != SR: x = soxr.resample(x, sr, SR)
voc = np.zeros((N, 2), np.float32); voc[:len(x)] = x[:N] if x.ndim > 1 else np.stack([x, x], 1)[:N]

def rms(a):
    m = np.abs(a).sum(1) > 1e-4
    return float(np.sqrt(np.mean(a[m] ** 2))) if m.any() else 1e-9
voc *= .25 / rms(voc)
music *= (.25 / rms(music)) * 10 ** (-8 / 20)
env = np.abs(voc).max(1); k = int(.2 * SR); env = np.convolve(env, np.ones(k) / k, 'same')
duck = 1 - (1 - 10 ** (-7 / 20)) * np.clip(env / (np.percentile(env[env > 1e-3], 60) + 1e-9), 0, 1)
music *= duck[:, None]
fx *= (.25 / max(rms(fx), 1e-9)) * 10 ** (-12 / 20); fx = X.limit(fx, .6)
L = int(DUR * SR); os.makedirs(os.path.join(HERE, 'out'), exist_ok=True); os.makedirs(os.path.join(HERE, 'stems'), exist_ok=True)
for nm, a in [('narration', voc), ('music', music), ('sfx', fx)]: sf.write(os.path.join(HERE, 'stems', f'{nm}.wav'), a[:L], SR)
mix = X.limit((voc + music + fx) * 1.4, .9)
sf.write(os.path.join(HERE, 'out', 'mix.wav'), mix[:L], SR)
print('mix', round(DUR, 2), 's · voice', round(rms(voc), 3), 'music', round(rms(music), 3), 'sfx', round(rms(fx), 3))
