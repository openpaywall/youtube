// Bark Rothko — Modern Art's Second Movement. Pop Art (Lemo-Opuscar No. 34), re-inked in the brand palette, 1080×1920.
import { createPop, rectPts, ellipsePts, T } from './engine/pop.js';
import { seg, ss, eo, ei, eio, clamp, lerp, hash, spring } from '/core/lib.js';

const W = 1080, H = 1920;
const cv = document.getElementById('c'); cv.width = W; cv.height = H;
const pop = createPop(cv, { W, H });
const Q = new URLSearchParams(location.search);

// plates: y = ORANGE, r = RED, b = BURGUNDY
const K = { O: { y: 1 }, R: { r: 1 }, B: { b: 1 }, P: {}, Ot: { y: .3 }, Rt: { r: .28 }, Bt: { b: .25 }, Bs: { b: .5 }, Os: { y: .6 }, dark: { r: .6, b: 1 } };

const [LINES, DURS, WORDS, START] = await Promise.all(['lines.json', 'voice/dur.json', 'voice/words.json', 'starts.json'].map(f => fetch(f).then(r => r.json())));
await document.fonts.load('100px Anton'); await document.fonts.load('40px Archivo');
const wt = (id, i) => START[id] + Math.max(0, WORDS[id][i][1]);     // word i of line id (absolute time)
const DUR = 77.4; window.DUR = Q.has('to') ? +Q.get('to') - +(Q.get('from') || 0) : DUR;
const STEP = t => Math.floor(t * 12) / 12;                            // prints land on twos
const h2 = (a, b, c = 0) => hash(a * 17.13 + b * 91.7 + c * 7.31);

// ---------------- events (sound) ----------------
const EV = []; const ev = (t, type, o = {}) => EV.push({ t: +t.toFixed(3), type, ...o });

// ---------------- print helpers ----------------
const screen = fn => { pop.save(); [pop.P, pop.L, pop.S].forEach(c => c.setTransform(1, 0, 0, 1, 0, 0)); fn(); pop.restore(); };
function present(fx = {}) { return pop.present({ cell: 6.2, off: [[0, 0], [1.6, -1.1], [-1.3, 1.2]], offMax: 6, age: .08, rough: .1, ...fx }); }
// headline printed in: colour plate lands from an offset, key snaps on
function printType(str, x, y, o, p) {
  if (p <= 0) return;
  const e = eo(seg(p, 0, .6)), dx = (o.fromX ?? 70) * (1 - e), dy = (o.fromY ?? -36) * (1 - e);
  const base = { size: o.size, font: o.font || 'Anton', align: o.align || 'center', letter: o.letter, rot: o.rot || 0, lh: o.lh };
  if (o.drop !== 0) pop.text(str, x + (o.drop?.[0] ?? 12) - dx * .6, y + (o.drop?.[1] ?? 12) - dy * .6, { ...base, fill: o.dropInk || K.R });
  pop.text(str, x + dx, y + dy, { ...base, fill: o.ink || K.P });
  if (p > .4) pop.text(str, x, y, { ...base, outline: o.outline ?? Math.max(3, o.size * .05), spot: 'rgba(0,0,0,0)', read: o.read === false ? undefined : 'type:' + str.replace(/\n/g, ' ') });
}
// fit a headline into a width
const fitSize = (str, maxW, size, font = 'Anton') => Math.min(size, size * maxW / pop.measure(str, { size, font }));
// stamp: scale 1.25 → 1 with a small rotation settle
const stampK = (t, t0) => t < t0 ? 0 : 1 + .25 * (1 - eo(seg(t, t0, t0 + .16)));
// label slip (screen space): paper, black frame, plate-coloured offset block
function slip(x, y, text, p, o = {}) {
  if (p <= 0) return;
  screen(() => {
    const size = o.size ?? 64, font = o.font ?? 'Anton', padX = 30, padY = 16;
    const w = pop.measure(text, { size, font }) + padX * 2, h = size * 1.12 + padY * 2;
    const e = eo(seg(p, 0, .5)), ax = (o.align === 'center' ? x - w / 2 : x) + (1 - e) * -60;
    pop.save(); pop.translate(ax + w / 2, y + h / 2); pop.rotate(o.rot ?? -.025); pop.translate(-(ax + w / 2), -(y + h / 2));
    pop.fill(rectPts(ax + 12, y + 12, w, h), o.shadow || K.O);
    pop.fill(rectPts(ax, y, w, h), o.bg || K.P);
    pop.outline(rectPts(ax, y, w, h), 5);
    pop.text(text, ax + w / 2, y + h / 2 + 2, { size, font, read: o.pass ? undefined : 'slip:' + text, ...(o.ink ? { fill: o.ink } : {}) });
    if (o.pass) pop.readBox('slip:' + text, text, ax + w / 2, y + h / 2, { size, font });
    pop.restore();
  });
  if (o.pass) { const r = pop.reads[pop.reads.length - 1]; if (r) r.pass = true; }
}
// rubber stamp (page or screen): rotated frame with ink text, ink = red plate
function rubber(x, y, text, t, t0, o = {}) {
  if (t < t0) return; const k = stampK(t, t0), size = o.size ?? 120;
  pop.save(); pop.translate(x, y); pop.rotate(o.rot ?? -.18); pop.scale(k, k);
  const w = pop.measure(text, { size, font: 'Anton' }) + 70, h = size * 1.25;
  const ink = o.ink || K.R;
  pop.fill(rectPts(-w / 2, -h / 2, w, 14), ink); pop.fill(rectPts(-w / 2, h / 2 - 14, w, 14), ink);
  pop.fill(rectPts(-w / 2, -h / 2, 14, h), ink); pop.fill(rectPts(w / 2 - 14, -h / 2, 14, h), ink);
  pop.text(text, 0, 6, { size, font: 'Anton', fill: ink, read: o.pass ? undefined : 'stamp:' + text });
  pop.restore();
}

