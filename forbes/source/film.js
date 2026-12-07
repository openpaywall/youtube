// ENSH*TTIFICATION — The Enshittification of Forbes. Act I. Scale Zoom Explainer (Lemo-Opuscar No. 41), Canvas2D, 1920×1080.
import { seg, ss, eo, ei, eio, clamp, lerp, hash, spring, mulberry } from '/core/lib.js';

const W = 1920, H = 1080;
const cv = document.getElementById('c'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
const C = { night: '#1D2052', r1: '#252A63', r2: '#30367C', blue: '#4D7CFE', blueD: '#3A5FD9', mint: '#3FD8AE', mintD: '#22B38C', coral: '#FF6B5E', coralD: '#E14B45', sun: '#FFC84A', sunD: '#F2A12F', cream: '#FFF4E2', creamD: '#F0DCC0', mist: '#9298D4', ink: '#141838' };
const F = "'Jost', sans-serif";
await document.fonts.load(`700 100px Jost`); await document.fonts.load(`600 30px Jost`); await document.fonts.load(`500 30px Jost`);
let DUR = 0;
const TX = [];

// ---------------- camera: screen = (p − C)·z + S0, zoom interpolated in log space ----------------
let CAM = { x: 0, y: 0, z: 1 };
const cam = (x, y, z) => { CAM = { x, y, z }; g.setTransform(z, 0, 0, z, W / 2 - x * z, H / 2 - y * z); };
const scr = () => g.setTransform(1, 0, 0, 1, 0, 0);
const toS = (x, y) => [W / 2 + (x - CAM.x) * CAM.z, H / 2 + (y - CAM.y) * CAM.z];
const lz = (a, b, k) => Math.exp(lerp(Math.log(a), Math.log(b), k));
const pop = (t, t0, d = .35) => t < t0 ? 0 : (t > t0 + d ? 1 : spring((t - t0) / d * 1.0, 9, .42));

// ---------------- drawing kit (flat, one shade step, hard rings) ----------------
function bg() { scr(); g.fillStyle = C.night; g.fillRect(0, 0, W, H); }
const R = mulberry(7); const STARS = Array.from({ length: 260 }, () => [R() * W * 1.6 - W * .3, R() * H * 1.6 - H * .3, R(), R()]);
function stars(par = .15) {   // fixed dots with a little parallax; never flicker
  scr(); for (const [x, y, s, k] of STARS) { const px = x - (CAM.x * par * .05) % W, py = y - (CAM.y * par * .05) % H; g.fillStyle = k < .7 ? C.r2 : k < .93 ? C.mist : C.sun; g.globalAlpha = k < .7 ? 1 : .55; g.beginPath(); g.arc(((px % W) + W) % W, ((py % H) + H) % H, s < .8 ? 1.3 : 2.2, 0, 7); g.fill(); } g.globalAlpha = 1;
}
function halo(x, y, r) { g.fillStyle = C.r2; g.beginPath(); g.arc(x, y, r * 1.75, 0, 7); g.fill(); g.fillStyle = C.r1; g.beginPath(); g.arc(x, y, r * 2.4, 0, 7); g.fill(); }
// one shade step: shade everywhere, base shifted up-left, clipped
function shaded(path, base, shade, k = .08) {
  const b = path.b; g.save(); g.fillStyle = shade; g.fill(path.p);
  g.clip(path.p); g.translate(-b * k, -b * k); g.fillStyle = base; g.fill(path.p); g.restore();
}
const P = {
  circ: (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, 7); return { p, b: r }; },
  rr: (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return { p, b: Math.min(w, h) / 2 }; },
};
function circle(x, y, r, base, shade) { shaded(P.circ(x, y, r), base, shade || base); }
function rrect(x, y, w, h, r, base, shade) { shaded(P.rr(x, y, w, h, r), base, shade || base); }
function T(str, x, y, o = {}) {
  g.save(); g.font = `${o.w ?? 600} ${o.size ?? 30}px ${F}`; g.textAlign = o.align ?? 'left'; g.textBaseline = o.base ?? 'alphabetic';
  if (o.ls) g.letterSpacing = o.ls + 'px'; g.fillStyle = o.c ?? C.cream; g.fillText(str, x, y);
  if (o.read !== false && o.id) { const m = g.measureText(str), tr = g.getTransform(); const al = g.textAlign === 'center' ? -m.width / 2 : g.textAlign === 'right' ? -m.width : 0;
    const p0 = tr.transformPoint(new DOMPoint(x + al, y - (o.size ?? 30))), p1 = tr.transformPoint(new DOMPoint(x + al + m.width, y + (o.size ?? 30) * .25));
    TX.push({ id: o.id, text: str, x0: p0.x, y0: p0.y, x1: p1.x, y1: p1.y, pass: o.pass }); }
  g.restore();
}
// big words rise from their baseline through a clip
function rise(str, x, y, t, t0, o = {}) {
  if (t < t0) return; const k = clamp(spring((t - t0) / .45, 8, .5), 0, 1.06), size = o.size ?? 110;
  g.save(); g.font = `${o.w ?? 700} ${size}px ${F}`; if (o.ls) g.letterSpacing = o.ls + 'px'; const m = g.measureText(str), al = o.align ?? 'left';
  const x0 = al === 'center' ? x - m.width / 2 : al === 'right' ? x - m.width : x;
  g.beginPath(); g.rect(x0 - 20, y - size * 1.05, m.width + 40, size * 1.3); g.clip();
  T(str, x, y + (1 - k) * size * 1.1, { ...o, size, w: o.w ?? 700, id: o.id ?? 'rise:' + str }); g.restore();
}
// tag (small caps, mist) above one cream line, wiping in left to right, with a leader to a point
function label(x, y, tag, line, t, t0, o = {}) {
  if (t < t0) return; const k = eo(seg(t, t0, t0 + .45)), w = o.w ?? 560;
  if (o.plate !== false) { g.save(); g.font = `600 ${o.size ?? 32}px ${F}`; const lw = Math.max(g.measureText(line).width, 200); g.fillStyle = C.night; g.globalAlpha = .9; g.beginPath(); g.roundRect(x - 18, y - 62, (lw + 36) * k, 84, 10); g.fill(); g.restore(); }
  g.save(); g.beginPath(); g.rect(x - 4, y - 70, w * k + 8, 120); g.clip();
  T(tag, x, y - 34, { size: 18, w: 600, ls: 3, c: o.tagc ?? C.mist, id: 'tag:' + tag + x, pass: true });
  T(line, x, y + 4, { size: o.size ?? 32, w: 600, c: o.c ?? C.cream, id: 'lab:' + line });
  g.restore();
  if (o.to) { const [tx, ty] = o.to; g.strokeStyle = C.mist; g.lineWidth = 2.5; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 14, y - 8); g.lineTo(lerp(x - 14, tx, k), lerp(y - 8, ty, k)); g.stroke(); }
}
// one big number with a small caption
function bigNum(str, x, y, t, t0, o = {}) { rise(str, x, y, t, t0, { size: o.size ?? 150, c: o.c ?? C.sun, align: o.align, id: 'num:' + str }); if (o.cap) label(x + (o.align === 'center' ? -o.capW / 2 || 0 : 0), y + 64, o.cap[0], o.cap[1], t, t0 + .25, { w: o.capW ?? 640, size: 28 }); }
// next-stop ring: sun circle, dashed outer ring, locking with a spring
function ring(x, y, r, t, t0, o = {}) {
  if (t < t0) return; const k = clamp(spring((t - t0) / .5, 9, .4), 0, 1.2);
  g.save(); g.strokeStyle = o.c ?? C.sun; g.lineWidth = (o.lw ?? 5) / CAM.z; g.beginPath(); g.arc(x, y, r * k, 0, 7); g.stroke();
  g.setLineDash([12 / CAM.z, 12 / CAM.z]); g.lineDashOffset = -t * 20 / CAM.z; g.lineWidth = 3 / CAM.z; g.beginPath(); g.arc(x, y, r * k * 1.18, 0, 7); g.stroke(); g.restore();
}
// rolling counter
const fmt = n => Math.round(n).toLocaleString('en-US');
// lower third: source and date, bottom left
function lower(src, t, t0, t1) {
  if (t < t0 || t > t1) return; const k = eo(seg(t, t0, t0 + .4)) * (1 - ei(seg(t, t1 - .35, t1)));
  scr(); g.save(); g.beginPath(); g.rect(64, 960, 1100 * k, 70); g.clip();
  g.fillStyle = C.sun; g.fillRect(64, 978, 5, 40);
  T('SOURCE', 84, 994, { size: 16, w: 600, ls: 3, c: C.mist, id: 'src-tag', pass: true });
  T(src, 84, 1020, { size: 24, w: 500, c: C.cream, id: 'src:' + src, pass: true }); g.restore();
}
// people: a flat stylised student icon; editorial silhouettes for named people
function student(x, y, s, o = {}) {
  const c = o.c ?? C.blue, cd = o.cd ?? C.blueD;
  if (o.hollow) { g.fillStyle = C.r2; g.beginPath(); g.arc(x, y - 1.25 * s, .55 * s, 0, 7); g.fill(); g.beginPath(); g.roundRect(x - .8 * s, y - .55 * s, 1.6 * s, 1.35 * s, .6 * s); g.fill(); return; }
  circle(x, y - 1.25 * s, .55 * s, C.cream, C.creamD);
  rrect(x - .8 * s, y - .55 * s, 1.6 * s, 1.35 * s, .6 * s, c, cd);
  if (o.cap) { g.fillStyle = C.ink; g.beginPath(); g.moveTo(x - .75 * s, y - 1.62 * s); g.lineTo(x, y - 1.95 * s); g.lineTo(x + .75 * s, y - 1.62 * s); g.lineTo(x, y - 1.35 * s); g.closePath(); g.fill(); }
}
function person(x, y, s, o = {}) {   // editorial silhouette: head, hair shape, shoulders
  rrect(x - 1.1 * s, y - .2 * s, 2.2 * s, 1.6 * s, .9 * s, o.c ?? C.mint, o.cd ?? C.mintD);
  circle(x, y - .75 * s, .62 * s, C.cream, C.creamD);
  if (o.hair !== false) { g.fillStyle = o.hairc ?? C.ink; g.beginPath(); g.ellipse(x, y - 1.05 * s, .66 * s, .42 * s, 0, Math.PI, 2 * Math.PI); g.fill();
    if (o.long) { g.beginPath(); g.roundRect(x - .72 * s, y - 1.1 * s, .3 * s, 1.05 * s, .15 * s); g.roundRect(x + .42 * s, y - 1.1 * s, .3 * s, 1.05 * s, .15 * s); g.fill(); } }
}
// the audit lens: a plain magnifier that fires the dotted sight line
function lens(x, y, s, a = -.6) {
  g.save(); g.translate(x, y); g.rotate(a);
  rrect(-.18 * s, .9 * s, .36 * s, 1.3 * s, .18 * s, C.sun, C.sunD);
  circle(0, 0, 1.0 * s, C.cream, C.creamD); circle(0, 0, .8 * s, C.blue, C.blueD);
  g.fillStyle = C.cream; g.globalAlpha = .9; g.beginPath(); g.ellipse(-.3 * s, -.32 * s, .18 * s, .1 * s, -.7, 0, 7); g.fill(); g.globalAlpha = 1; g.restore();
}
function dots(ax, ay, bx, by, t, t0, o = {}) {   // sight line: dots pop out one by one, then stream
  if (t < t0) return; const n = o.n ?? 14, d = Math.hypot(bx - ax, by - ay);
  for (let i = 0; i < n; i++) { const ti = t0 + i * .035; if (t < ti) break; const s = clamp(spring((t - ti) / .25, 10, .4), 0, 1.3);
    const u = (i + ((t - t0) * .6) % 1) / n; if (u > 1) continue; const r = (o.r ?? 5) * s * Math.sin(Math.PI * Math.min(1, u * 1.05)) / CAM.z * (o.screen ? 1 : 1);
    g.fillStyle = o.c ?? C.sun; g.beginPath(); g.arc(lerp(ax, bx, u), lerp(ay, by, u), Math.max(0, r), 0, 7); g.fill(); }
}
function bank(x, y, s) {   // a neutral classical bank building (no logo)
  rrect(x - 1.6 * s, y - .25 * s, 3.2 * s, .25 * s, .05 * s, C.cream, C.creamD);
  for (let i = 0; i < 5; i++) rrect(x - 1.35 * s + i * .62 * s, y - 1.45 * s, .26 * s, 1.2 * s, .06 * s, C.cream, C.creamD);
  g.fillStyle = C.creamD; g.beginPath(); g.moveTo(x - 1.75 * s, y - 1.5 * s); g.lineTo(x, y - 2.3 * s); g.lineTo(x + 1.75 * s, y - 1.5 * s); g.closePath(); g.fill();
  g.fillStyle = C.cream; g.beginPath(); g.moveTo(x - 1.6 * s, y - 1.55 * s); g.lineTo(x, y - 2.2 * s); g.lineTo(x + 1.6 * s, y - 1.55 * s); g.closePath(); g.fill();
}
function sheet(x, y, w, h, o = {}) {   // a document page with text-line bars
  rrect(x, y, w, h, 14, C.cream, C.creamD);
  const n = o.lines ?? 14; for (let i = 0; i < n; i++) { const yy = y + 60 + i * (h - 100) / n, ww = (w - 120) * (.55 + hash(i * 7.1 + (o.seed ?? 0)) * .45); g.fillStyle = o.hi === i ? C.sun : C.creamD; g.beginPath(); g.roundRect(x + 60, yy, o.hi === i ? w - 120 : ww, 12, 6); g.fill(); }
}

