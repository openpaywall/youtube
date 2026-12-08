// ENSH*TTIFICATION — Forbes · first minute in the 60s Spy Title Sequence style.
// Camera on ones (24 fps), cut-paper puppets on twos (tw), four inks, type as the set, stabs = cuts, one stop-time freeze at 300,000.
import { g, C, S as PS, W, H, clear, piece, rough, roughC, rectP, circP, ellP, smooth, xf, paperFinish, silhouette, slit } from './paper.js';
import { layout, drawLine, loadFonts } from './glyph.js';
import { clamp, lerp, seg, eo, ei, eio, back, hash } from '/core/lib.js';

const Q = new URLSearchParams(location.search);
const tw = t => Math.floor(t * 12 + 1e-6) / 12;               // puppets on twos
const BPM = 126, BEAT = 60 / BPM, S16 = BEAT / 4;
const q = t => Math.round(t / S16) * S16;                      // stabs snap to the score's sixteenth grid
let S = {}, WD = {}, DL = {};
const wt = (id, i) => S[id] + Math.max(0, WD[id][i][1]);
const R = Math;

// ───────────── type ─────────────
const hs = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h; };
// cut-paper line of League Gothic; y = visual centre of the caps; o.t0 = slam time (letters stagger by o.stag)
function type(str, size, x, y, col, o = {}) {
  const L = layout(str, size, { track: o.track ?? .03 });
  const x0 = o.align === 'left' ? x : o.align === 'right' ? x - L.width : x - L.width / 2;
  const t = o.t ?? 0, t0 = o.t0;
  drawLine(L, x0, y + size * .37, {
    col, seed: o.seed ?? hs(str), jit: o.jit ?? .7, amp: o.amp ?? 1.4, shA: o.shA ?? .32, gap: o.gap,
    each: (t0 == null && !o.colAt) ? null : (Lt, i) => {
      const e = {};
      if (t0 != null) {
        const st = t0 + i * (o.stag ?? 0);
        if (t < st) return { hide: true };
        const u = seg(t, st, st + (o.dt ?? .1));
        e.s = 1 + (1 - eo(u)) * (o.pop ?? .7); e.dy = (1 - eo(u)) * (o.drop ?? 0);
      }
      if (o.colAt) e.col = o.colAt(i);
      return e;
    },
  });
  return L.width;
}
// small set type (Spartan), for source strips and role lines
function small(str, x, y, size, col, o = {}) {
  g.save(); g.font = `${o.w ?? 700} ${size}px LSpartan`; g.fillStyle = col; g.textAlign = o.align || 'left'; g.textBaseline = 'middle';
  g.letterSpacing = (o.ls ?? 3) + 'px'; g.fillText(str, x, y); const w = g.measureText(str).width; g.restore(); return w;
}
// restrained source strip, bottom left (a strip of paper, slides in)
function source(str, t, t0, t1, dark = false) {
  if (t < t0 || t > t1) return;
  const u = eo(seg(t, t0, t0 + .25));
  g.save(); g.setTransform(1, 0, 0, 1, (1 - u) * -500, 0);
  g.font = '600 22px LSpartan'; g.letterSpacing = '2px'; const w = g.measureText(str).width;
  piece(roughC('src' + str, () => rectP(0, 0, w + 72, 50), 5, .7, 8).map(([a, b]) => [a + 56, b + H - 112]), dark ? C.ink : C.paper, { shA: .25 });
  g.restore();
  g.save(); g.setTransform(1, 0, 0, 1, (1 - u) * -500, 0); small(str, 92, H - 86, 22, dark ? C.paper : C.ink, { w: 600, ls: 2 }); g.restore();
}
function stamp(str, x, y, size, col, t, t0, rot = -.12) {
  if (t < t0) return;
  const u = eo(seg(t, t0, t0 + .09)), s = 1 + (1 - u) * .9;
  const L = layout(str, size, { track: .06 }), w = L.width + size * .5, h = size * 1.05;
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  piece([roughC('stO' + str, () => rectP(-w / 2, -h / 2, w, h), 9, 1.2, 8), roughC('stI' + str, () => rectP(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24), 10, 1.2, 8)], col, { shA: .3 });
  drawLine(L, -L.width / 2, size * .37, { col, seed: hs(str) + 3, jit: .5, amp: 1.2 });
  g.restore();
}

// ───────────── camera (continuous, on ones) ─────────────
let OFF = [0, 0];
function cam(cx = W / 2, cy = H / 2, z = 1, rot = 0) {
  g.setTransform(1, 0, 0, 1, OFF[0], OFF[1]); g.translate(W / 2, H / 2); g.scale(z, z); g.rotate(rot); g.translate(-cx, -cy);
}
const screen = () => g.setTransform(1, 0, 0, 1, OFF[0], OFF[1]);