// ---------------- reusable prints ----------------
// the Rothko-style field (a representation, not a copy of any painting): ground + two soft-edged blocks
function field(x, y, w, h, o = {}) {
  const g = o.ground || K.O, top = o.top || K.R, bot = o.bot || K.B;
  pop.fill(rectPts(x - w / 2, y - h / 2, w, h), g);
  const blk = (bx, by, bw, bh, ink) => {
    for (let k = 3; k >= 0; k--) { const pad = k * Math.min(bw, bh) * .035; const d = {}; for (const c in ink) d[c] = ink[c] * (k === 0 ? 1 : .25 + .18 * (3 - k)); pop.over(rectPts(bx - pad, by - pad, bw + pad * 2, bh + pad * 2), d); }
  };
  blk(x - w * .4, y - h * .42, w * .8, h * .38, top);
  blk(x - w * .4, y + h * .06, w * .8, h * .34, bot);
  if (o.frame !== false) pop.outline(rectPts(x - w / 2, y - h / 2, w, h), o.lw ?? 6, { closed: true });
}
// Pollock-style splatter print (seeded)
function splatter(x, y, w, h, seed) {
  pop.fill(rectPts(x - w / 2, y - h / 2, w, h), K.P);
  for (let k = 0; k < 26; k++) {
    const pts = []; let px = x + (h2(k, seed) - .5) * w, py = y + (h2(k, seed, 1) - .5) * h, a = h2(k, seed, 2) * 6.28;
    for (let s = 0; s < 14; s++) { a += (h2(k, s, seed) - .5) * 1.6; px += Math.cos(a) * w * .06; py += Math.sin(a) * h * .05; pts.push([clamp(px, x - w / 2 + 8, x + w / 2 - 8), clamp(py, y - h / 2 + 8, y + h / 2 - 8)]); }
    const ink = [K.O, K.R, K.B][k % 3];
    if (k % 3 === 2) pop.line(pts, w * .012, { taper: .3 }); else pop.fill(pop.ribbon(pts, w * .018, { taper: .4 }), ink);
  }
  for (let k = 0; k < 18; k++) { const r = w * (.008 + h2(k, seed, 5) * .02); pop.fill(ellipsePts(x + (h2(k, seed, 3) - .5) * w * .9, y + (h2(k, seed, 4) - .5) * h * .9, r, r, 16), [K.O, K.R][k % 2]); }
  pop.outline(rectPts(x - w / 2, y - h / 2, w, h), 6, { closed: true });
}
// two reaching hands (a pop-art take on the ceiling's most famous gesture)
function hands(x, y, s, gap = 1) {
  pop.save(); pop.translate(x, y); pop.scale(s, s);
  const arm = (dir) => {
    const sx = dir * 520, g = 40 * gap;
    const pts = [[sx, 60 * -dir + 20], [dir * 300, 30], [dir * (110 + g), 8]];
    pop.fill(pop.ribbon(pts, 120, { taper: 0, tmin: 1 }), K.Ot);
    pop.line(pts.map(([a, b]) => [a, b - 60]), 6, { taper: .1 }); pop.line(pts.map(([a, b]) => [a, b + 60]), 6, { taper: .1 });
    // hand + pointing finger
    const hx = dir * (110 + g), fx = dir * (20 + g);
    const hand = [[hx + dir * 10, -44], [hx - dir * 40, -40], [fx, -14], [fx - dir * 6, 4], [hx - dir * 40, 12], [hx - dir * 30, 46], [hx + dir * 20, 50]];
    pop.shape(hand, K.Ot, 6, { closed: true });
    pop.line([[hx - dir * 34, 22], [hx - dir * 10, 30]], 4); pop.line([[hx - dir * 28, 34], [hx - dir * 4, 42]], 4);
  };
  arm(-1); arm(1);
  pop.restore();
}
// the urinal (generic fixture) on a plinth
function urinal(x, y, s) {
  pop.save(); pop.translate(x, y); pop.scale(s, s);
  const body = [[-150, -260], [150, -260], [170, -120], [150, 120], [90, 230], [-90, 230], [-150, 120], [-170, -120]];
  pop.shape(body, K.P, 9, { closed: true });
  pop.over([[40, -240], [150, -240], [160, -120], [140, 110], [80, 210], [40, 210]], { b: .22 });
  pop.shape(ellipsePts(0, 10, 100, 150, 40), { b: .12 }, 6);
  pop.shape(rectPts(-30, -300, 60, 44), K.Bs, 5);
  pop.shape(ellipsePts(0, 170, 26, 12, 20), K.B, 4);
  pop.restore();
}
function plinth(x, y, w, h) {
  pop.shape(rectPts(x - w / 2, y, w, h), K.Bs, 8);
  pop.over(rectPts(x + w * .2, y, w * .3, h), { b: .3 });
  pop.shape(rectPts(x - w / 2 - 20, y - 24, w + 40, 30), K.B, 7);
}
function dollar(x, y, size, ink = K.P, o = {}) { pop.text('$', x, y, { size, font: 'Anton', fill: ink }); pop.text('$', x, y, { size, font: 'Anton', outline: Math.max(3, size * .05), spot: 'rgba(0,0,0,0)' }); }
function moneyTile(x, y, w, h, i) { pop.fill(rectPts(x - w / 2, y - h / 2, w, h), i % 2 ? K.R : K.B); dollar(x, y + h * .04, h * .8, i % 3 ? K.O : K.P); pop.outline(rectPts(x - w / 2, y - h / 2, w, h), 5, { closed: true }); }
function gavel(x, y, ang, s) {
  pop.save(); pop.translate(x, y); pop.rotate(ang); pop.scale(s, s);
  pop.shape(rectPts(-20, -14, 360, 28), K.Bs, 6);
  pop.shape(rectPts(320, -70, 120, 140), K.B, 8);
  pop.shape(rectPts(310, -46, 140, 18), K.O, 4); pop.shape(rectPts(310, 28, 140, 18), K.O, 4);
  pop.restore();
}
function vaultDoor(x, y, r, open) {
  pop.save(); pop.translate(x, y); pop.scale(Math.max(.02, 1 - open), 1);
  pop.shape(ellipsePts(0, 0, r, r, 64), K.Bs, 10);
  pop.shape(ellipsePts(0, 0, r * .78, r * .78, 64), K.Ot, 8);
  for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; pop.shape(ellipsePts(Math.cos(a) * r * .9, Math.sin(a) * r * .9, r * .045, r * .045, 14), K.B, 4); }
  pop.shape(ellipsePts(0, 0, r * .22, r * .22, 40), K.R, 8);
  for (let k = 0; k < 3; k++) { const a = k / 3 * 6.283 + .3; pop.line([[0, 0], [Math.cos(a) * r * .55, Math.sin(a) * r * .55]], 18, { taper: 0 }); }
  pop.restore();
}
function maple(x, y, s) {
  const P = [[0, -100], [14, -62], [44, -76], [36, -30], [80, -48], [70, -18], [96, -4], [52, 22], [60, 46], [10, 36], [8, 96], [-8, 96], [-10, 36], [-60, 46], [-52, 22], [-96, -4], [-70, -18], [-80, -48], [-36, -30], [-44, -76], [-14, -62]];
  pop.shape(P.map(([a, b]) => [x + a * s, y + b * s]), K.R, 6, { closed: true });
}

// ---------------- the opening poster (also the tile of the wall) ----------------
function poster(x, y, s, t, live) {
  pop.save(); pop.translate(x, y); pop.scale(s, s);
  pop.fill(rectPts(-540, -960, 1080, 1920), K.O);
  pop.over(rectPts(-540, 300, 1080, 660), { r: .35 });
  const s1 = fitSize('MODERN', 900, 300), s3 = fitSize('NONSENSE', 940, 300);
  printType('MODERN', 0, -470, { size: s1, ink: K.P, dropInk: K.B, read: live ? undefined : false }, 1);
  printType('ART IS', 0, -170, { size: s1 * .92, ink: K.P, dropInk: K.B, read: live ? undefined : false }, 1);
  const kN = live ? stampK(t, wt('l01', 3)) : 1;
  if (kN > 0) { pop.save(); pop.translate(0, 150); pop.rotate(-.04); pop.scale(kN, kN); printType('NONSENSE', 0, 0, { size: s3, ink: K.R, dropInk: K.B, read: live ? undefined : false }, 1); pop.restore(); }
  pop.restore();
}