// ---------------- the constellation of claimed customers ----------------
const NC = 2400, RC = mulberry(21);
const CONS = Array.from({ length: NC }, (_, i) => { const a = RC() * 6.283, r = Math.sqrt(RC()) * 1500; return { x: Math.cos(a) * r, y: Math.sin(a) * r * .62, k: RC(), real: RC() < .07, i }; });
CONS.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
CONS[0].x = 0; CONS[0].y = 0; CONS[0].real = true;
function constellation(t, o = {}) {
  const shown = o.shown ?? NC, gone = o.gone ?? 0, hollow = o.hollow ?? 0;
  for (let n = 0; n < shown; n++) { const c = CONS[n];
    const vanish = !c.real && c.k < gone; if (vanish) continue;
    const s = (o.s ?? 9) * (n === 0 && o.hero ? 1 : 1); const sz = s * CAM.z;
    if (sz < 3.5) { g.fillStyle = c.real ? (o.realC ?? C.blue) : (hollow ? C.r2 : C.blue); const r = Math.max(1.6, sz * .7) / CAM.z; g.beginPath(); g.arc(c.x, c.y, r, 0, 7); g.fill(); }
    else student(c.x, c.y, s, { c: c.real && o.realC ? o.realC : C.blue, cd: c.real && o.realC ? C.mintD : C.blueD, hollow: hollow && !c.real });
  }
}