// ───────────── puppets (own rigs) ─────────────
function limb(len, w0, w1) { const o = []; for (let i = 0; i <= 8; i++) { const a = R.PI + i / 8 * R.PI; o.push([R.cos(a) * w0 / 2, R.sin(a) * w0 / 2 * .9]); } for (let i = 0; i <= 8; i++) { const a = i / 8 * R.PI; o.push([R.cos(a) * w1 / 2, len + R.sin(a) * w1 / 2 * .9]); } return o; }
function part(poly, col, tx, ty, rot) { g.save(); g.translate(tx, ty); g.rotate(rot); piece(poly, col); g.restore(); }
const P = (k, fn, sd, amp = 1.1, st = 8) => roughC(k, fn, sd, amp, st);
// a walking figure in profile (facing +x). ph = walk phase (cycles); o.cap = mortarboard, o.case = briefcase, o.stand
function walker(x, y, s, ph, o = {}) {
  let wrist = [0, 0];
  silhouette(() => {
    g.save(); g.translate(x, y); g.scale(s, s);
    const f = ph * R.PI * 2, A = o.stand ? 0 : 1;
    const hip = [0, -96 - 4 * R.abs(R.cos(f)) * A];
    const leg = (q, near) => {
      const th = .42 * R.sin(q) * A, kn = (.15 + .85 * R.max(0, R.sin(q + 1.9))) * A + (1 - A) * .04;
      const knee = [hip[0] + R.sin(th) * 50, hip[1] + R.cos(th) * 50], sa = th - kn;
      const ank = [knee[0] + R.sin(sa) * 46, knee[1] + R.cos(sa) * 46];
      part(P('wTh', () => limb(50, 22, 15), 3), C.ink, hip[0], hip[1], -th);
      part(P('wSh', () => limb(46, 15, 11), 4), C.ink, knee[0], knee[1], -sa);
      part(P('wFt', () => [[-6, -5], [-7, 6], [24, 7], [27, 3], [18, -4]], 5, .6, 5), C.ink, ank[0], ank[1], 0);
      if (near) slit(knee[0], knee[1], -sa, 16);
    };
    const arm = (q, near) => {
      const sh = [4, -150 - 4 * R.abs(R.cos(f)) * A], a = -.5 * R.sin(q) * A + (o.case && near ? -.05 : 0), el = .35 + .2 * R.max(0, -R.sin(q)) * A;
      const elb = [sh[0] + R.sin(a) * 34, sh[1] + R.cos(a) * 34], fa = a + el;
      const wr = [elb[0] + R.sin(fa) * 32, elb[1] + R.cos(fa) * 32];
      part(P('wUa', () => limb(34, 15, 12), 6), C.ink, sh[0], sh[1], -a);
      part(P('wFa', () => limb(32, 12, 10), 7), C.ink, elb[0], elb[1], -fa);
      if (near) { slit(elb[0], elb[1], -fa, 12); wrist = wr; }
      return wr;
    };
    arm(f + R.PI, false); leg(f + R.PI, false);
    // coat + head
    piece(P('wBody', () => smooth([[-17, -88], [-15, -126], [-18, -150], [-8, -160], [14, -160], [22, -148], [20, -118], [18, -86], [4, -80]], 1), 8), C.ink);
    piece(P('wHead', () => smooth([[-12, -160], [-15, -176], [-6, -192], [10, -192], [17, -182], [18, -176], [23, -170], [17, -167], [16, -160], [4, -156]], 1), 9, .8, 5), C.ink);
    if (o.cap) { piece(P('wCap', () => [[-26, -196], [2, -202], [30, -196], [2, -190]], 10, .5, 5), C.ink); piece(P('wCapB', () => [[-10, -195], [-10, -186], [12, -186], [12, -195]], 11, .4, 5), C.ink); }
    leg(f, true);
    const wr = arm(f, true);
    if (o.case) part(P('wCase', () => [[-14, 2], [14, 2], [14, 24], [-14, 24]], 12, .6, 5), C.ink, wr[0], wr[1] + 2, 0);
    g.restore();
  });
  return [x + wrist[0] * s, y + wrist[1] * s];
}
// tiny crowd member: two cached stride frames, drawn straight onto the board
function tiny(x, y, s, frame, col, o = {}) {
  const k = frame & 1;
  const poly = P('tinyH', () => circP(0, -50, 9, 14), 21, .5, 4);
  const bod = P('tinyB' + k, () => k ? [[-11, -39], [11, -39], [9, -15], [14, 0], [6, 0], [0, -10], [-6, 0], [-14, 0], [-9, -15]] : [[-11, -39], [11, -39], [9, -15], [6, 0], [1, 0], [0, -8], [-1, 0], [-6, 0], [-9, -15]], 22, .5, 4);
  g.save(); g.translate(x, y); g.scale(s, s);
  if (o.cap) piece(P('tinyCap', () => [[-14, -60], [0, -64], [14, -60], [0, -56]], 23, .3, 4), col, { gap: o.gap ?? 1.2, shadow: false });
  const po = { gap: o.gap ?? 1.2, shadow: o.shadow ?? false, gapCol: o.gapCol };
  piece([poly], col, po);
  piece([bod], col, po);
  g.restore();
}
// the founder: a bust in profile facing left, bob haircut; one accent (the rosette) is added by the scene
function founder(x, y, s) {
  silhouette(() => {
    g.save(); g.translate(x, y); g.scale(-s, s);
    piece(P('fBlz', () => smooth([[-250, 30], [-235, -110], [-150, -170], [-55, -190], [40, -188], [120, -165], [190, -110], [215, 30]], 1), 31, 1.4, 10), C.ink);
    piece(P('fNeck', () => [[-40, -150], [-44, -230], [30, -230], [36, -160]], 32, .8, 8), C.ink);
    piece(P('fFace', () => smooth([[-60, -240], [-104, -300], [-112, -360], [-90, -428], [-30, -462], [30, -458], [74, -428], [96, -386], [100, -358], [118, -318], [124, -306], [104, -300], [106, -288], [98, -281], [103, -272], [93, -262], [90, -246], [66, -228], [36, -216], [20, -200], [-30, -200]], 1), 33, .9, 6), C.ink);
    piece(P('fHair', () => smooth([[-136, -300], [-128, -400], [-80, -468], [0, -486], [62, -470], [98, -430], [104, -392], [72, -404], [34, -414], [-4, -398], [-24, -360], [-34, -300], [-58, -238], [-104, -228], [-140, -250]], 1), 34, 1.2, 8), C.ink, { cut: 1.6 });
    // collar V in paper
    piece(P('fCol', () => [[18, -186], [62, -176], [30, -110]], 35, .6, 6), C.paper, { gap: 0, shadow: false });
    g.restore();
  });
}
function rosette(x, y, r, rot = 0, col = C.mus) {
  g.save(); g.translate(x, y); g.rotate(rot);
  // ribbon tails
  piece(P('rsT1', () => [[-.35, .2], [-.05, .3], [-.25, 1.25], [-.42, 1.05], [-.6, 1.18]].map(([a, b]) => [a * 100, b * 100]), 41, .8, 6).map(([a, b]) => [a * r / 100, b * r / 100]), C.red);
  piece(P('rsT2', () => [[.35, .2], [.05, .3], [.25, 1.25], [.42, 1.05], [.6, 1.18]].map(([a, b]) => [a * 100, b * 100]), 42, .8, 6).map(([a, b]) => [a * r / 100, b * r / 100]), C.redD);
  const star = P('rsS', () => { const o = []; for (let i = 0; i < 32; i++) { const a = i / 32 * R.PI * 2, rr = i % 2 ? 86 : 100; o.push([R.cos(a) * rr, R.sin(a) * rr]); } return o; }, 43, .8, 6);
  piece(star.map(([a, b]) => [a * r / 100, b * r / 100]), col);
  piece(P('rsC', () => circP(0, 0, 70, 48), 44, .7, 6).map(([a, b]) => [a * r / 100, b * r / 100]), C.paper);
  g.restore();
}
// bank: pediment, frieze with the bank's name in the film's own type, six columns, steps
function bank(x, y, s, col, rise = 1, name = true, nameCol = C.paper) {
  g.save(); g.translate(x, y + (1 - rise) * 700); g.scale(s, s);
  piece(P('bkS1', () => rectP(-330, -40, 660, 40), 51, 1, 10), col);
  piece(P('bkS2', () => rectP(-300, -76, 600, 32), 52, 1, 10), col);
  for (let i = 0; i < 6; i++) piece(P('bkC' + i, () => rectP(-262 + i * 96, -330, 52, 250), 53 + i, .9, 10), col);
  piece(P('bkE', () => rectP(-310, -400, 620, 64), 60, 1, 10), col);
  piece(P('bkP', () => [[-330, -406], [0, -540], [330, -406]], 61, 1.2, 10), col);
  if (name) drawLine(layout('JPMORGAN CHASE', 46, { track: .12 }), -layout('JPMORGAN CHASE', 46, { track: .12 }).width / 2, -350, { col: nameCol, seed: 62, jit: .4, amp: 1, shadow: false });
  g.restore();
}
function card(x, y, w, h, col, seed) { piece(P('card' + seed + w + h, () => rectP(-w / 2, -h / 2, w, h), seed, 1.2, 9).map(([a, b]) => [a + x, b + y]), col); }
// product icons (black on mustard)
const ICON = {
  home: () => [[[-46, 8], [0, -36], [46, 8], [46, 44], [-46, 44]], [[-11, 44], [-11, 14], [11, 14], [11, 44]]],
  card: () => [rectP(-58, -36, 116, 72), rectP(-58, -22, 116, 13)],
  chart: () => [rectP(-50, 10, 24, 34), rectP(-14, -10, 24, 54), rectP(22, -34, 24, 78)],
  sun: () => [[...circP(0, 14, 40, 30).filter(p => p[1] <= 16)], rectP(-60, 20, 120, 12)],
};
function icon(k, x, y, s = 1) {
  const polys = ICON[k]().map((p, i) => roughC('ic' + k + i, () => p, 70 + i, .7, 6));
  g.save(); g.translate(x, y); g.scale(s, s);
  if (k === 'home' || k === 'card') piece(polys, C.ink); else polys.forEach(p => piece(p, C.ink, { gap: 0, shadow: false }));
  g.restore();
}
// diagonal grid of cut paper bands (30°)
function diagBands(col, gap = 150, w = 60, shift = 0, a = -R.PI / 6) {
  g.save(); g.translate(W / 2, H / 2); g.rotate(a);
  const o = ((shift % gap) + gap) % gap;
  for (let x = -1800 - gap + o; x < 1800 + gap; x += gap) piece(roughC('band' + w, () => rectP(0, -1400, w, 2800), 80, 1.4, 14).map(([p, q2]) => [p + x, q2]), col, { shA: .18 });
  g.restore();
}