// ---------------- shots ----------------
const SH = [];
const shot = (t0, t1, fn) => SH.push({ t0, t1, fn });

// 1 · MODERN ART IS NONSENSE (frame 1 already reads MODERN ART)
shot(0, 1.93, t => {
  pop.begin({ x: 0, y: 0, zoom: 1 }, { desk: '#171717' });
  const k = t > wt('l01', 3) ? 1 + Math.sin((t - wt('l01', 3)) * 60) * .006 * Math.exp(-(t - wt('l01', 3)) * 8) : 1;
  pop.save(); pop.scale(k, k); poster(0, 0, 1, t, true); pop.restore();
  present({ off: [[0, 0], [3 * (1 - seg(t, 0, .4)) + 1.6, -1.1], [-1.3, 1.2]] });
});
ev(0.0, 'press'); ev(wt('l01', 1), 'stamp', { g: .6 }); ev(wt('l01', 3), 'stamp', { g: 1.1, low: 1 });

// 2 · …time somebody said it: the poster stamped into a wall, faster and faster; SAID IT
const S2 = 1.93, S2E = 4.13;
const wallOrder = []; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (i || j) wallOrder.push([i, j, Math.hypot(i, j * 1.7)]);
wallOrder.sort((a, b) => a[2] - b[2]);
const wallT = wallOrder.map((q, n) => S2 + .15 + Math.pow(n / wallOrder.length, .6) * 1.25);
shot(S2, S2E, t => {
  const ts = STEP(t), z = Math.exp(lerp(Math.log(1), Math.log(.2), eio(seg(t, S2, S2 + 1.6))));
  pop.begin({ x: 0, y: 0, zoom: z }, { desk: '#171717' });
  pop.fill(rectPts(-6000, -9000, 12000, 18000), K.B);
  wallOrder.forEach(([i, j], n) => { if (ts >= wallT[n]) { const k = stampK(ts, wallT[n]); pop.save(); pop.translate(i * 1180, j * 2040); pop.scale(k, k); poster(0, 0, 1, 0, false); pop.restore(); } });
  poster(0, 0, 1, 99, false);
  rubber(0, 200, 'SAID IT.', ts, wt('l02', 5), { size: 900, rot: -.2, ink: K.P });
  present({ cell: 6.2 / Math.max(.35, z) * .6 });
});
wallT.forEach((t, n) => { if (n % 3 === 0) ev(t, 'press', { g: .4 }); });
ev(wt('l02', 5), 'stamp', { g: 1.2, low: 1 });

// 3 · Sistine: tilt up a tall print of the chapel into the ceiling; pull back to its scale
const S3 = 4.13, S3E = 12.9;
function chapel(t) {
  // walls (page y 0 .. 2400 is the wall; ceiling from y < 0)
  pop.fill(rectPts(-5200, -9000, 10400, 14000), K.Ot);
  for (let k = -4; k <= 4; k++) {
    const x = k * 520;
    pop.shape(rectPts(x - 50, -200, 100, 2600), K.Bs, 6);
    pop.shape([[x + 110, 700], [x + 110, 260], ...ellipsePts(x + 260, 260, 150, 150, 20, Math.PI, 2 * Math.PI), [x + 410, 700]], { b: .7 }, 6, { closed: true });
    pop.over(rectPts(x + 110, 1100, 300, 900), K.Rt);
  }
  pop.shape(rectPts(-5200, 2300, 10400, 2600), K.B, 8);
  // ceiling: a grid of painted panels
  for (let r = 0; r < 7; r++) for (let c = -3; c <= 3; c++) {
    const x = c * 640, y = -560 - r * 520, w = 600, h = 480;
    pop.shape(rectPts(x - w / 2, y - h / 2, w, h), r % 2 ? K.Os : K.O, 8);
    pop.over(rectPts(x - w / 2 + 20, y - h / 2 + 20, w - 40, 80), { b: .45 });
    if (!(r === 3 && c === 0)) {
      // figures: reclining silhouettes as key-line shapes
      for (let f = 0; f < 2; f++) { const fx = x - 140 + f * 280, fy = y + 60; const sc = .8 + h2(r, c, f) * .3;
        pop.shape(ellipsePts(fx, fy - 70 * sc, 36 * sc, 40 * sc, 18), K.Ot, 4);
        pop.shape([[fx - 60 * sc, fy - 30 * sc], [fx + 60 * sc, fy - 30 * sc], [fx + 90 * sc, fy + 110 * sc], [fx - 90 * sc, fy + 110 * sc]], f ? K.R : K.B, 5, { closed: true }); }
    } else { pop.fill(rectPts(x - w / 2 + 8, y - h / 2 + 8, w - 16, h - 16), K.P); hands(x, y + 20, .52, 1); }
  }
  // gilded ribs between panels
  for (let c = -3; c <= 4; c++) pop.line([[c * 640 - 320, -300], [c * 640 - 320, -4400]], 16, { taper: 0 });
}
const S3_HANDS = [0, -560 - 3 * 520];
shot(S3, S3E, t => {
  const up = eio(seg(t, wt('l03', 5) - .2, wt('l03', 5) + 1.5)), back = eio(seg(t, wt('l04', 8) - .3, 11.4));
  const y = lerp(lerp(1500, S3_HANDS[1], up), S3_HANDS[1] - 200, back), z = lerp(lerp(.55, .9, up), .26, back);
  pop.begin({ x: lerp(0, 0, up), y, zoom: z }, { desk: '#171717' });
  chapel(t);
  present({ cell: 6.2 / Math.max(.4, z) * .55 });
  const L = (txt, i, w0) => slip(70, 330 + i * 120, txt, seg(t, w0, w0 + .5), { size: 60, pass: true });
  L('SKILL', 0, wt('l04', 9)); L('CRAFTSMANSHIP', 1, wt('l04', 10)); L('THOUSANDS OF HOURS', 2, wt('l04', 12));
  if (t < S3 + .2) { /* first frame of the chapel already shows the wall */ }
  pop.present && 0;
});
ev(S3, 'whoosh'); ev(wt('l03', 5) - .2, 'whoosh', { d: 1.5 }); ev(wt('l04', 9), 'slip'); ev(wt('l04', 10), 'slip'); ev(wt('l04', 12), 'slip'); ev(wt('l04', 8) - .3, 'whoosh', { d: 1.2 });