// ---------------- word times (absolute seconds) ----------------
const S = await (await fetch('act1_starts.json')).json(); const WD = await (await fetch('voice/words.json')).json();
const wt = (id, i) => S[id] + Math.max(0, WD[id][i][1]);
const DUR_L = await (await fetch('voice/dur.json')).json();
const TT = S.a30 + DUR_L.a30 + .5;   // title lands after the last line
DUR = TT + 6.0; window.DUR = DUR;

// ---------------- shots ----------------
const SH = []; const shot = (t0, t1, fn) => SH.push({ t0, t1, fn });

// 0 · COLD OPEN (the user's own lines, repeated later in place): 4,250,000 claimed → ≈ 300,000; the rows existed, the customers did not
shot(0, S.a01, t => {
  bg(); stars();
  if (t < S.c02 - .05) {
    cam(-430, 40, lz(.42, .36, seg(t, 0, S.c02)));
    const gone = eio(seg(t, wt('c01', 11), wt('c01', 16) + .4));
    constellation(t, { gone, realC: gone > .02 ? C.mint : null });
    scr();
    T('USERS, AS CLAIMED TO JPMORGAN CHASE', 96, 170, { size: 20, w: 600, ls: 3, c: C.mist, id: 'cot', pass: true });
    const n = lerp(4250000, 300000, gone);
    T(fmt(n), 96, 300, { size: 150, w: 700, c: gone > .98 ? C.mint : C.cream, id: 'co-n', pass: true });
    T(gone > .5 ? 'IN REALITY' : 'A $175 MILLION ACQUISITION', 96, 370, { size: 26, w: 600, ls: 2, c: gone > .5 ? C.mint : C.sun, id: 'co-sub', pass: true });
  } else {
    const hollow = t > S.c03;
    const push = eio(seg(t, S.c03 - .2, S.a01 - .2));
    cam(lerp(960, 560, push), lerp(560, 606, push), lz(1, 3.2, push));
    rrect(360, 160, 1200, 780, 24, C.r1);
    for (let r = 0; r < 28; r++) { const y = 240 + r * 24; g.fillStyle = C.sun; g.globalAlpha = .55 + .45 * hash(r); g.fillRect(400, y, 1120, 16); g.globalAlpha = 1; student(430, y + 14, 6, { hollow }); }
    scr();
    label(96, 200, 'THE ROWS', 'Existed', t, S.c02, { w: 400, c: C.sun });
    if (hollow) label(96, 330, 'THE CUSTOMERS', 'Did not', t, S.c03, { w: 400, c: C.coral });
  }
});

// 1 · one student → a constellation; counter to 4,250,000
shot(S.a01, S.a03, t => {
  bg(); stars();
  const k = eio(seg(t, S.a01 + .1, S.a03 - .9)), z = lz(9, .32, k);
  cam(0, 0, z);
  const shown = Math.max(1, Math.round(NC * Math.pow(seg(t, S.a01, S.a03 - 1.2), 1.6)));
  if (true) { if (z > 3) halo(0, -10, 9 * 1.4); constellation(t, { shown }); }
  scr();
  label(96, 150, 'SEPTEMBER 2021', 'America\'s largest bank buys a start-up', t, S.a01 + .2, { w: 720 });
  if (t > wt('a01', 7)) { g.fillStyle = C.night; g.globalAlpha = .9 * eo(seg(t, wt('a01', 7), wt('a01', 7) + .3)); g.beginPath(); g.roundRect(76, 190, 820, 140, 14); g.fill(); g.globalAlpha = 1; }
  rise('$175,000,000', 96, 300, t, wt('a01', 7), { size: 120, c: C.sun, id: 'n175' });
  // instrument: claimed users counter, bottom right
  const n = 4250000 * eo(seg(t, S.a01, S.a03 - 1.2));
  g.fillStyle = C.night; g.globalAlpha = .9; g.beginPath(); g.roundRect(1380, 890, 480, 140, 14); g.fill(); g.globalAlpha = 1;
  T('USERS, AS CLAIMED', 1824, 930, { size: 18, w: 600, ls: 3, c: C.mist, align: 'right', id: 'ctrtag', pass: true });
  T(fmt(Math.max(1, n)), 1824, 1000, { size: 64, w: 700, c: C.cream, align: 'right', id: 'ctr', pass: true });
});

