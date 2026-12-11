"""Sound for the 30 s test: room tones per space, sync effects from the same numbers that drive the animation
(heel strikes from the walk cycle, bolt/panel timings from the explode choreography, the section sweep), and a sparse drone score.
Synthesised with numpy (no samples, nothing to license). python tools/sound.py <out.wav>"""
import sys, json, math, os, numpy as np, wave
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPEC = json.load(open(os.path.join(ROOT, 'spec.json')))
SR = 48000; order = ['s1', 's2', 's3', 's4', 's5', 's6']
starts = {}; t = 0
for s in order: starts[s] = t; t += SPEC['shots'][s]['dur']
DUR = t; N = int(DUR * SR)
rng = np.random.default_rng(3)
L = np.zeros(N); R = np.zeros(N)

def lp(x, fc):   # one-pole low-pass, run twice
    a = math.exp(-2 * math.pi * fc / SR); y = np.empty_like(x); z = 0.0
    for _ in range(2):
        for i in range(len(x)): z = (1 - a) * x[i] + a * z; y[i] = z
        x = y.copy()
    return y
def lp_fast(x, fc):   # FFT brick-ish low-pass with a soft knee (long buffers)
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 / (1 + (f / fc) ** 4); return np.fft.irfft(X, len(x))
def hp_fast(x, fc):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= (f / fc) ** 4 / (1 + (f / fc) ** 4); return np.fft.irfft(X, len(x))
def bp_fast(x, lo, hi): return hp_fast(lp_fast(x, hi), lo)
def seg(s): a = int(starts[s] * SR); b = int((starts[s] + SPEC['shots'][s]['dur']) * SR); return a, b
def env_fade(n, fi=.04, fo=.04):
    e = np.ones(n); i = int(fi * SR); o = int(fo * SR)
    e[:i] = np.linspace(0, 1, i); e[-o:] = np.linspace(1, 0, o); return e
def add(sig, at, gain=1.0, pan=0.0):
    a = int(at * SR); b = min(a + len(sig), N); sig = sig[:b - a]
    L[a:b] += sig * gain * math.cos((pan + 1) * math.pi / 4) * 1.41; R[a:b] += sig * gain * math.sin((pan + 1) * math.pi / 4) * 1.41

# ── beds ──
noise = lambda n: rng.standard_normal(n)
a, b = seg('s1'); n = b - a   # exterior: gusting wind + far traffic rumble
wind = bp_fast(noise(n), 150, 1400) * (.55 + .45 * np.sin(np.linspace(0, 2.3 * math.pi, n) + .5) ** 2)
rumble = bp_fast(noise(n), 25, 90) * .4   # band-limited, no DC drift
L[a:b] += (wind * .05 + rumble * .5) * env_fade(n, .5, .02); R[a:b] += (np.roll(wind, 2400) * .05 + rumble * .5) * env_fade(n, .5, .02)
for s, g in (('s2', 1.0), ('s3', .5), ('s4', .8), ('s5', 1.0)):   # interior: HVAC air + faint 100 Hz mains hum from the drivers
    a, b = seg(s); n = b - a; tt = np.arange(n) / SR
    air = bp_fast(noise(n), 60, 900) * .035 + np.sin(2 * math.pi * 100 * tt) * .004 + np.sin(2 * math.pi * 200 * tt) * .0015
    if s == 's3': air = air * .5 + hp_fast(noise(n), 5000) * .004   # macro: closer, quieter, a little air
    L[a:b] += air * g * env_fade(n, .02, .02); R[a:b] += np.roll(air, 1200) * g * env_fade(n, .02, .02)
a, b = seg('s6'); n = b - a
wind = bp_fast(noise(n), 120, 1000) * .045; L[a:b] += wind * env_fade(n, .02, .6); R[a:b] += np.roll(wind, 3000) * env_fade(n, .02, .6)

# ── sync effects ──
def thump(f0=70, dur=.35, noise_amt=.3, bright=1200):
    tt = np.arange(int(dur * SR)) / SR; e = np.exp(-tt * 18)
    return (np.sin(2 * math.pi * f0 * tt * (1 + .3 * np.exp(-tt * 30))) + lp(noise(len(tt)), bright) * noise_amt * 6) * e
def step(heavy=1.0):   # rubber sole on sealed concrete: heel tick + body
    tt = np.arange(int(.18 * SR)) / SR
    tick = bp_fast(noise(len(tt)), 900, 5000) * np.exp(-tt * 90) * .5
    body = lp(noise(len(tt)), 400) * np.exp(-tt * 35) * 2.2
    return (tick + body) * heavy