// 4 · now look at a Rothko. Or a Pollock. (the hands panel flips)
const S4 = 12.9, S4E = 14.45, F1 = wt('l05', 4), F2 = wt('l05', 7);
shot(S4, S4E, t => {
  const z = lerp(.26, .95, eio(seg(t, S4, S4 + .45)));
  pop.begin({ x: 0, y: S3_HANDS[1] + 20, zoom: z }, { desk: '#171717' });
  chapel(t);
  const cx = 0, cy = S3_HANDS[1] + 20, w = 600, h = 480;
  // card flip(s): scale X through zero
  const flip = (t0) => Math.abs(Math.cos(Math.PI * clamp((t - t0 + .14) / .28, 0, 1)));
  let sx = 1, face = 0; if (t > F1 - .14) { sx = flip(F1); face = t > F1 ? 1 : 0; } if (t > F2 - .14) { sx = flip(F2); face = t > F2 ? 2 : 1; }
  pop.save(); pop.translate(cx, cy); pop.scale(Math.max(.03, sx), 1); pop.translate(-cx, -cy);
  pop.fill(rectPts(cx - w / 2 - 10, cy - h / 2 - 30, w + 20, h + 20), K.P);
  if (face === 0) hands(cx, cy, .52, 1);
  if (face === 1) field(cx, cy - 20, w, h * 1.0);
  if (face === 2) splatter(cx, cy - 20, w, h, 7);
  pop.restore();
  present({ cell: 6.2 / Math.max(.4, z) * .55 });
});
ev(S4, 'whoosh', { d: .45 }); ev(F1, 'flick'); ev(F2, 'flick'); ev(F2 + .05, 'splat');

// 5 · the pinnacle of human artistic achievement? (a urinal on a plinth)
const S5 = 14.45, S5E = 18.55;
shot(S5, S5E, t => {
  const ts = STEP(t), y = lerp(250, -120, eio(seg(t, S5, S5E))), z = lerp(.95, 1.08, seg(t, S5, S5E));
  pop.begin({ x: 0, y, zoom: z }, { desk: '#171717' });
  pop.fill(rectPts(-1200, -1600, 2400, 3600), K.B);
  // spotlight cone in orange dots
  pop.fill([[-120, -1500], [120, -1500], [520, 760], [-520, 760]], { y: .42, b: .35 });
  pop.fill(ellipsePts(0, 760, 520, 90, 48), { y: .5 });
  plinth(0, 300, 520, 900);
  const land = stampK(ts, S5 + .25);
  if (land > 0) { pop.save(); pop.translate(0, 280); pop.scale(land, land); urinal(0, -250, .95); pop.restore(); }
  if (ts > wt('l06', 9)) { const k = stampK(ts, wt('l06', 9)); pop.save(); pop.translate(0, -640); pop.scale(k, k); printType('?', 0, 0, { size: 560, ink: K.O, dropInk: K.R }, 1); pop.restore(); }
  present();
  slip(540, 1080, 'THE PINNACLE?', seg(t, wt('l06', 8), wt('l06', 8) + .5), { size: 72, align: 'center' });
});
ev(S5 + .25, 'stamp', { g: .9, low: 1 }); ev(wt('l06', 8), 'slip'); ev(wt('l06', 9), 'stamp', { g: .8 });

// 6 · the art market is worth billions ($ wall)
const S6 = 18.55, S6E = 21.0;
const dOrder = []; for (let j = -4; j <= 4; j++) for (let i = -2; i <= 2; i++) dOrder.push([i, j, Math.hypot(i * 1.4, j)]); dOrder.sort((a, b) => a[2] - b[2]);
const dT = dOrder.map((q, n) => S6 + .05 + Math.pow(n / dOrder.length, .55) * 1.4);
shot(S6, S6E, t => {
  const ts = STEP(t), z = lerp(1.0, .78, eio(seg(t, S6, S6E)));
  pop.begin({ x: 0, y: 0, zoom: z }, { desk: '#171717' });
  pop.fill(rectPts(-1400, -2400, 2800, 4800), K.P);
  dOrder.forEach(([i, j], n) => { if (ts >= dT[n]) { const k = stampK(ts, dT[n]); pop.save(); pop.translate(i * 300, j * 300); pop.scale(k, k); moneyTile(0, 0, 280, 280, i + j * 5 + 20); pop.restore(); } });
  if (ts > wt('l07', 5)) { const k = stampK(ts, wt('l07', 5)); pop.save(); pop.scale(k, k); pop.fill(rectPts(-560, -150, 1120, 300), K.P); pop.outline(rectPts(-560, -150, 1120, 300), 8, { closed: true }); printType('BILLIONS', 0, 0, { size: fitSize('BILLIONS', 960, 260), ink: K.O, dropInk: K.R }, 1); pop.restore(); }
  present();
});
dT.forEach((t, n) => { if (n % 4 === 0) ev(t, 'press', { g: .35 }); }); ev(wt('l07', 5), 'stamp', { g: 1.1, low: 1 });

// 7 · tens… sometimes hundreds of millions (auction)
const S7 = 21.0, S7E = 24.5, G1 = wt('l08', 2), G2 = wt('l08', 4);
shot(S7, S7E, t => {
  const ts = STEP(t), through = eio(seg(t, 23.9, 24.5));
  pop.begin({ x: lerp(0, 330, through), y: lerp(-80, -380, through), zoom: Math.exp(lerp(0, Math.log(9), ei(seg(t, 23.9, 24.5)))) }, { desk: '#171717' });
  pop.fill(rectPts(-1400, -2400, 2800, 4800), K.R);
  pop.over(rectPts(-1400, 300, 2800, 2000), { b: .55 });
  // sound block + gavel
  pop.shape(ellipsePts(0, 560, 260, 60, 40), K.B, 7); pop.shape(rectPts(-260, 500, 520, 60), K.Bs, 7);
  const swing = (tt) => tt < 0 ? 1 : (tt < .12 ? 1 - eo(tt / .12) : (tt < .3 ? 0 : ss(clamp((tt - .3) / .5)) * .6));
  const a = Math.min(swing(ts - G1 + .12), ts > G2 - .5 ? swing(ts - G2 + .12) : 1);
  gavel(-470, 470, -.15 - a * .9, 1.15);
  // price
  const big = ts >= G2;
  pop.fill(rectPts(-500, -560, 1000, 360), K.P); pop.outline(rectPts(-500, -560, 1000, 360), 8, { closed: true });
  if (ts >= G1) { const str = big ? '$100,000,000' : '$10,000,000'; printType(str, 0, -380, { size: fitSize(str, 900, 220), ink: K.O, dropInk: K.R }, seg(ts, big ? G2 : G1, (big ? G2 : G1) + .3)); }
  slip(540, 1080, big ? 'HUNDREDS OF MILLIONS' : 'TENS OF MILLIONS', seg(t, G1, G1 + .4), { size: 62, align: 'center', pass: true });
  present();
});
ev(G1, 'gavel'); ev(G2, 'gavel', { g: 1.2 }); ev(23.9, 'whoosh', { d: .6 });