// 2 · Frank, its founder, the credential
shot(S.a03, S.a05, t => {
  bg(); stars();
  const dive = eio(seg(t, S.a03, S.a03 + 1)), z = lz(.32, 3.2, dive);
  cam(lerp(0, 0, dive), 0, z);
  if (dive < 1) { constellation(t, {}); }
  scr();
  if (t > S.a03 + .5) {
    // the Frank card (no logo; set in the film's type)
    const a = clamp(spring((t - S.a03 - .5) / .5, 9, .45), 0, 1.1);
    g.save(); g.translate(560, 520); g.scale(a, a);
    halo(0, 0, 150); rrect(-210, -150, 420, 300, 40, C.blue, C.blueD);
    T('frank', 0, 30, { size: 110, w: 700, c: C.cream, align: 'center', id: 'frank' });
    T('FINANCIAL AID, SIMPLIFIED · 2016–2021', 0, 110, { size: 18, w: 600, ls: 2, c: C.cream, align: 'center', id: 'franktag', pass: true });
    g.restore();
  }
  if (t > wt('a03', 7)) {   // Charlie Javice: a stylised editorial silhouette
    const a = clamp(spring((t - wt('a03', 7)) / .5, 9, .45), 0, 1.1);
    g.save(); g.translate(1260, 560); g.scale(a, a); halo(0, -40, 120); person(0, 40, 120, { long: true, c: C.coral, cd: C.coralD }); g.restore();
    label(1110, 820, 'FOUNDER', 'Charlie Javice', t, wt('a03', 7) + .2, { w: 420 });
  }
  // purported customers swirl around the card
  if (t > wt('a03', 19)) for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283 + (t - wt('a03', 19)) * .5, r = 300 + (i % 3) * 40, e = eo(seg(t, wt('a03', 19) + i * .02, wt('a03', 19) + .5 + i * .02));
    if (e <= 0) continue; g.globalAlpha = .9; student(560 + Math.cos(a) * r * e, 520 + Math.sin(a) * r * .55 * e, 9); g.globalAlpha = 1; }
  // the credential: a medal locking inside a next-stop ring
  const tc = wt('a04', 0);
  if (t > tc - .2) { const a = clamp(spring((t - tc + .2) / .5, 9, .45), 0, 1.1);
    g.save(); g.translate(1640, 360); g.scale(a, a); halo(0, 0, 70); circle(0, 0, 78, C.sun, C.sunD); circle(0, 0, 56, C.cream, C.creamD);
    T('30', 0, -2, { size: 44, w: 700, c: C.ink, align: 'center', id: 'm30', pass: true }); T('UNDER 30', 0, 26, { size: 13, w: 700, c: C.ink, align: 'center', ls: 1, id: 'mu30', pass: true }); g.restore();
    cam(0, 0, 1); ring(1640, 360, 120, t, tc + .1); scr();
    label(1500, 520, 'THE CREDENTIAL', 'Forbes 30 Under 30', t, tc + .2, { w: 420, c: C.sun });
  }
});

// 3 · why the bank wanted it: a 40-year customer
const LIFE = [['mortgages', 'a06', 7, 'MORTGAGE'], ['credit', 'a06', 8, 'CREDIT CARDS'], ['investment', 'a06', 10, 'INVESTMENTS'], ['retirement', 'a06', 13, 'RETIREMENT']];
function product(kind, x, y, s) {
  if (kind === 'MORTGAGE') { rrect(x - .8 * s, y - .6 * s, 1.6 * s, 1.1 * s, .1 * s, C.mint, C.mintD); g.fillStyle = C.coral; g.beginPath(); g.moveTo(x - 1 * s, y - .55 * s); g.lineTo(x, y - 1.35 * s); g.lineTo(x + 1 * s, y - .55 * s); g.closePath(); g.fill(); rrect(x - .2 * s, y - .1 * s, .4 * s, .6 * s, .05 * s, C.ink); }
  if (kind === 'CREDIT CARDS') { rrect(x - 1 * s, y - .62 * s, 2 * s, 1.24 * s, .16 * s, C.blue, C.blueD); g.fillStyle = C.sun; g.fillRect(x - .75 * s, y - .25 * s, .4 * s, .3 * s); g.fillStyle = C.ink; g.fillRect(x - 1 * s, y + .25 * s, 2 * s, .18 * s); }
  if (kind === 'INVESTMENTS') { rrect(x - 1 * s, y - .8 * s, 2 * s, 1.6 * s, .16 * s, C.cream, C.creamD); g.strokeStyle = C.mintD; g.lineWidth = .14 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - .7 * s, y + .4 * s); g.lineTo(x - .2 * s, y - .05 * s); g.lineTo(x + .15 * s, y + .15 * s); g.lineTo(x + .7 * s, y - .5 * s); g.stroke(); }
  if (kind === 'RETIREMENT') { circle(x, y - .2 * s, .7 * s, C.sun, C.sunD); rrect(x - 1 * s, y + .45 * s, 2 * s, .3 * s, .1 * s, C.coral, C.coralD); }
}
shot(S.a05, S.a08, t => {
  bg(); stars();
  const tr = eio(seg(t, S.a06 - .2, S.a08 - 1.2)), cx = lerp(360, 1560, tr);
  cam(cx, 560, 1);
  bank(-120, 760, 150); T('JPMORGAN CHASE', -120, 820, { size: 30, w: 700, c: C.cream, align: 'center', ls: 2, id: 'jpm' });
  // the 40-year line
  g.strokeStyle = C.r2; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(300, 760); g.lineTo(2400, 760); g.stroke();
  for (let yv = 0; yv <= 40; yv += 10) { const x = 300 + yv / 40 * 2100; g.fillStyle = C.mist; g.beginPath(); g.arc(x, 760, 7, 0, 7); g.fill(); T(yv === 0 ? 'TODAY' : yv + ' YRS', x, 810, { size: 18, w: 600, ls: 2, c: C.mist, align: 'center', id: 'y' + yv, pass: true }); }
  // the customer walks the line, growing from student to professional
  const wx = lerp(300, 2380, eio(seg(t, S.a06, S.a08 - 1.2))), grow = lerp(28, 46, seg(t, S.a06, S.a06 + 2.8));
  student(wx, 760 - grow * 1.2, grow, { c: t < wt('a06', 4) ? C.blue : C.mint, cd: t < wt('a06', 4) ? C.blueD : C.mintD, cap: t < wt('a06', 4) });
  LIFE.forEach(([w, id, i, kind], n) => { const tt = wt(id, i), x = 700 + n * 430; if (t < tt) return; const a = clamp(spring((t - tt) / .45, 9, .45), 0, 1.15);
    g.save(); g.translate(x, 470); g.scale(a, a); halo(0, 0, 60); product(kind, 0, 0, 70); g.restore(); T(kind, x, 600, { size: 20, w: 600, ls: 3, c: C.mist, align: 'center', id: 'p' + kind, pass: true }); dots(x, 640, x, 740, t, tt + .1, { n: 6, r: 5 }); });
  // customer value rising with time
  if (t > wt('a07', 15)) { scr(); label(1240, 210, 'ONE CUSTOMER, OVER TIME', 'Enormously profitable', t, wt('a07', 15), { w: 600, c: C.sun }); }
  scr(); if (t > wt('a05', 3)) label(96, 150, 'THE LOGIC', 'Acquire the relationship early', t, wt('a05', 4), { w: 640 });
});

