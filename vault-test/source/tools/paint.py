"""Original oil painting for the storage-facility film, made from simulated brush strokes.
Writes albedo (sRGB) and height (16-bit) at 4096x3072 so a 100 mm macro can read impasto, bristle grooves and canvas weave.
python tools/paint.py <out_dir> [seed] [scene: coast|field|abstract]
"""
import sys, os, math, numpy as np
from PIL import Image

out = sys.argv[1] if len(sys.argv) > 1 else 'assets'
seed = int(sys.argv[2]) if len(sys.argv) > 2 else 7
scene = sys.argv[3] if len(sys.argv) > 3 else 'coast'
W, H = (int(sys.argv[4]), int(sys.argv[5])) if len(sys.argv) > 5 else (4096, 3072)
rng = np.random.default_rng(seed)
os.makedirs(out, exist_ok=True)

def smooth_noise(h, w, cell, rng):
    g = rng.random((h // cell + 3, w // cell + 3))
    ys = np.linspace(0, h / cell, h, endpoint=False); xs = np.linspace(0, w / cell, w, endpoint=False)
    y0 = ys.astype(int); x0 = xs.astype(int); fy = (ys - y0)[:, None]; fx = (xs - x0)[None, :]
    fy = fy * fy * (3 - 2 * fy); fx = fx * fx * (3 - 2 * fx)
    a = g[y0][:, x0]; b = g[y0][:, x0 + 1]; c = g[y0 + 1][:, x0]; d = g[y0 + 1][:, x0 + 1]
    return a * (1 - fx) * (1 - fy) + b * fx * (1 - fy) + c * (1 - fx) * fy + d * fx * fy

def fbm(h, w, cell, rng, oct=4):
    s = 0; a = 1; t = 0
    for i in range(oct): s += a * smooth_noise(h, w, max(cell >> i, 2), rng); t += a; a *= .5
    return s / t

# ── composition at low res (what the painter "sees") ──
h, w = H // 8, W // 8
Y, X = np.mgrid[0:h, 0:w] / np.array([h, w])[:, None, None]
n1 = fbm(h, w, 64, rng); n2 = fbm(h, w, 24, rng)
def lerp(a, b, t): return np.asarray(a)[None, None, :] * (1 - t[..., None]) + np.asarray(b)[None, None, :] * t[..., None]
if scene == 'coast':
    hor = .56 + .02 * (n1 - .5)
    sky_t = np.clip(Y / hor, 0, 1)
    sky = lerp([.30, .34, .40], [.86, .70, .46], sky_t ** 1.8)             # slate to ochre at the horizon
    cloud = np.clip((n2 - .45) * 2.2, 0, 1) * (1 - sky_t) * .55
    sky = sky * (1 - cloud[..., None]) + np.array([.62, .60, .58]) * cloud[..., None]
    sea_t = np.clip((Y - hor) / (1 - hor), 0, 1)
    sea = lerp([.40, .43, .42], [.12, .16, .18], sea_t ** .7)
    glint = np.exp(-((X - .64) / .07) ** 2) * np.exp(-((Y - hor - .03) / .05) ** 2) * .55
    sea = sea + glint[..., None] * np.array([.9, .75, .5])
    nx = fbm(1, w, 16, rng)[0][None, :]
    ytop = hor - .19 * np.clip(1 - X / .47, 0, 1) ** .55 + .018 * (nx - .5) + .012 * np.sin(X * 40)
    edge = .47 + .55 * np.clip(Y - hor, 0, 1) + .03 * (n1 - .5)
    land_m = (Y > ytop) & (X < edge)
    img = np.where((Y < hor)[..., None], sky, sea)
    depth = np.clip((Y - ytop) * 6, 0, 1)
    land = lerp([.36, .29, .20], [.11, .10, .085], depth ** .5) * (.85 + .3 * n2[..., None])
    img = np.where(land_m[..., None], land, img)
    flow = np.where(Y < hor, (n2 - .5) * 1.2, (n2 - .5) * .25)              # brush angle field
    flow = np.where(land_m, .9 + (n1 - .5) * 1.5, flow)
else:   # abstract colour field (variety for the racks)
    base = rng.random(3) * .5 + .2; base2 = rng.random(3) * .6 + .2
    img = lerp(base, base2, np.clip(n1 * 1.4 - .2 + Y * .3, 0, 1))
    img += (n2[..., None] - .5) * .25
    flow = (n1 - .5) * 3
img = np.clip(img, 0, 1)
if seed != 7:   # sister pictures: same hand, another day — shifted palette and light
    sh = np.random.default_rng(seed + 100); m = sh.uniform(.75, 1.2, 3); img = np.clip(img * m / m.mean() * sh.uniform(.85, 1.1), 0, 1)
KS = W / 4096

# ── strokes at full res ──
alb = np.zeros((H, W, 3), np.float32); hgt = np.zeros((H, W), np.float32)
ground = np.array([.78, .74, .66], np.float32)        # primed canvas peeks through thin passages
alb[:] = ground
def stroke(cx, cy, ang, L, Wd, col, load, layer):
    ca, sa = math.cos(ang), math.sin(ang)
    r = int(math.hypot(L, Wd) / 2 + 3)
    x0, x1 = max(int(cx - r), 0), min(int(cx + r), W); y0, y1 = max(int(cy - r), 0), min(int(cy + r), H)
    if x1 <= x0 or y1 <= y0: return
    yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    u = (xx - cx) * ca + (yy - cy) * sa; v = -(xx - cx) * sa + (yy - cy) * ca
    un = u / (L / 2); vn = v / (Wd / 2)
    bend = (rng.random() - .5) * .5
    vn = vn + bend * un * un
    m = np.clip(1 - (np.abs(un) ** 2.6 + np.abs(vn) ** 3.2), 0, 1) ** .35
    taper = np.clip(1.15 - (un + 1) * .45 * (1 - load), 0, 1)          # paint runs out along the stroke
    bristle = .55 + .45 * np.sin(v * (2.2 + rng.random()) + rng.random() * 6) * (.6 + .4 * np.sin(v * .37))
    a = (m * taper * np.clip(.35 + .65 * bristle, 0, 1)).astype(np.float32)
    c = np.asarray(col, np.float32)
    alb[y0:y1, x0:x1] = alb[y0:y1, x0:x1] * (1 - a[..., None]) + c * a[..., None]
    ridge = np.exp(-((np.abs(vn) - .92) / .12) ** 2) * .8 + np.exp(-((un - .95) / .1) ** 2) * 1.2   # paint pushed to edges and end
    lum = float(np.dot(c, [.3, .55, .15]))
    hh = (a * (.5 + .5 * bristle) + ridge * m) * load * layer * (.25 + 1.5 * lum ** 1.5)
    hgt[y0:y1, x0:x1] = np.maximum(hgt[y0:y1, x0:x1] * (1 - a * .6), hh)
for layer, (n, Lr, Wr, jit) in enumerate([(int(n_ * KS * KS), (Lr_[0] * KS, Lr_[1] * KS), (Wr_[0] * KS, Wr_[1] * KS), j_) for (n_, Lr_, Wr_, j_) in [(9000, (90, 260), (40, 80), .05), (26000, (40, 140), (14, 36), .07), (24000, (14, 60), (6, 16), .09)]]):
    for i in range(n):
        cx, cy = rng.random() * W, rng.random() * H
        gx, gy = min(int(cx / 8), w - 1), min(int(cy / 8), h - 1)
        col = img[gy, gx] * (1 + (rng.random(3) - .5) * jit * 2) + (rng.random() - .5) * jit
        ang = flow[gy, gx] + (rng.random() - .5) * .5
        stroke(cx, cy, ang, rng.uniform(*Lr), rng.uniform(*Wr), np.clip(col, 0, 1), rng.uniform(.4, 1), .6 + layer * .5)
    print('layer', layer, flush=True)
# varnish yellowing and gentle value compression of an old picture
alb = np.clip(alb * np.array([1.0, .97, .9]) * .92 + .02, 0, 1)
Image.fromarray((alb ** (1 / 1.0) * 255).astype(np.uint8)).save(os.path.join(out, f'painting_{scene}_{seed}_albedo.jpg'), quality=94)
hgt = hgt / max(hgt.max(), 1e-6)
Image.fromarray((hgt * 65535).astype(np.uint16)).save(os.path.join(out, f'painting_{scene}_{seed}_height.png'))
Image.fromarray((alb * 255).astype(np.uint8)).resize((W // 4, H // 4)).save(os.path.join(out, f'painting_{scene}_{seed}_preview.jpg'))
print('done')