// 8 · tax-free freeports: vault, crates of prints, financial instrument, slam
const S8 = 24.5, S8E = 32.35, VO = wt('l09', 2), TAX = wt('l09', 5), INSTR = wt('l09', 12), ENJ = wt('l09', 20);
shot(S8, S8E, t => {
  const ts = STEP(t), open = eio(seg(ts, VO, VO + .5)) * (1 - eio(seg(ts, ENJ - .05, ENJ + .3)));
  const ty = lerp(-200, 900, eio(seg(t, VO + .5, INSTR + .3))) * (1 - eio(seg(t, ENJ - .5, ENJ)));
  pop.begin({ x: 0, y: ty, zoom: lerp(.9, .78, seg(t, S8, S8E)) }, { desk: '#171717' });
  pop.fill(rectPts(-1600, -2400, 3200, 5200), K.B);
  // shelves of crated prints (behind the door)
  for (let r = 0; r < 5; r++) for (let c = -2; c <= 2; c++) {
    const x = c * 330, y = -520 + r * 480, n = r * 5 + c + 2, tn = VO + .3 + n * .07;
    pop.shape(rectPts(x - 160, y + 170, 320, 26), K.Bs, 5);
    if (ts < tn) continue;
    const k = stampK(ts, tn), fin = ts > INSTR + n * .03;
    pop.save(); pop.translate(x, y); pop.scale(k, k);
    if (!fin) field(0, 0, 250, 300, { lw: 5, ground: n % 2 ? K.O : K.R, top: n % 2 ? K.R : K.O });
    else { pop.shape(rectPts(-125, -150, 250, 300), K.P, 5); pop.line([[-90, 90], [-30, 20], [10, 50], [90, -80]], 14, { taper: 0 }); pop.fill([[90, -80], [40, -70], [80, -30]], K.R); dollar(-60, -80, 90, K.O); }
    pop.restore();
  }
  if (open < .999) vaultDoor(0, ts < ENJ - .05 ? -200 + 0 : ty, 520, open);
  present({ cell: 6.6 });
  if (ts > TAX) screen(() => rubber(540, 1000, 'TAX-FREE', ts, TAX, { size: 150, rot: -.14, ink: K.P }));
  slip(70, 330, 'FREEPORT', seg(t, wt('l09', 7), wt('l09', 7) + .5), { size: 70 });
  slip(70, 450, 'FINANCIAL INSTRUMENT', seg(t, INSTR, INSTR + .5), { size: 60, shadow: K.R });
});
ev(VO, 'vault'); ev(TAX, 'stamp', { g: 1.1 }); ev(wt('l09', 7), 'slip'); ev(INSTR, 'slip');
for (let n = 0; n < 25; n += 3) ev(VO + .3 + n * .07, 'press', { g: .3 }); ev(INSTR, 'flick'); ev(ENJ, 'slam');

// 9 · emerging artists vs the club
const S9 = 32.35, S9E = 39.65, NOT = wt('l10', 5), SHOW = wt('l10', 13), INST = wt('l10', 16);
shot(S9, S9E, t => {
  const ts = STEP(t), down = eio(seg(t, wt('l10', 6) - .2, wt('l10', 6) + .9));
  pop.begin({ x: 0, y: lerp(-950, 950, down), zoom: .92 }, { desk: '#171717' });
  // top half: a vast empty wall and one small canvas; a spotlight sweeps past it
  pop.fill(rectPts(-1400, -2400, 2800, 2300), K.Ot);
  field(-200, -980, 170, 220, { lw: 4, ground: K.R, top: K.O, bot: K.B });
  slip(0, 0, '', 0);
  const sp = lerp(-900, 900, seg(ts, S9 + .3, NOT + .3));
  pop.over(ellipsePts(sp, -980, 230, 230, 40), { y: .65 });
  pop.text('EMERGING ARTIST', -200, -800, { size: 46, font: 'Archivo', fill: K.B, read: 'type:EMERGING ARTIST' });
  // bottom half: the club, showered with money; institution columns
  pop.fill(rectPts(-1400, -100, 2800, 2600), K.R);
  pop.shape([[-600, 260], [0, 40], [600, 260]], K.P, 8, { closed: true });
  pop.text('MUSEUM', 0, 190, { size: 70, font: 'Anton', fill: K.B, read: ts > INST ? 'type:MUSEUM' : undefined });
  for (let k = -2; k <= 2; k++) pop.shape(rectPts(k * 230 - 34, 300, 68, 520), K.P, 6);
  ['BIG NAME', 'BIG NAME', 'BIG NAME'].forEach((s, k) => { const x = (k - 1) * 330, y = 980; pop.shape(rectPts(x - 150, y - 60, 300, 120), K.O, 6); pop.text(s, x, y + 4, { size: 54, font: 'Anton', fill: K.P }); });
  if (ts > SHOW - .3) for (let k = 0; k < 40; k++) { const tk = SHOW - .3 + h2(k, 3) * 1.6; if (ts < tk) continue; const yy = 300 + (ts - tk) * 900 + h2(k, 4) * 200; if (yy > 1250) continue; pop.save(); pop.translate(-520 + h2(k, 5) * 1040, yy); pop.rotate((h2(k, 6) - .5) * .6); pop.fill(rectPts(-70, -36, 140, 72), K.Os); pop.outline(rectPts(-70, -36, 140, 72), 4, { closed: true }); dollar(0, 0, 60, K.P); pop.restore(); }
  present();
  slip(70, 330, 'EMERGING: IGNORED', seg(t, NOT, NOT + .5) * (1 - seg(t, wt('l10', 6), wt('l10', 6) + .3)), { size: 60, pass: true });
  slip(70, 330, 'ESTABLISHED: SHOWERED', seg(t, SHOW, SHOW + .5), { size: 60, shadow: K.R, pass: true });
});
ev(S9 + .3, 'whoosh', { d: 1.2 }); ev(wt('l10', 6) - .2, 'whoosh', { d: 1 }); ev(SHOW - .3, 'paper', { d: 1.6 }); ev(SHOW, 'slip'); ev(INST, 'stamp', { g: .5 });

// 10 · beauty, skill, achievement → an exclusive financial playground (colour wave)
const S10 = 39.65, S10E = 46.75, WAVE = wt('l11', 13);
const tiles = []; for (let j = -5; j <= 5; j++) for (let i = -3; i <= 3; i++) tiles.push([i, j]);
shot(S10, S10E, t => {
  const ts = STEP(t), z = lerp(.62, .34, eio(seg(t, S10, S10E)));
  pop.begin({ x: 0, y: 0, zoom: z }, { desk: '#171717' });
  pop.fill(rectPts(-3000, -5000, 6000, 10000), K.B);
  tiles.forEach(([i, j]) => {
    const x = i * 640, y = j * 520, tf = WAVE + Math.hypot(i, j * 1.2) * .11 + h2(i, j) * .05;
    const flip = Math.abs(Math.cos(Math.PI * clamp((ts - tf + .12) / .24, 0, 1)));
    pop.save(); pop.translate(x, y); pop.scale(ts > tf - .12 && ts < tf + .12 ? Math.max(.03, flip) : 1, 1);
    if (ts < tf) { pop.shape(rectPts(-300, -240, 600, 480), K.P, 7); hands(0, 0, .5, 1); }
    else moneyTile(0, 0, 600, 480, i + j * 7 + 40);
    pop.restore();
  });
  present({ cell: 6.2 / Math.max(.4, z) * .5 });
  slip(70, 330, 'BEAUTY', seg(t, wt('l11', 7), wt('l11', 7) + .4), { size: 64, pass: true });
  slip(70, 450, 'SKILL', seg(t, wt('l11', 8), wt('l11', 8) + .4), { size: 64, pass: true });
  slip(70, 570, 'ACHIEVEMENT', seg(t, wt('l11', 11), wt('l11', 11) + .4), { size: 64, pass: true });
  if (t > wt('l11', 17)) screen(() => { const k = stampK(t, wt('l11', 17)); pop.save(); pop.translate(540, 1050); pop.scale(k, k); pop.fill(rectPts(-480, -170, 960, 340), K.P); pop.outline(rectPts(-480, -170, 960, 340), 8, { closed: true }); printType('FINANCIAL\nPLAYGROUND', 0, 0, { size: 128, ink: K.O, dropInk: K.R, lh: 1.02 }, 1); pop.restore(); });
});
[7, 8, 11].forEach(i => ev(wt('l11', i), 'stamp', { g: .6 })); for (let k = 0; k < 14; k++) ev(WAVE + k * .09, 'flick', { g: .5, note: k }); ev(wt('l11', 17), 'stamp', { g: 1.1, low: 1 });