// 4 · the slight discrepancy: about four million of them
shot(S.a08, S.a10, t => {
  bg(); stars(); cam(0, 0, lz(.5, .34, seg(t, S.a08, S.a10)));
  constellation(t, {});
  ring(0, 0, 1350, t, wt('a09', 1), { lw: 6 });
  scr(); bigNum('≈ 4,000,000', 1824, 210, t, wt('a09', 1), { size: 110, c: C.coral, align: 'right' });
});

// 5 · hero 1: 4,250,000 claimed vs ≈ 300,000
shot(S.a10, S.a13, t => {
  bg(); stars(); cam(0, 40, lz(.36, .4, seg(t, S.a10, S.a13)));
  const gone = eio(seg(t, wt('a11', 10), wt('a11', 15) + .3));
  constellation(t, { gone, realC: gone > .02 ? C.mint : null });
  scr();
  const n = lerp(4250000, 300000, eio(seg(t, wt('a11', 10), wt('a11', 15) + .3)));
  if (t > wt('a11', 6)) { T('USERS', 96, 160, { size: 18, w: 600, ls: 3, c: C.mist, id: 'u5t', pass: true });
    T(fmt(t > wt('a11', 10) ? n : 4250000), 96, 250, { size: 110, w: 700, c: t > wt('a11', 15) ? C.mint : C.cream, id: 'u5' }); }
  if (t > wt('a11', 10)) label(96, 330, 'IN REALITY', 'Approximately 300,000', t, wt('a11', 15), { w: 560, c: C.mint });
  if (t > wt('a12', 5)) bigNum('93%', 1824, 260, t, wt('a12', 5) - .1, { size: 220, c: C.coral, align: 'right' });
  if (t > wt('a12', 5) + .3) T('OF THE CLAIMED USERS DID NOT EXIST', 1824, 330, { size: 20, w: 600, ls: 3, c: C.mist, align: 'right', id: '93cap' });
  lower('U.S. Attorney\'s Office, SDNY · sentencing announcement, Sept. 29, 2025', t, S.a11, S.a13 - .2);
});

// 6 · the engineer declines; someone else is hired
shot(S.a13, S.a15, t => {
  bg(); stars(); cam(960, 560, lz(1.0, 1.08, seg(t, S.a13, S.a15)));
  person(560, 600, 120, { long: true, c: C.coral, cd: C.coralD }); T('Charlie Javice', 560, 860, { size: 28, w: 600, c: C.cream, align: 'center', id: 'cj6' });
  // engineer at a desk
  const shake = t > wt('a13', 21) ? Math.sin((t - wt('a13', 21)) * 18) * .12 * Math.exp(-(t - wt('a13', 21)) * 2.5) : 0;
  g.save(); g.translate(1180, 600); g.rotate(shake); person(0, 0, 110, { c: C.blue, cd: C.blueD }); g.restore();
  rrect(1060, 690, 240, 26, 8, C.creamD); rrect(1110, 610, 140, 80, 10, C.r2);
  T('Director of engineering', 1180, 860, { size: 28, w: 600, c: C.cream, align: 'center', id: 'eng' });
  dots(700, 540, 1060, 540, t, wt('a13', 6), { n: 12 });
  if (t > wt('a13', 6)) label(720, 330, 'THE REQUEST, ACCORDING TO PROSECUTORS', 'Generate artificial customer records', t, wt('a13', 8), { w: 760, size: 30 });
  if (t > wt('a13', 21)) { const a = clamp(spring((t - wt('a13', 21)) / .4, 9, .4), 0, 1.15); g.save(); g.translate(1180, 400); g.scale(a, a); rrect(-130, -38, 260, 76, 38, C.coral, C.coralD); T('DECLINED', 0, 13, { size: 32, w: 700, c: C.cream, align: 'center', ls: 3, id: 'declined' }); g.restore(); }
  // someone else is hired
  if (t > wt('a14', 2) - .2) { const x = lerp(2200, 1600, eo(seg(t, wt('a14', 2) - .2, wt('a14', 2) + .5))); person(x, 600, 110, { c: C.sun, cd: C.sunD }); T('Outside data scientist', x, 860, { size: 28, w: 600, c: C.cream, align: 'center', id: 'ds' }); }
  lower('U.S. Attorney\'s Office, SDNY', t, S.a13 + .8, S.a15 - .2);
});

// 7 · the synthetic database: the rows existed; the customers did not
shot(S.a15, S.a18, t => {
  bg(); stars();
  const push = eio(seg(t, wt('a17', 0) - .4, wt('a17', 1) + .3)), z = lz(1, 4.2, push);
  cam(lerp(960, 560, push), lerp(560, 606, push), z);
  // the table
  rrect(360, 160, 1200, 780, 24, C.r1); T('SYNTHETIC CUSTOMER DATA SET · ILLUSTRATIVE', 400, 210, { size: 20, w: 600, ls: 3, c: C.mist, id: 'syn', pass: true });
  const rows = Math.floor(clamp((t - wt('a15', 4)) / 3.0, 0, 1) * 28);
  for (let r = 0; r < 28; r++) { if (r >= rows) break; const y = 240 + r * 24, gl = t > wt('a16', 1) ? 1 : 0;
    g.fillStyle = gl ? C.sun : C.r2; g.globalAlpha = gl ? .55 + .45 * hash(r) : 1; g.fillRect(400, y, 1120, 16); g.globalAlpha = 1;
    student(430, y + 14, 6, { hollow: t > wt('a17', 1) }); }
  scr();
  const nrows = 4265000 * eo(seg(t, wt('a15', 4), wt('a15', 11) + 1));
  T('ROWS', 1824, 930, { size: 18, w: 600, ls: 3, c: C.mist, align: 'right', id: 'rowst', pass: true }); T(fmt(nrows), 1824, 1000, { size: 64, w: 700, c: C.cream, align: 'right', id: 'rows', pass: true });
  if (t > wt('a15', 16)) { const a = clamp(spring((t - wt('a15', 16)) / .45, 9, .45), 0, 1.15); g.save(); g.translate(1640, 300); g.scale(a, a); circle(0, 0, 70, C.mint, C.mintD); g.strokeStyle = C.ink; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(-28, 0); g.lineTo(-6, 24); g.lineTo(32, -22); g.stroke(); g.restore(); label(1440, 440, 'INDEPENDENT VENDOR', 'Row count confirmed', t, wt('a15', 16) + .2, { w: 420 }); }
  if (t > wt('a17', 1)) { label(96, 880, 'EACH ROW', 'No customer behind it', t, wt('a17', 1) + .2, { w: 560, c: C.coral }); }
});