def whoosh(dur=1.2, lo=200, hi=2500):
    n = int(dur * SR); x = bp_fast(noise(n), lo, hi); e = np.sin(np.linspace(0, math.pi, n)) ** 2.2; return x * e
def ratchet(dur=.7, rate=18):
    n = int(dur * SR); out = np.zeros(n); tt = np.arange(int(.012 * SR)) / SR
    click = bp_fast(noise(len(tt) + 400), 2500, 9000)[:len(tt)] * np.exp(-tt * 600)
    k = 0; t_ = 0
    while t_ < dur - .02:
        i = int(t_ * SR); out[i:i + len(click)] += click[:n - i] * (.6 + .4 * rng.random()); t_ += 1 / rate * (1 + .15 * rng.standard_normal())
    return out
# s5 footsteps: heel strikes from the same gait numbers as blender/human.py
v = SPEC['shots']['s5']['walker']['speed']; stride = .74; Tc = 2 * stride / v
d5 = SPEC['shots']['s5']['dur']
for off, pan in ((0, -.15), (.5, .15)):
    k = 0
    while True:
        ts = (k - off) * Tc
        if ts > d5: break
        if ts >= 0:
            prox = .5 + .5 * ts / d5   # he walks toward the camera: steps get closer and louder
            add(step(.8 + .4 * rng.random()), starts['s5'] + ts, .09 * prox, pan)
        k += 1
# s4 explode: bolts ratchet out, each panel group slides with a soft whoosh, a low thump as the lid comes free
for o in range(7):
    t0 = starts['s4'] + .5 + o * .45
    if o == 0: add(ratchet(1.0), t0, .05, .1)
    else: add(whoosh(1.3, 180 + 40 * o, 1800), t0, .035, (-.3 if o % 2 else .3))
    if o == 1: add(thump(60, .5, .4, 500), t0, .12)
# s6 the section sweep: a long rising air move, and a deep thump as the roof lifts
a6 = starts['s6']; C6 = SPEC['shots']['s6']['cut']; d6 = SPEC['shots']['s6']['dur']
sw = whoosh((C6['t'][1] - C6['t'][0]) * d6 + .6, 120, 3000); add(sw * np.linspace(.4, 1, len(sw)), a6 + C6['t'][0] * d6 - .2, .07)
add(thump(45, .9, .2, 300), a6 + C6['tz'][0] * d6, .1)
# s3: nothing but the faint scrape of a fluid head pan (very quiet)
add(lp(noise(int(4.5 * SR)), 300) * np.sin(np.linspace(0, math.pi, int(4.5 * SR))) * .01, starts['s3'] + .3, 1)

# ── score: a slow D-minor drone, a low piano-like note on each cut ──
tt = np.arange(N) / SR
def pad(f, amp, ph=0):
    return amp * np.sin(2 * math.pi * f * tt + ph + .3 * np.sin(2 * math.pi * .07 * tt)) * (.6 + .4 * np.sin(2 * math.pi * .05 * tt + ph))
drone = pad(73.42, .05) + pad(110.0, .03, 1) + pad(146.83, .02, 2) + pad(174.61, .012, 3) + pad(220.0, .008, 4)
drone = lp_fast(drone, 900) * np.clip(tt / 3, 0, 1) * np.clip((DUR - tt) / 2.5, 0, 1)
swell = 1 + .5 * np.exp(-((tt - (starts['s6'] + 2.0)) / 1.6) ** 2)   # opens up for the cutaway
L += drone * swell; R += np.roll(drone, 900) * swell
def note(f, dur=3.5):
    t_ = np.arange(int(dur * SR)) / SR; e = np.exp(-t_ * 1.4) * (1 - np.exp(-t_ * 200))
    return sum(np.sin(2 * math.pi * f * h * t_) / h ** 1.6 for h in (1, 2, 3, 4, 5)) * e
for s, f in zip(order, (146.83, 130.81, 174.61, 146.83, 116.54, 110.0)):
    add(note(f), starts[s], .05, 0)

# out: fade, normalise peak (mux.sh does the loudness)
fade = np.clip(tt / .4, 0, 1) * np.clip((DUR - tt) / 1.2, 0, 1)
st = np.stack([L * fade, R * fade], 1); st /= np.abs(st).max() / .8
with wave.open(sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'out', 'sound.wav'), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
print('sound', DUR, 's')