// 11 · a little fun: one tile stays orange; push in until it fills the frame (near-silence)
const S11 = 46.75, S11E = 49.1;
shot(S11, S11E, t => {
  const z = Math.exp(lerp(Math.log(.34), Math.log(2.1), eio(seg(t, S11 + .3, S11E))));
  pop.begin({ x: 0, y: 0, zoom: z }, { desk: '#171717' });
  pop.fill(rectPts(-3000, -5000, 6000, 10000), K.B);
  tiles.forEach(([i, j]) => { const x = i * 640, y = j * 520; if (i === 0 && j === 0) return; moneyTile(x, y, 600, 480, i + j * 7 + 40); });
  const f = Math.abs(Math.cos(Math.PI * clamp((t - S11 - .15 + .12) / .24, 0, 1)));
  pop.save(); pop.scale(t > S11 + .03 && t < S11 + .27 ? Math.max(.03, f) : 1, 1);
  if (t < S11 + .15) moneyTile(0, 0, 600, 480, 40); else field(0, 0, 600, lerp(480, 930, eio(seg(t, S11 + .6, S11E))), { lw: 6 });
  pop.restore();
  present({ cell: 6.2 / Math.max(.4, z) * .5 });
});
ev(S11 + .15, 'flick', { g: .8 }); ev(S11 + .3, 'whoosh', { d: 2 });

// 12 · Mark Rothko died in 1970 · public domain in Canada (over the field, filling the frame)
const S12 = 49.1, S12E = 53.9, Y70 = wt('l13', 4), PD = wt('l14', 5), CA = wt('l14', 7);
shot(S12, S12E, t => {
  const ts = STEP(t);
  pop.begin({ x: 0, y: 0, zoom: 2.1 }, { desk: '#171717' });
  field(0, 0, 600, 930, { lw: 6 });
  present({ cell: 3.0 });
  slip(70, 330, 'MARK ROTHKO 1903–1970', seg(t, wt('l13', 0), wt('l13', 0) + .5), { size: 62 });
  screen(() => {
    if (ts > Y70) { const k = stampK(ts, Y70); pop.save(); pop.translate(540, 820); pop.scale(k, k); printType('1970', 0, 0, { size: 330, ink: K.P, dropInk: K.B }, 1); pop.restore(); }
    rubber(540, 1050, 'PUBLIC DOMAIN', ts, PD, { size: 120, rot: -.12, ink: K.P });
    if (ts > CA) { const k = stampK(ts, CA); pop.save(); pop.translate(540, 1225); pop.scale(k, k); maple(-250, 0, .7); pop.text('IN CANADA', 70, 6, { size: 90, font: 'Anton', fill: K.P, read: 'type:IN CANADA' }); pop.restore(); }
  });
});
ev(wt('l13', 0), 'slip'); ev(Y70, 'stamp', { g: 1, low: 1 }); ev(PD, 'stamp', { g: 1.1 }); ev(CA, 'stamp', { g: .7 });

// 13-17 · the product: built to the brief's spec (one-quart tin, opener, 10 rolls, 150 bags, matching artwork)
const STEEL = { b: .28 }, STEEL_D = { b: .5 };
// the Bark Rothko artwork (the film's Rothko-style field) as a band on tin and bags
function art(x, y, w, h) { field(x, y, w, h, { frame: false }); }
function roll(x, y, s, o = {}) {
  pop.save(); pop.translate(x, y); pop.scale(s, s); pop.rotate(o.rot || 0);
  const w = 150, h = 170;
  pop.fill(rectPts(-w / 2, -h / 2, w, h), K.O); art(0, 0, w, h);
  pop.over(rectPts(w * .18, -h / 2, w * .2, h), { b: .2 });
  pop.outline(rectPts(-w / 2, -h / 2, w, h), 6, { closed: true });
  pop.shape(ellipsePts(0, -h / 2, w / 2, 20, 30), K.Os, 5); pop.shape(ellipsePts(0, -h / 2, 22, 9, 20), K.P, 4);
  pop.restore();
}
// one-quart paint tin (front, slight top view): body, rolled rims, label band with artwork + wordmark, lid
function tin(x, y, s, o = {}) {
  const w = 420, h = 480, ry = 46, lid = o.lid ?? 0, open = o.open ?? 0, mask = o.plates ?? 4;
  pop.save(); pop.translate(x, y); pop.scale(s, s);
  // body (steel)
  pop.fill([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], ...ellipsePts(0, h / 2, w / 2, ry, 30, 0, Math.PI).slice(1), [-w / 2, -h / 2]], STEEL);
  pop.over(rectPts(w * .2, -h / 2, w * .14, h), STEEL_D);
  // label band: the artwork, a paper strip with the wordmark
  if (mask >= 2) { pop.save(); pop.clip(rectPts(-w / 2, -h / 2 + 52, w, h - 104)); art(0, -10, w, h - 104); pop.restore(); }
  if (mask >= 3) {
    pop.fill(rectPts(-w / 2, 60, w, 110), K.P);
    pop.text('BARK ROTHKO', 0, 104, { size: 66, font: 'Anton', fill: K.R });
    pop.text("MODERN ART'S SECOND MOVEMENT", 0, 150, { size: 19, font: 'Archivo', fill: K.B });
  }
  if (mask >= 4) {
    pop.outline(rectPts(-w / 2, 60, w, 110), 4, { closed: true });
    pop.line([[-w / 2, -h / 2], [-w / 2, h / 2]], 7, { taper: 0 }); pop.line([[w / 2, -h / 2], [w / 2, h / 2]], 7, { taper: 0 });
    pop.line(ellipsePts(0, h / 2, w / 2, ry, 30, 0, Math.PI), 7, { taper: 0 });
    for (const yy of [-h / 2 + 22, h / 2 - 22]) pop.line(ellipsePts(0, yy, w / 2, ry, 30, 0, Math.PI), 3, { taper: 0 });
  }
  // open top: dark interior + roll ends
  if (open > 0) {
    pop.shape(ellipsePts(0, -h / 2, w / 2, ry, 40), STEEL_D, 7);
    pop.fill(ellipsePts(0, -h / 2 + 4, w / 2 - 22, ry - 10, 40), K.dark);
    if (o.rolls) for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283 + .4; pop.shape(ellipsePts(Math.cos(a) * 110, -h / 2 + 2 + Math.sin(a) * 18, 46, 14, 20), K.O, 4); pop.shape(ellipsePts(Math.cos(a) * 110, -h / 2 + 2 + Math.sin(a) * 18, 14, 5, 12), K.P, 2); }
  }
  // lid (lifts and tilts away)
  if (open < 1) {
    pop.save(); pop.translate(0, -h / 2 - lid * 220); pop.rotate(-lid * .5);
    pop.shape(ellipsePts(0, 0, w / 2 + 6, ry + 4, 40), STEEL, 7); pop.shape(ellipsePts(0, -4, w / 2 - 30, ry - 14, 40), STEEL_D, 4);
    pop.restore();
  }
  pop.restore();
}
// paint can opener: flat steel key with a hooked tip
function opener(x, y, s, rot) {
  pop.save(); pop.translate(x, y); pop.rotate(rot); pop.scale(s, s);
  pop.shape([[-190, -22], [120, -22], [170, -6], [176, 22], [150, 22], [140, 6], [-190, 6]], STEEL_D, 6, { closed: true });
  pop.shape(ellipsePts(-150, -8, 18, 10, 16), K.dark, 3);
  pop.restore();
}