// 8 · a purchased list of 4.5 million students for $105,000
shot(S.a18, S.a19, t => {
  bg(); stars(); cam(960, 560, lz(1, 1.06, seg(t, S.a18, S.a19)));
  const a = clamp(spring((t - wt('a18', 4)) / .5, 8, .4), 0, 1.1), y = lerp(-300, 560, a);
  if (t > wt('a18', 4) - .05) { halo(960, y, 160); rrect(760, y - 170, 400, 340, 26, C.blue, C.blueD); for (let i = 0; i < 6; i++) { g.fillStyle = C.blueD; g.fillRect(800, y - 120 + i * 44, 320, 18); }
    T('STUDENT LIST', 960, y + 150, { size: 20, w: 600, ls: 3, c: C.cream, align: 'center', id: 'slist', pass: true }); }
  scr();
  if (t > wt('a18', 15)) label(96, 200, 'PURCHASED DATA', '≈ 4.5 million students', t, wt('a18', 15), { w: 560 });
  if (t > wt('a18', 20)) { const k = clamp(spring((t - wt('a18', 20)) / .5, 9, .45), 0, 1.1); g.save(); g.translate(1380, 380); g.rotate(-.12); g.scale(k, k);
    g.fillStyle = C.sun; g.beginPath(); g.moveTo(-200, -70); g.lineTo(160, -70); g.lineTo(220, 0); g.lineTo(160, 70); g.lineTo(-200, 70); g.closePath(); g.fill();
    g.fillStyle = C.ink; g.beginPath(); g.arc(150, 0, 12, 0, 7); g.fill(); T('$105,000', -30, 24, { size: 70, w: 700, c: C.ink, align: 'center', id: 'p105' }); g.restore(); }
  lower('U.S. Attorney\'s Office, SDNY', t, S.a18 + .6, S.a19 - .2);
});

// 9 · hero 2: true-scale areas — the purchased list vs the whole company
const A175 = 1000, A105 = A175 * Math.sqrt(105000 / 175000000);   // side lengths in world units (area to scale)
shot(S.a19, S.a20, t => {
  bg(); stars();
  const k = eio(seg(t, S.a19 + .3, wt('a19', 10) + .6)), z = lz(20, .78, k);
  const bx = 0, by = 0;   // big square centred at origin; small square to its right
  const sx = 640, sy = 380;
  cam(lerp(sx + A105 / 2, 150, k), lerp(sy - A105 / 2, -20, k), z);
  rrect(-A175 / 2, -A175 / 2, A175, A175, 14, C.blue, C.blueD);
  rrect(sx, sy - A105, A105, A105, 2, C.sun, C.sunD);
  if (z < 4) { g.strokeStyle = C.sun; g.lineWidth = 3 / z; g.beginPath(); g.arc(sx + A105 / 2, sy - A105 / 2, 34 / z, 0, 7); g.stroke(); }
  scr();
  const [qx, qy] = toS(sx + A105, sy - A105);
  label(Math.min(qx + 30, 1500), Math.max(qy - 10, 200), 'PURCHASED STUDENT LIST', '$105,000', t, S.a19 + .4, { w: 420, c: C.sun });
  if (k > .6) { const [bx2, by2] = toS(-A175 / 2, -A175 / 2); label(bx2 + 30, by2 + 80, 'THE WHOLE COMPANY', '$175,000,000', t, wt('a19', 10), { w: 500, c: C.cream }); }
  if (t > wt('a19', 22)) bigNum('$174.9M', 1824, 980, t, wt('a19', 22), { size: 120, c: C.sun, align: 'right' });
  if (t > wt('a19', 22)) T('THE DIFFERENCE · AREAS TO SCALE', 1824, 860, { size: 18, w: 600, ls: 3, c: C.mist, align: 'right', id: 'diffcap' });
});

// 10 · the email test: about a quarter delivered; about 1% of those opened
shot(S.a20, S.a21, t => {
  bg(); stars(); cam(960, 560, 1);
  bank(260, 700, 80); T('THE BANK', 260, 750, { size: 18, w: 600, ls: 3, c: C.mist, align: 'center', id: 'tb', pass: true });
  const send = seg(t, wt('a20', 9), wt('a20', 13) + 1.2), q = wt('a20', 27), o1 = wt('a20', 33);
  for (let i = 0; i < 40; i++) {
    const r = i % 8, c = Math.floor(i / 8), tx = 1080 + r * 92, ty = 300 + c * 110, delivered = hash(i * 3.7) < .25;
    const u = clamp(send * 1.6 - i * .015, 0, 1), x = lerp(360, tx, eo(u)), y = lerp(640, ty, eo(u)) - Math.sin(Math.PI * u) * 120;
    if (u <= 0) continue;
    if (t > q && !delivered) { const f = seg(t, q, q + 1.2); g.globalAlpha = 1 - f; rrect(x - 30, y - 20 + f * 220, 60, 40, 6, C.coral, C.coralD); g.globalAlpha = 1; continue; }
    const opened = t > o1 && i === 9;
    rrect(x - 30, y - 20, 60, 40, 6, delivered && t > q ? C.mint : C.cream, delivered && t > q ? C.mintD : C.creamD);
    g.fillStyle = C.ink; g.globalAlpha = .35; g.beginPath(); g.moveTo(x - 30, y - 20); g.lineTo(x, y + (opened ? -40 : 2)); g.lineTo(x + 30, y - 20); g.closePath(); g.fill(); g.globalAlpha = 1;
    if (opened) ring(x, y, 46, t, o1);
  }
  scr();
  if (t > q) label(96, 200, 'DELIVERED', 'About a quarter of the emails', t, q, { w: 620, c: C.mint });
  if (t > o1) label(96, 340, 'OF THOSE, OPENED', 'Approximately 1%', t, o1, { w: 620, c: C.sun });
  lower('JPMorgan Chase lawsuit against Javice and Amar (2022), as reported', t, wt('a20', 22), S.a21 - .2);
});

// 11 · four million relationships; hardly anyone listening
shot(S.a21, S.a22, t => {
  bg(); stars(); cam(0, 0, lz(.34, .3, seg(t, S.a21, S.a22)));
  constellation(t, { hollow: 1 });
  const b = .5 + .5 * Math.sin(t * 5); g.fillStyle = C.sun; g.globalAlpha = b; g.beginPath(); g.arc(CONS[5].x, CONS[5].y, 10 / CAM.z, 0, 7); g.fill(); g.globalAlpha = 1;
  scr(); label(96, 200, 'CUSTOMER RELATIONSHIPS', '4,000,000, apparently', t, wt('a21', 0), { w: 620 });
});