// ═══════════ shots ═══════════
const SH = []; const EVS = []; const STABS = [];
const ev = (t, type, o = {}) => EVS.push({ t: +t.toFixed(3), type, ...o });
const stab = (t, chord = 'Em7', v = .85, name = '') => { STABS.push({ t: +t.toFixed(3), chord, v, name }); return t; };

function build() {
  const dur = S.a09 + DL.a09 + 1.4;
  // ── 1 · hook: 4,250,000 claimed users (frame 1 is readable) ──
  const tUsers = q(wt('c01', 9)), tReal = q(wt('c01', 10)), t300 = q(wt('c01', 15)), tRows = q(S.c02), tCust = wt('c03', 1), tNot = q(wt('c03', 3));
  stab(0, 'Em7', .95, 'open'); stab(tUsers, 'C7s11', .8, 'claimed'); ev(tUsers, 'stamp');
  const crowd = Array.from({ length: 34 }, (_, i) => ({ x: -200 + i * 62 + hash(i) * 20, y: 930 + (i % 2) * 22, s: .95 + hash(i + 3) * .15, ph: hash(i * 7) }));
  function drawHook(T) {
    clear(C.paper); const tt = tw(T);
    cam(W / 2, H / 2, 1 + .05 * seg(T, 0, tReal));
    diagBands(C.paperD, 190, 70);
    small('AS REPRESENTED TO JPMORGAN CHASE', 960, 210, 34, C.ink, { align: 'center', ls: 6 });
    type('4,250,000', 430, 960, 520, C.red, { seed: 11, track: .02 });
    type('USERS', 120, 960, 800, C.ink, { seed: 12, track: .12 });
    // the claimed users march through, on twos
    for (const c of crowd) tiny(c.x + tt * 70, c.y - 0, c.s * 1.25, R.floor(tt * 6 + c.ph * 2), C.ink);
    stamp('CLAIMED', 1500, 330, 92, C.red, T, tUsers, -.16);
  }
  SH.push({ t0: 0, t1: tReal, draw: T => { drawHook(T); source('CLAIMED VS. ACTUAL USERS · U.S. ATTORNEY, SDNY', T, .2, 99); } });
  // ── 2 · in reality: a scissor cut along 30°, halves fly apart, 300,000 in mustard; stop-time ──
  stab(tReal, 'B7s9', .55, 'cut'); ev(tReal, 'scissor'); ev(tReal + .06, 'paper_whoosh');
  stab(t300, 'Fm6', 1, 'freeze'); ev(t300, 'card_slap', { g: 1 }); ev(t300, 'freeze', { d: tRows - t300 });
  const real = Array.from({ length: 3 }, (_, i) => ({ x: 560 + i * 90, ph: i * .3 }));
  SH.push({ t0: tReal, t1: tRows, draw: T => {
    const Tf = R.min(T, t300 + .32);                          // stop-time: everything holds from the stab
    clear(C.ink); cam(W / 2, H / 2, 1 + .03 * seg(Tf, tReal, t300));
    diagBands('#231e1a', 190, 70);
    small('IN REALITY', 960, 230, 34, C.paper, { align: 'center', ls: 8 });
    type('300,000', 430, 960, 540, C.mus, { seed: 21, t: Tf, t0: t300, stag: .025, dt: .08, pop: .5 });
    const tt = tw(Tf);
    for (const r of real) tiny(r.x + (tt - tReal) * 70 + 300, 930, 1.25, R.floor(tt * 6 + r.ph * 2), C.mus, { gapCol: C.ink });
    // the cut: two halves of the hook frame slide apart along the normal
    const u = ei(seg(T, tReal, tReal + .34));
    if (u < 1) {
      const a = -R.PI / 6, dx = R.cos(a), dy = R.sin(a), nx = -dy, ny = dx, cx = 960, cy = 560, big = 3000;
      for (const sd of [-1, 1]) {
        g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath();
        g.moveTo(cx - dx * big, cy - dy * big); g.lineTo(cx + dx * big, cy + dy * big);
        g.lineTo(cx + dx * big + nx * big * sd, cy + dy * big + ny * big * sd); g.lineTo(cx - dx * big + nx * big * sd, cy - dy * big + ny * big * sd); g.closePath(); g.clip();
        OFF = [nx * sd * u * 1250, ny * sd * u * 1250];
        drawHook(tReal);
        OFF = [0, 0]; g.restore();
      }
      if (u < .05) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.strokeStyle = C.ink; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - dx * big, cy - dy * big); g.lineTo(cx + dx * big, cy + dy * big); g.stroke(); g.restore(); }
    }
    if (T >= t300 && T < t300 + 1 / 24) { screen(); g.fillStyle = 'rgba(239,228,201,.55)'; g.fillRect(0, 0, W, H); }
    source('FRANK HAD FEWER THAN 300,000 USERS · U.S. ATTORNEY, SDNY', T, t300 + .1, 99);
  } });
  // ── 3 · the rows existed / the customers did not (illustrative ledger) ──
  stab(tRows, 'Em7', .55, 'rows'); stab(tNot, 'C7s11', .8, 'not');
  const ROWS = 7;
  for (let r = 0; r < ROWS; r++) { ev(tRows - .12 + r * .07, 'paper_slide', { g: .45 }); ev(tCust + .15 + r * .1, 'snip', { g: .6 }); }
  SH.push({ t0: tRows, t1: S.a01, draw: T => {
    clear(C.ink); cam(W / 2, H / 2, 1 + .03 * seg(T, tRows, S.a01));
    type('THE ROWS EXISTED.', 112, 120, 150, C.paper, { align: 'left', seed: 31, t: T, t0: tRows - .05, stag: .018, pop: .4 });
    if (T > tCust - .1) type('THE CUSTOMERS DID NOT.', 112, 1800, 150, C.red, { align: 'right', seed: 32, t: T, t0: tCust - .1, stag: .018, pop: .4 });
    const tt = tw(T);
    for (let r = 0; r < ROWS; r++) {
      const ta = tRows - .12 + r * .07, u = eo(seg(tt, ta, ta + .3)); if (tt < ta) continue;
      const y = 270 + r * 95, x = 120 + (1 - u) * 1900;
      g.save(); g.translate(x, y);
      // row strip with a cut-out window for the customer
      const sn = tCust + .15 + r * .1, cut = tt >= sn;
      piece([roughC('row' + r, () => rectP(0, 0, 1680, 84), 100 + r, 1.1, 10)].concat(cut ? [roughC('rowH', () => rectP(26, 10, 64, 64), 120, .8, 6)] : []), C.paper);
      small(String(1000 + r * 613 + R.floor(hash(r) * 400)).padStart(7, '0'), 130, 42, 30, C.inkL, { ls: 2, w: 600 });
      for (let k = 0; k < 4; k++) piece(roughC('bar' + r + k, () => rectP(320 + k * 340, 30, 120 + hash(r * 4 + k) * 170, 24), 130 + r * 4 + k, .6, 8), k === 3 ? C.musD : C.paperD, { gap: 0, shadow: false });
      if (!cut) tiny(58, 72, .95, 0, C.ink);
      else { const f = seg(tt, sn, sn + .5); if (f < 1) { g.save(); g.translate(58, 72 + ei(f) * 400); g.rotate(f * 1.4); tiny(0, 0, .95, 0, C.ink, { shadow: true }); g.restore(); } }
      g.restore();
    }
    small('ILLUSTRATIVE', 1800, 1030, 20, C.mus, { align: 'right', ls: 4 });
    source('SYNTHETIC DATA SET DESCRIBED BY SDNY · ILLUSTRATIVE', T, tRows + .3, 99, false);
  } });
  // ── 4 · September 2021: the bank spends $175 million ──
  const t2021 = q(wt('a01', 2)), tBank = q(wt('a01', 3)), t175 = q(wt('a01', 7)), tAcq = q(wt('a01', 9)), tStud = wt('a01', 14);
  stab(q(S.a01), 'Em7', .6, 'sept'); stab(t2021, 'B7s9', .7, '2021'); stab(tBank, 'Em69', .8, 'bank'); stab(t175, 'C7s11', .95, '175'); stab(tAcq, 'Em7', .6, 'frank card');
  ev(tBank, 'paper_slide'); ev(tAcq - .2, 'paper_whoosh', { g: .5 });
  SH.push({ t0: S.a01, t1: tBank, draw: T => {
    clear(C.red); cam(W / 2, H / 2, 1.04 - .04 * seg(T, S.a01, tBank));
    diagBands(C.redD, 220, 90, -tw(T) * 60);
    type('SEPTEMBER', 260, 960 + (1 - eo(seg(T, S.a01, S.a01 + .3))) * 1500, 440, C.paper, { seed: 41 });
    type('2021', 260, 960 - (1 - eo(seg(T, t2021 - .25, t2021))) * 1500, 720, C.ink, { seed: 42 });
  } });
  const studs = Array.from({ length: 9 }, (_, i) => ({ d: i * .22, ph: i * .37 }));
  SH.push({ t0: tBank, t1: S.a03, draw: T => {
    clear(C.paper); const tt = tw(T);
    cam(W / 2, H / 2, 1 + .04 * seg(T, tBank, S.a03));
    diagBands(C.paperD, 190, 70, tt * 30);
    bank(620, 680, 1.0, C.ink, eo(seg(tt, tBank, tBank + .35)), true);
    small("THE BANK · AMERICA'S LARGEST", 620, 735, 26, C.red, { align: 'center', ls: 5 });
    type('$175,000,000', 190, 1080, 870, C.red, { seed: 43, t: T, t0: t175, stag: .03, dt: .08, pop: .6 });
    if (T > tAcq - .2) {
      const u = eo(seg(tt, tAcq - .2, tAcq + .05));
      g.save(); g.translate(1460 + (1 - u) * 800, 420); g.rotate(-.05);
      card(0, 0, 420, 270, C.mus, 47);
      type('FRANK', 140, 0, -30, C.ink, { seed: 48 });
      small('STUDENT FINANCIAL AID', 0, 80, 22, C.ink, { align: 'center', ls: 3 });
      g.restore();
      // students walk up to the card (on twos)
      for (const s of studs) { const st = tStud + s.d; if (tt < st) continue; const x = 1980 - (tt - st) * 260; if (x < 1520) continue; tiny(x, 660, 1.1, R.floor(tt * 6 + s.ph * 2), C.ink, { cap: true }); }
    }
    source('JPMORGAN CHASE BOUGHT FRANK FOR $175M, SEPT 2021 · SDNY', T, tBank + .4, 99);
  } });
  // ── 5 · Frank: iris on the name, the founder, millions of purported customers, the credential ──
  const tFrank = q(wt('a03', 3)), tFdr = q(wt('a03', 5)), tStory = wt('a03', 14), tMil = q(wt('a03', 17)), tCred = q(wt('a03', 23));
  stab(tFrank, 'Em69', .85, 'frank'); stab(tFdr, 'B7s9', .8, 'founder'); stab(tMil, 'Em7', .6, 'millions'); stab(tCred, 'C7s11', .75, 'credential');
  ev(tFrank, 'iris'); ev(tFdr, 'paper_slide'); ev(tCred - .25, 'paper_whoosh', { g: .5 }); ev(tCred, 'card_slap', { g: .8 });
  SH.push({ t0: S.a03, t1: tFdr, draw: T => {
    clear(C.ink); cam(W / 2, H / 2, 1 + .03 * seg(T, S.a03, tFdr));
    small('IT WAS CALLED', 960, 200, 32, C.paper, { align: 'center', ls: 8 });
    const r = 470 * back(seg(tw(T), tFrank - .12, tFrank + .2), 1.4);
    if (r > 2) { piece(circP(960, 580, r, 72), C.mus, { shA: .35 }); if (T >= tFrank) type('FRANK', 360, 960, 580, C.ink, { seed: 51 }); }
  } });
  const purported = [];
  for (let r = 0; r < 6; r++) for (let c = 0; c < 26; c++) purported.push({ x: 60 + c * 72 + (r % 2) * 36, y: 210 + r * 125, d: hash(r * 26 + c) * 1.1 });
  SH.push({ t0: tFdr, t1: S.a04, draw: T => {
    clear(C.paper); const tt = tw(T);
    cam(W / 2, H / 2, 1 + .05 * seg(T, tFdr, S.a04));
    for (const p of purported) { if (p.x < 780 && p.y < 640) continue; if (tt < tMil + p.d) continue; const u = eo(seg(tt, tMil + p.d, tMil + p.d + .12)); tiny(p.x, p.y, 1.05 * u, 0, C.red, { gap: 1 }); }
    piece(circP(1250, 520, 400, 80), C.red, { shA: .35 });
    founder(1290, 1000, 1.25 * (1 + .02 * eo(seg(tt, tFdr, tFdr + .2))));
    if (T > tCred - .25) { const u = back(seg(tt, tCred - .25, tCred), 1.5); rosette(1130, 870 - (1 - u) * 600, 48, .2); }
    type('THE FOUNDER', 170, 120, 300, C.ink, { align: 'left', seed: 52, t: T, t0: tFdr, stag: .02, pop: .4 });
    if (T > tStory) small('A COMPELLING PERSONAL STORY', 124, 430, 30, C.ink, { ls: 5 });
    if (T > tMil) small('MILLIONS OF PURPORTED CUSTOMERS', 124, 490, 30, C.red, { ls: 5 });
    if (T > tCred) small('A PARTICULARLY USEFUL CREDENTIAL', 124, 550, 30, C.musD, { ls: 5 });
    source('CHARLIE JAVICE, FOUNDER OF FRANK', T, tFdr + .3, 99);
  } });
  // ── 30 under 30: the rosette close-up, one word per stab ──
  const w30a = q(wt('a04', 1)), wUnd = q(wt('a04', 2)), w30b = q(wt('a04', 3));
  stab(q(S.a04), 'Em7', .6, 'forbes'); stab(w30a, 'B7s9', .7, '30'); stab(wUnd, 'C7s11', .65, 'under'); stab(w30b, 'Em69', .9, '30b');
  SH.push({ t0: S.a04, t1: S.a05, draw: T => {
    clear(C.ink); cam(W / 2, H / 2, 1 + .04 * seg(T, S.a04, S.a05));
    diagBands('#231e1a', 190, 70);
    rosette(960, 540, 300, 0);
    type('FORBES', 56, 960, 395, C.red, { seed: 61, track: .2, t: T, t0: q(S.a04), stag: .02 });
    type('30', 130, 960, 490, C.ink, { seed: 62, t: T, t0: w30a, stag: .03 });
    type('UNDER', 90, 960, 590, C.ink, { seed: 63, track: .1, t: T, t0: wUnd, stag: .02 });
    type('30', 130, 960, 690, C.ink, { seed: 64, t: T, t0: w30b, stag: .03 });
    source('FORBES 30 UNDER 30 HONOREE · AWARD SET IN THE FILM\'S OWN TYPE', T, S.a04 + .3, 99);
  } });
  // ── 6 · for JPMorgan Chase the acquisition made sense ──
  const tAcq2 = wt('a05', 6), tSense = q(wt('a05', 8));
  stab(q(S.a05), 'Em7', .6, 'jpm'); stab(tSense, 'Em69', .85, 'sense'); ev(tAcq2, 'paper_slide'); ev(tSense, 'stamp');
  SH.push({ t0: S.a05, t1: S.a06, draw: T => {
    const tt = tw(T); clear(C.mus); cam(W / 2, H / 2, 1);
    const u = eio(seg(tt, tAcq2, tSense));
    // red diagonal half with the bank, closing on the card
    const sx = 1050 + u * 500;
    piece(rough([[-100, -60], [sx + 300, -60], [sx - 340, H + 60], [-100, H + 60]], 71, 1.6, 14), C.red, { shA: .35 });
    bank(560 + u * 260, 820, .95, C.paper, 1, true, C.red);
    g.save(); g.translate(1520 + u * 40, 560); g.rotate(-.05 + u * .05); card(0, 0, 360, 230, C.paper, 72); type('FRANK', 120, 0, -20, C.ink, { seed: 73 }); small('STUDENTS', 0, 70, 22, C.ink, { align: 'center', ls: 4 }); g.restore();
    small('FOR THE BANK', 120, 120, 34, C.paper, { ls: 7 });
    stamp('IT MADE SENSE', 1420, 860, 84, C.ink, T, tSense, -.1);
  } });
  // ── 7 · the forty-year walk: student → professional, products drop in, a red thread from the bank ──
  const tW0 = S.a06, tPro = q(wt('a06', 4)), tEnd = S.a08, V = 320;
  const prods = [['home', 'MORTGAGE', q(wt('a06', 7))], ['card', 'CREDIT CARD', q(wt('a06', 8))], ['chart', 'INVESTMENTS', q(wt('a06', 10))], ['sun', 'RETIREMENT', q(wt('a06', 13))]];
  const tTie = wt('a07', 2), tCheap = wt('a07', 8), tProf = q(wt('a07', 14)), t40 = q(wt('a07', 20));
  stab(q(tW0), 'Em7', .55, 'walk'); stab(tPro, 'B7s9', .75, 'professional'); prods.forEach(p => { ev(p[2], 'card_slap', { g: .6 }); ev(p[2], 'vib', { k: prods.indexOf(p) }); });
  stab(tProf, 'C7s11', .8, 'profitable'); stab(t40, 'Em69', .9, '40 years'); ev(tTie, 'tie'); ev(tPro, 'paper_flip');
  const wx = t => (t - tW0) * V;
  const prodX = prods.map(p => wx(p[2]) + 560);
  for (let t = tW0 + .1; t < tEnd; t += .5 / (V / 330)) ev(t, 'step', { g: .3 });
  SH.push({ t0: tW0, t1: tEnd, draw: T => {
    const tt = tw(T); clear(C.paper);
    const x = wx(T), cx = x + 260;
    // parallax diagonal bands
    screen(); diagBands(C.paperD, 190, 70, -x * .5);
    cam(cx, H / 2, 1);
    // ground strip
    piece(roughC('ground', () => rectP(-400, 830, 6400, 300), 90, 1.6, 16), C.ink);
    // product signposts
    prods.forEach(([ic, name, tp], i) => {
      if (tt < tp - .2) return;
      const u = back(seg(tt, tp - .2, tp), 1.3), px = prodX[i], top = 300 + (i % 2) * 230;
      piece(roughC('post' + i, () => rectP(-7, 0, 14, 600), 91 + i, .6, 10).map(([a, b]) => [a + px, b + top + (1 - u) * -700]), C.ink);
      g.save(); g.translate(px, top - 40 + (1 - u) * -700); g.rotate((hash(i) - .5) * .12);
      card(0, 0, 230, 170, C.mus, 92 + i); icon(ic, 0, -24, .8); type(name, 38, 0, 56, C.ink, { seed: 95 + i, track: .06 });
      g.restore();
    });
    const pro = tt >= tPro;
    const wrist = walker(wx(tt), 832, 2.1, wx(tt) / 300, { cap: !pro, case: pro });
    // the cap flips away at "professionals"
    if (pro && tt < tPro + .6) { const f = seg(tt, tPro, tPro + .6); g.save(); g.translate(wx(tt) + 10 + f * 180, 832 - 410 - R.sin(f * R.PI) * 220 + f * 300); g.rotate(f * 6); piece(P('capF', () => [[-55, -6], [0, -18], [55, -6], [0, 6]], 96, .6, 5), C.ink); g.restore(); }
    // screen-space overlays: year counter, the bank up in the corner and its thread
    screen();
    const yu = eio(seg(tt, tW0 + .3, t40)), yr = 2021 + R.round(40 * yu);
    small('YEAR', 1800, 120, 24, C.ink, { align: 'right', ls: 6 });
    type(String(yr), 170, 1800, 230, yr === 2061 ? C.red : C.ink, { align: 'right', seed: 97 });
    if (T > tTie - .3) {
      bank(190, 250, .26, C.red, 1, false);
      const u = eo(seg(tt, tTie - .3, tTie + .2)), wsx = wrist[0] - cx + W / 2, wsy = wrist[1];
      const ex = lerp(190, wsx, u), ey = lerp(270, wsy, u);
      g.save(); g.strokeStyle = C.red; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(190, 270); g.quadraticCurveTo((190 + ex) / 2, R.max(270, ey) + 60, ex, ey); g.stroke(); g.restore();
      if (T > tCheap) {
        const grow = 1 + 1.5 * back(seg(tt, tProf - .15, tProf + .1), 1.4), mx = (190 + ex) / 2, my = (270 + ey) / 2 + 30;
        g.save(); g.translate(mx, my); g.scale(grow, grow); g.rotate(.12);
        piece(roughC('tag', () => [[-46, -24], [30, -24], [50, 0], [30, 24], [-46, 24]], 98, .7, 6), tt >= tProf ? C.mus : C.paper);
        type(tt >= tProf ? '$$$' : '$', 40, -6, 0, C.ink, { seed: 99 });
        g.restore();
      }
    }
    small(pro ? 'THE PROFESSIONAL' : 'THE STUDENT', 120, 935, 28, C.mus, { ls: 6 });
    if (T > tCheap) small(tt >= tProf ? 'ENORMOUSLY PROFITABLE' : 'INEXPENSIVE TODAY', 120, 985, 28, C.paper, { ls: 6 });
  } });
  // ── 8 · the discrepancy: the crowd, then about four million of them are cut out ──
  const tDisc = q(wt('a08', 5)), tNum = wt('a08', 8), t4m = q(wt('a09', 1)), tMill = wt('a09', 2);
  stab(q(S.a08), 'Em7', .5, 'crowd'); stab(t4m, 'Fm6', 1, '4 million'); stab(q(wt('a09', 4)) + BEAT, 'Em69', .7, 'button');
  ev(tDisc, 'paper_flip'); ev(t4m, 'snip_mass'); ev(t4m, 'card_slap', { g: 1 });
  const C2 = [];
  for (let r = 0; r < 7; r++) for (let c = 0; c < 30; c++) C2.push({ r, c, real: hash(r * 31 + c * 7.7) < .07 });
  SH.push({ t0: S.a08, t1: dur + 1, draw: T => {
    const tt = tw(T); clear(C.paper);
    cam(W / 2, H / 2, 1 + .06 * seg(T, S.a08, dur));
    const cutU = seg(tt, t4m, t4m + .5);
    for (const p of C2) {
      const x = ((p.c * 70 + p.r * 35 + (tt - S.a08) * 55) % 2200) - 140, y = 330 + p.r * 100 + x * -.12;
      const thr = hash(p.r * 13 + p.c) * .9, fake = !p.real && cutU > thr;
      let fx = x, fy = y, rot = 0;
      if (fake) { const td = t4m + .35 + thr * .6, f = seg(tt, td, td + .45); if (f >= 1) continue; fy += ei(f) * 700; rot = f * (hash(p.c) - .5) * 4; }
      g.save(); g.translate(fx, fy); g.rotate(rot);
      tiny(0, 0, 1.15, R.floor(tt * 6 + p.c * .7), fake ? C.red : C.ink, { gap: 1.2, shadow: fake });
      g.restore();
    }
    // headline strip
    piece(roughC('hl', () => rectP(-40, 50, 2000, 170), 110, 1.4, 14), C.ink);
    if (tt < t4m) {
      small('A SLIGHT DISCREPANCY', 960, 100, 34, C.paper, { align: 'center', ls: 8 });
      if (T > tNum) type('IN THE NUMBER OF CUSTOMERS', 70, 960, 165, C.mus, { seed: 111, t: T, t0: tNum, stag: .012, pop: .3 });
    } else type('ABOUT 4,000,000 OF THEM', 120, 960, 140, C.red, { seed: 112, t: T, t0: t4m, stag: .022, pop: .5 });
    if (T > t4m + .3) { piece(roughC('lg', () => rectP(0, 0, 720, 60), 113, .8, 8).map(([a, b]) => [a + 1140, b + 950]), C.ink); small('RED = CLAIMED BUT NOT REAL · ABOUT 93%', 1170, 980, 22, C.paper, { ls: 3 }); }
    source('CLAIMED 4.25M · ACTUAL < 300,000 · SDNY', T, S.a08 + .3, 99);
  } });
  ev(0, 'meta', { S, stabs: STABS, beat: BEAT });
  window.DUR = dur;
  window.EV = EVS.sort((a, b) => a.t - b.t);
}

function renderFilm(t) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; OFF = [0, 0];
  let sh = SH[0]; for (const s of SH) if (t >= s.t0) sh = s;
  sh.draw(t);
  g.setTransform(1, 0, 0, 1, 0, 0);
  paperFinish();
}

await Promise.all(['400 40px LGothic', '600 40px LSpartan', '700 40px LSpartan'].map(f => document.fonts.load(f)));
await loadFonts();
const [s, w, d] = await Promise.all(['act1_starts.json', 'voice/words.json', 'voice/dur.json'].map(f => fetch(f).then(r => r.json())));
S = s; WD = w; DL = d; build();
window.render = t => renderFilm(t);
window.READY = true;