// 13 · …on dog poop bags: the field rolls up into a bag roll
const S13 = 53.9, S13E = 56.5, BAGS = wt('l15', 8);
shot(S13, S13E, t => {
  const ts = STEP(t), k = eio(seg(t, S13, S13 + 1.1));
  pop.begin({ x: 0, y: 0, zoom: lerp(2.1, 1, k) }, { desk: '#171717' });
  pop.fill(rectPts(-2000, -3000, 4000, 6000), K.B);
  if (k < 1) field(0, lerp(0, -80, k), lerp(600, 300, k), lerp(930, 340, k), { lw: 6 });
  else { const bk = stampK(ts, S13 + 1.1); pop.save(); pop.translate(0, -80); pop.scale(bk * 2.2, bk * 2.2); roll(0, 0, 1); pop.restore(); }
  present({ cell: k < 1 ? 3 + 3.2 * k : 6.2 });
  if (ts > BAGS) screen(() => rubber(540, 1060, 'DOG POOP BAGS', ts, BAGS, { size: 130, rot: -.1, ink: K.P }));
});
ev(S13, 'whoosh', { d: 1.1 }); ev(S13 + 1.1, 'register'); ev(BAGS, 'stamp', { g: 1.1, low: 1 });

// 14 · not just any bags: the tin, printed plate by plate; the opener pries the lid
const S14 = 56.5, S14E = 61.75, TIN = wt('l16', 10), OPN = wt('l16', 19);
shot(S14, S14E, t => {
  const ts = STEP(t);
  pop.begin({ x: 0, y: lerp(0, -90, eio(seg(t, OPN - 1, OPN))), zoom: lerp(1.0, 1.1, eio(seg(t, OPN - 1.2, OPN))) }, { desk: '#171717' });
  pop.fill(rectPts(-2000, -3000, 4000, 6000), K.O);
  pop.over(rectPts(-2000, 300, 4000, 3000), { r: .45 });
  // rolls rain down past (not just any bags), then the tin is printed plate by plate
  if (ts < TIN) for (let k = 0; k < 9; k++) { const tk = S14 + k * .1; if (ts < tk) continue; roll((k % 3 - 1) * 300, -700 + (ts - tk) * 1400 + Math.floor(k / 3) * 120, .9, { rot: (h2(k, 2) - .5) * .6 }); }
  if (ts >= TIN - .3) {
    const pl = 1 + Math.floor(clamp((ts - (TIN - .3)) / .22, 0, 3.99));
    const lid = ss(seg(ts, OPN, OPN + .25));
    tin(0, -20, 1.45, { plates: pl, lid });
    if (ts > OPN - 1.0) { const pry = seg(ts, OPN - .4, OPN); opener(lerp(560, 250, eo(seg(ts, OPN - 1, OPN - .5))), -20 - 348 - 18, 1.45, -.15 - pry * .35); }
  }
  present();
  slip(70, 330, 'A PROPER PAINT TIN', seg(t, TIN, TIN + .5), { size: 64 });
  slip(70, 450, '+ PAINT CAN OPENER', seg(t, wt('l16', 14), wt('l16', 14) + .5), { size: 64, shadow: K.R });
});
for (let k = 0; k < 9; k++) ev(S14 + k * .1, 'rustle', { d: .2 }); [0, .22, .44, .66].forEach(d => ev(TIN - .3 + d, 'register')); ev(TIN, 'slip'); ev(wt('l16', 14), 'slip'); ev(OPN - .4, 'pry'); ev(OPN, 'pop');

// 15 · ten rolls, 150 bags; keep the tin, buy refills
const S15 = 61.75, S15E = 66.9, R10 = wt('l17', 0), B150 = wt('l17', 2), KEEP = wt('l17', 8), REF = wt('l17', 12);
shot(S15, S15E, t => {
  const ts = STEP(t);
  pop.begin({ x: 0, y: -60, zoom: .9 }, { desk: '#171717' });
  pop.fill(rectPts(-2000, -3000, 4000, 6000), K.R);
  pop.over(rectPts(-2000, 420, 4000, 3000), { b: .5 });
  const out = ts < KEEP ? 1 : 1 - eio(seg(ts, KEEP, KEEP + .4));
  tin(0, 120, 1.1, { open: 1, rolls: true });
  // ten rolls pop out in a fan above the tin
  for (let k = 0; k < 10; k++) { const tk = R10 - .25 + k * .08; if (ts < tk) continue; const a = -Math.PI / 2 + (k - 4.5) * .27, r = 470 * eo(seg(ts, tk, tk + .25)) * out;
    if (out > .02) roll(Math.cos(a) * r, -80 + Math.sin(a) * r, .78, { rot: a + Math.PI / 2 }); }
  // refill: a banded stack of rolls drops in beside the kept tin
  if (ts > REF - .15) { const d = clamp(spring(ts - REF + .15, 9, .4)); pop.save(); pop.translate(340, -520 + d * 640); for (let k = 0; k < 3; k++) roll(0, k * -150, .8); pop.fill(rectPts(-66, -210, 132, 30), K.P); pop.outline(rectPts(-66, -210, 132, 30), 4, { closed: true }); pop.restore(); }
  present();
  const st = (txt, i, tt, ink) => { if (ts > tt) screen(() => rubber(i ? 760 : 320, 330 + (i % 2) * 0 + Math.floor(i / 2) * 0, txt, ts, tt, { size: 110, rot: i ? .08 : -.08, ink })); };
  if (ts < KEEP) { st('10 ROLLS', 0, R10, K.P); st('150 BAGS', 1, B150, K.P); }
  else { slip(540, 330, 'KEEP THE TIN', seg(t, KEEP, KEEP + .4), { size: 72, align: 'center' }); slip(540, 450, 'BUY REFILLS', seg(t, REF, REF + .4), { size: 72, align: 'center', shadow: K.R }); }
});
for (let k = 0; k < 10; k++) ev(R10 - .25 + k * .08, 'flick', { g: .5, note: k }); ev(R10, 'stamp', { g: .8 }); ev(B150, 'stamp', { g: .8 }); ev(KEEP, 'slip'); ev(REF, 'stamp', { g: .7 }); ev(REF + .1, 'rustle', { d: .4 });