// 12 · convicted, sentenced: 85 months
shot(S.a22, S.a23, t => {
  bg(); stars(); cam(960, 560, 1);
  g.strokeStyle = C.r2; g.lineWidth = 6; g.beginPath(); g.moveTo(200, 360); g.lineTo(1720, 360); g.stroke();
  const pin = (x, tt, tag, line) => { if (t < tt) return; ring(x, 360, 26, t, tt); circle(x, 360, 14, C.sun, C.sunD); label(x - 20, 270, tag, line, t, tt + .1, { w: 420 }); };
  pin(420, wt('a22', 2), 'MARCH 2025', 'Convicted');
  pin(1100, wt('a22', 9), 'SEPTEMBER 2025', 'Sentenced');
  const m = Math.floor(85 * eo(seg(t, wt('a22', 10), wt('a22', 11) + 1.2)));
  for (let i = 0; i < 85; i++) { const x = 420 + (i % 17) * 64, y = 520 + Math.floor(i / 17) * 64; g.fillStyle = i < m ? C.coral : C.r1; g.beginPath(); g.roundRect(x, y, 48, 48, 8); g.fill(); }
  if (t > wt('a22', 10)) T('85 MONTHS IN PRISON', 420, 900, { size: 44, w: 700, c: C.cream, id: '85' });
  lower('U.S. Attorney\'s Office, SDNY · Sept. 29, 2025', t, S.a22 + .4, S.a23 - .2);
});

// 13 · the acquisition agreement: an expensive obligation
shot(S.a23, S.a25, t => {
  bg(); stars();
  const k = eio(seg(t, S.a23, wt('a24', 9))), z = lz(.7, 1.9, k);
  cam(960, lerp(540, 610, k), z);
  sheet(560, 40, 800, 1100, { lines: 18, hi: t > wt('a24', 10) ? 11 : -1, seed: 3 });
  T('ACQUISITION AGREEMENT · ILLUSTRATIVE', 620, 90, { size: 18, w: 600, ls: 3, c: C.mist, id: 'agr', pass: true });
  ring(960, 40 + 60 + 11 * (1000 / 18) + 6, 120, t, wt('a24', 10));
  scr(); if (t > wt('a24', 10)) label(96, 200, 'IN THE FINE PRINT', 'Advancement of legal expenses', t, wt('a24', 10) + .2, { w: 640, c: C.sun });
});

// 14 · the victim pays for the defence
shot(S.a25, S.a27, t => {
  bg(); stars(); cam(960, 560, 1);
  bank(300, 700, 90); T('JPMORGAN CHASE', 300, 760, { size: 22, w: 700, ls: 2, c: C.cream, align: 'center', id: 'jpm2' });
  person(1400, 640, 95, { long: true, c: C.coral, cd: C.coralD }); person(1640, 640, 90, { c: C.blue, cd: C.blueD });
  T('FORMER EXECUTIVES', 1520, 820, { size: 18, w: 600, ls: 3, c: C.mist, align: 'center', id: 'fe', pass: true });
  // legal fees flow as coins along the sight line
  if (t > wt('a25', 5)) for (let i = 0; i < 9; i++) { const u = ((t - wt('a25', 5)) * .45 + i / 9) % 1; const x = lerp(420, 1300, u), y = 560 - Math.sin(Math.PI * u) * 160; circle(x, y, 18, C.sun, C.sunD); }
  if (t > wt('a25', 5)) label(640, 300, 'ADVANCED BY THE BANK', 'Legal expenses for the defence', t, wt('a25', 5), { w: 620 });
  if (t > wt('a26', 6)) { const e = eo(seg(t, wt('a26', 6), wt('a26', 6) + 1)); g.strokeStyle = C.coral; g.lineWidth = 6; g.lineCap = 'round'; g.setLineDash([2, 16]); g.beginPath(); g.ellipse(860, 620, 640 * e, 220 * e, 0, 0, Math.PI); g.stroke(); g.setLineDash([]);
    scr(); label(640, 960, 'THE BANK THAT WAS DEFRAUDED', 'Financing the defence of the people convicted of it', t, wt('a26', 6) + .3, { w: 900, c: C.coral }); }
});

// 15 · hero 3: $115M of legal bills inside the $175M company
shot(S.a27, S.a28, t => {
  bg(); stars(); cam(150, -20, lz(.78, .72, seg(t, S.a27, S.a28)));
  rrect(-A175 / 2, -A175 / 2, A175, A175, 14, C.r2, C.r1);
  const side = A175 * Math.sqrt(115 / 175), f = eo(seg(t, wt('a27', 17) - .2, wt('a27', 17) + 1.4));
  if (f > 0) rrect(-A175 / 2, A175 / 2 - side * f, side * f, side * f, 12, C.coral, C.coralD);
  scr(); const [bx2, by2] = toS(-A175 / 2, -A175 / 2);
  label(bx2 + 30, by2 + 70, 'THE PURCHASE PRICE', '$175,000,000', t, S.a27 + .1, { w: 520, c: C.mist });
  if (f > .5) { const [lx, ly] = toS(-A175 / 2 + 30, A175 / 2 - side * f + 90); label(lx, ly, 'COMBINED LEGAL BILLS, LATE 2025 (PER THE BANK)', '$115,000,000', t, wt('a27', 17) + .4, { w: 640, c: C.cream }); }
  if (t > wt('a27', 28)) { const m = Math.floor(12 * seg(t, wt('a27', 28) - 2, wt('a27', 28) + .6)); for (let i = 0; i < 12; i++) { g.fillStyle = i < m ? C.sun : C.r1; g.beginPath(); g.roundRect(1240 + i * 46, 900, 36, 36, 6); g.fill(); } T('2026 · STILL IN COURT', 1240, 880, { size: 18, w: 600, ls: 3, c: C.mist, id: '2026', pass: true }); }
  lower('JPMorgan Chase court filing, Oct. 2025, as reported by Fortune and Bloomberg Law', t, wt('a27', 17), S.a28 - .2);
});

// 16 · December 3: a pause on payments
shot(S.a28, S.a29, t => {
  bg(); stars(); cam(960, 560, lz(1, 1.05, seg(t, S.a28, S.a29)));
  const a = clamp(spring((t - S.a28 - .2) / .5, 9, .45), 0, 1.1);
  g.save(); g.translate(760, 540); g.scale(a, a); halo(0, 0, 170); rrect(-200, -220, 400, 440, 30, C.cream, C.creamD); rrect(-200, -220, 400, 110, 30, C.coral, C.coralD); g.fillStyle = C.coral; g.fillRect(-200, -150, 400, 40);
  T('DEC', 0, -140, { size: 50, w: 700, c: C.cream, align: 'center', ls: 6, id: 'dec' }); T('3', 0, 120, { size: 240, w: 700, c: C.ink, align: 'center', id: 'd3' }); g.restore();
  if (t > wt('a28', 8)) { const k = clamp(spring((t - wt('a28', 8)) / .45, 9, .45), 0, 1.1); g.save(); g.translate(1260, 540); g.scale(k, k); circle(0, 0, 110, C.sun, C.sunD); rrect(-44, -55, 30, 110, 8, C.ink); rrect(14, -55, 30, 110, 8, C.ink); g.restore();
    label(1110, 760, 'DECEMBER 3, 2026', 'Further payments paused', t, wt('a28', 8) + .2, { w: 520 }); }
  lower('Bloomberg Law; Law360 · Dec. 2026', t, S.a28 + .5, S.a29 - .2);
});

// 17 · imaginary college students
shot(S.a29, S.a30, t => {
  bg(); stars(); cam(Math.sin(t * .2) * 40, 0, lz(.9, .6, seg(t, S.a29, S.a30)));
  for (let n = 0; n < 220; n++) { const c = CONS[n]; student(c.x * 1.1 + Math.sin(t * .3 + n) * 8, c.y * 1.1 + Math.cos(t * .27 + n) * 8, 11, { hollow: !c.real }); }
  scr(); label(96, 200, 'FIVE YEARS LATER', 'Still paying for imaginary students', t, wt('a29', 15), { w: 640 });
});

// 18 · hundreds of profiles; several turn coral; the title
const PROF = Array.from({ length: 220 }, (_, i) => { const a = hash(i * 1.3) * 6.283, r = 300 + Math.sqrt(hash(i * 2.9)) * 2600; return { x: Math.cos(a) * r, y: Math.sin(a) * r * .6, red: hash(i * 5.1) < .06, rot: (hash(i * 8.3) - .5) * .4 }; });
shot(S.a30, 1e9, t => {
  bg(); stars();
  const k = eio(seg(t, S.a30, S.a30 + 5.2)), z = lz(2.2, .32, k);
  cam(0, 0, z);
  // the Frank table at the centre, shrinking away
  rrect(-180, -120, 360, 240, 16, C.r1); for (let r = 0; r < 8; r++) { g.fillStyle = C.r2; g.fillRect(-150, -90 + r * 24, 300, 14); }
  for (const p of PROF) { const turned = p.red && t > wt('a30', 9) + hash(p.x) * .8;
    g.save(); g.translate(p.x, p.y); g.rotate(p.rot); rrect(-70, -95, 140, 190, 10, turned ? C.coral : C.cream, turned ? C.coralD : C.creamD);
    circle(0, -30, 26, turned ? C.coralD : C.creamD); rrect(-40, 0, 80, 44, 20, turned ? C.coralD : C.creamD); g.fillStyle = turned ? C.coralD : C.creamD; g.fillRect(-50, 60, 100, 10); g.restore(); }
  scr();
  if (t > TT) { g.fillStyle = C.night; g.globalAlpha = .82 * eo(seg(t, TT, TT + .6)); g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    rise('THE ENSH*TTIFICATION', 960, 500, t, TT + .3, { size: 120, align: 'center', c: C.cream, id: 'title1', ls: 2 });
    rise('OF FORBES', 960, 640, t, TT + .8, { size: 120, align: 'center', c: C.sun, id: 'title2', ls: 2 }); }
});

// ---------------- events for the mix ----------------
const EV = []; const ev = (t, type, o = {}) => EV.push({ t: +t.toFixed(3), type, ...o });
ev(0, 'blip', { g: .6 }); ev(wt('c01', 11), 'fall', { d: 2.2 }); ev(S.c02, 'shimmer'); ev(S.c03, 'hit'); ev(S.a01 + .1, 'whoosh', { d: 9 }); ev(S.a01 + .2, 'wipe'); ev(wt('a01', 7), 'lock');
ev(S.a03, 'dive'); ev(S.a03 + .5, 'lock'); ev(wt('a03', 7), 'pop'); ev(wt('a04', 0) - .2, 'lock', { bell: 1 });
LIFE.forEach(([w, id, i]) => ev(wt(id, i), 'pop'));
ev(wt('a09', 1), 'lock'); ev(wt('a11', 10), 'fall', { d: 2.4 }); ev(wt('a12', 5) - .1, 'hit', { low: 1 });
ev(wt('a13', 6), 'blips', { n: 8 }); ev(wt('a13', 21), 'hit'); ev(wt('a14', 2) - .2, 'whoosh', { d: .6 });
ev(wt('a15', 4), 'ticks', { d: 3 }); ev(wt('a15', 16), 'lock', { bell: 1 }); ev(wt('a16', 1), 'shimmer'); ev(wt('a17', 0) - .4, 'dive');
ev(wt('a18', 4), 'thump'); ev(wt('a18', 20), 'pop'); ev(S.a19 + .3, 'whoosh', { d: 5.5 }); ev(wt('a19', 22), 'hit', { low: 1 });
ev(wt('a20', 9), 'blips', { n: 12 }); ev(wt('a20', 27), 'fall', { d: 1.2 }); ev(wt('a20', 33), 'lock', { bell: 1 });
ev(wt('a22', 2), 'lock'); ev(wt('a22', 9), 'lock'); ev(wt('a22', 10), 'ticks', { d: 1.4 });
ev(S.a23, 'paper'); ev(wt('a24', 10), 'lock', { bell: 1 }); ev(wt('a25', 5), 'coins', { d: 6 }); ev(wt('a26', 6), 'hit');
ev(wt('a27', 17) - .2, 'rise', { d: 1.6 }); ev(S.a28 + .2, 'pop'); ev(wt('a28', 8), 'lock'); ev(S.a30, 'whoosh', { d: 5.7 });
ev(wt('a30', 9), 'blips', { n: 6 }); ev(TT + .3, 'hit', { low: 1, title: 1 }); EV.push({ t: 0, type: 'meta', S, TT, DUR });
window.EV = EV.sort((a, b) => a.t - b.t);
window.STARTS = S;

// ---------------- render ----------------
window.render = (t) => {
  TX.length = 0;
  const s = SH.find(s => t >= s.t0 && t < s.t1) || SH[SH.length - 1];
  g.setTransform(1, 0, 0, 1, 0, 0); s.fn(t);
  // dissolve-free fade in/out at the very ends only
  const f = 1 - seg(t, DUR - .6, DUR);   // no fade-in: frame 1 is the hook if (f < 1) { scr(); g.fillStyle = C.night; g.globalAlpha = 1 - f; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
};
window.TEXTS = (t) => { window.render(t); return TX.slice(); };
window.READY = true;