// 16 · the art world made Rothko expensive → we made him useful (card flip)
const S16 = 66.9, S16E = 71.55, EXP = wt('l18', 5), USE = wt('l19', 0);
shot(S16, S16E, t => {
  const ts = STEP(t), fl = Math.abs(Math.cos(Math.PI * clamp((t - USE + .14) / .28, 0, 1))), side = t < USE ? 0 : 1;
  pop.begin({ x: 0, y: -60, zoom: lerp(.95, 1.02, seg(t, S16, S16E)) }, { desk: '#171717' });
  pop.fill(rectPts(-2000, -3000, 4000, 6000), side ? K.O : K.B);
  pop.save(); pop.scale(t > USE - .14 && t < USE + .14 ? Math.max(.03, fl) : 1, 1);
  if (!side) {
    pop.shape(rectPts(-330, -600, 660, 860), K.Os, 10); field(0, -170, 540, 740, { lw: 6 });
    if (ts > EXP - .2) { const k = stampK(ts, EXP - .2); pop.save(); pop.translate(150, -40); pop.rotate(.12); pop.scale(k, k); pop.shape([[-200, -70], [170, -70], [230, 0], [170, 70], [-200, 70]], K.P, 7, { closed: true }); printType('$100,000,000', -10, 4, { size: 64, ink: K.R, drop: 0 }, 1); pop.restore(); }
  } else { tin(-40, -300, 1.1, {}); roll(270, -130, .9, { rot: .2 }); }
  pop.restore();
  present();
  screen(() => {
    if (!side && ts > wt('l18', 0)) printType('EXPENSIVE', 540, 1160, { size: 170, ink: K.R, dropInk: K.P }, seg(ts, EXP - .3, EXP + .2));
    if (side) printType('USEFUL', 540, 1190, { size: 200, ink: K.P, dropInk: K.R }, seg(ts, USE + .15, USE + .55));
  });
});
ev(EXP - .2, 'stamp', { g: 1, low: 1 }); ev(USE, 'flick', { g: 1 }); ev(USE + .15, 'stamp', { g: 1.2, low: 1 });

// 17 · end card: BARK ROTHKO / MODERN ART'S SECOND MOVEMENT; the key plate lands last
const S17 = 71.55, NAME = START.l20, TAG = START.l21;
shot(S17, DUR + 1, t => {
  const ts = STEP(t), z = lerp(1.12, .96, eio(seg(t, S17, S17 + 2.5)));
  pop.begin({ x: 0, y: 0, zoom: z }, { desk: '#171717' });
  pop.fill(rectPts(-2000, -3000, 4000, 6000), K.O);
  pop.over(rectPts(-2000, 260, 4000, 3000), { r: .5 });
  tin(0, 390, .88, {}); roll(-320, 540, .66, { rot: -.25 }); roll(320, 540, .66, { rot: .25 });
  present({ mask: [1, 1, 1, t < TAG + .9 ? (t < NAME ? 0 : seg(t, NAME, NAME + .3)) : 1] });
  screen(() => {
    if (ts > NAME - .05) { const k = stampK(ts, NAME); pop.save(); pop.translate(540, 530); pop.scale(k, k); printType('BARK\nROTHKO', 0, 0, { size: 220, ink: K.P, dropInk: K.R, lh: .95 }, 1); pop.restore(); }
    if (ts > TAG - .05) { pop.save(); pop.translate(540, 850); printType("MODERN ART'S\nSECOND MOVEMENT", 0, 0, { size: 92, ink: K.P, dropInk: K.B, lh: 1.0 }, seg(ts, TAG, TAG + .5)); pop.restore(); }
  });
});
ev(S17, 'register'); ev(NAME, 'stamp', { g: 1.2, low: 1 }); ev(TAG, 'press', { g: .7 }); ev(TAG + .9, 'register');

// ---------------- captions (burned in, synced to words) ----------------
const CAP = [];
for (const L of LINES) {
  const ws = WORDS[L.id], subWords = L.sub.split(' ');
  // map sub words to timing words by index (same count in most lines; fall back to even spread)
  const n = subWords.length, tw = ws.length;
  const at = k => START[L.id] + Math.max(0, (ws[Math.min(tw - 1, Math.round(k * (tw - 1) / Math.max(1, n - 1)))] || [0, 0])[1]);
  let chunk = [], c0 = 0;
  const flush = (k) => { if (!chunk.length) return; CAP.push({ t0: at(c0), text: chunk.join(' ') }); chunk = []; c0 = k; };
  subWords.forEach((w, k) => { if (chunk.join(' ').length + w.length > 26 && chunk.length) flush(k); chunk.push(w); });
  flush(n);
  CAP[CAP.length - 1].end = START[L.id] + DURS[L.id] + .15;
}
CAP.forEach((c, k) => { c.t1 = c.end ?? Math.min(CAP[k + 1]?.t0 ?? DUR, c.t0 + 3.5); });
window.CAPTIONS = CAP;
function captions(t) {
  const c = CAP.find(c => t >= c.t0 && t < c.t1); if (!c) return;
  screen(() => {
    const size = 50, w = Math.min(960, pop.measure(c.text, { size, font: 'Archivo' }) + 60), h = 86, x = 540 - w / 2, y = 1330;
    pop.fill(rectPts(x + 8, y + 8, w, h), K.O); pop.fill(rectPts(x, y, w, h), K.P); pop.outline(rectPts(x, y, w, h), 4);
    pop.text(c.text, 540, y + h / 2 + 2, { size, font: 'Archivo' });
  });
}

// ---------------- render ----------------
window.EV = EV.sort((a, b) => a.t - b.t);
const FROM = +(Q.get('from') || 0);
let lastPresent = null;
window.render = (tt) => {
  const t = tt + FROM;
  const s = SH.find(s => t >= s.t0 && t < s.t1) || SH[SH.length - 1];
  // captions are drawn into the same print pass: wrap present
  const pr = pop.present; let fx = null; pop.present = (f) => { fx = f || {}; };
  s.fn(t);
  pop.present = pr;
  if (!Q.has('nocap') && t < S17) captions(t);
  pr(fx || {});
};
window.TEXTS = () => pop.reads.slice();
window.READY = true;
