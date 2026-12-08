// ENSH*TTIFICATION — The Enshittification of Forbes · first minute (cold open + a01–a09) in the 60s Spy Title Sequence style.
// Engine (paper.js, glyph.js, chars.js) adapted from Lemo-Opuscar's spy-titles demo (MIT). Story, shots and timing are this film's own.
// Every time comes from cues.json (measured on the approved narration). Puppets on twos, camera and slides on ones.
import { g, C, clear, paperFinish, piece, rough, roughC, rectP, circP, smooth, S, W, H, silhouette } from './paper.js';
import { loadFonts, layout, drawLine } from './glyph.js';
import { agentSide, walkPose, AGENT_POSE } from './chars.js';
import { clamp, lerp, seg, ss, eo, eio, hash } from './lib.js';

const Q = new URLSearchParams(location.search);
await Promise.all(['400 40px LGothic', '600 40px LSpartan', '700 40px LSpartan'].map(f => document.fonts.load(f)));
await loadFonts();
const K = await (await fetch('cues.json')).json();
const DUR = K.end;
const PI = Math.PI, DIAG = -PI / 6;                         // the film's one diagonal: 30°

// ───────── helpers ─────────
let OX = 0, OY = 0;                                          // screen offset (used while a shot is being shattered)
function cam(cx = 960, cy = 540, z = 1, r = 0) {
  const c = Math.cos(r) * z, s = Math.sin(r) * z;
  g.setTransform(c, s, -s, c, W / 2 - (c * cx - s * cy) + OX, H / 2 - (s * cx + c * cy) + OY);
}
const tw = t => Math.floor(t * 12 + 1e-6) / 12;              // puppets on twos
const pop = (t, t0, d = .09) => t < t0 ? 0 : t > t0 + d ? 1 : eo((t - t0) / d);
const LAY = new Map();
function lay(str, size, track = .02) { const k = str + '|' + size + '|' + track; let l = LAY.get(k); if (!l) { l = layout(str, size, { track }); LAY.set(k, l); } return l; }
// a credit line: mode 'slap' = letters land one by one (16ths at 132 BPM unless step given); 'slide' = the whole line slides in along its baseline and stops dead
function credit(str, x, y, size, col, t, t0, o = {}) {
  const L = lay(str, size, o.track ?? .02);
  const cx = o.center ? x - L.width / 2 : o.right ? x - L.width : x;
  if (t < t0 && o.mode !== 'none') return L;
  const step = o.step ?? (60 / 132 / 4);
  let dx = 0;
  if (o.mode === 'slide') dx = (1 - eo(seg(t, t0, t0 + (o.dur ?? .2)))) * (o.from ?? 900);
  drawLine(L, cx + dx, y, {
    col, seed: o.seed ?? (str.length * 7 + size), jit: o.jit ?? 1, gap: o.gap, shadow: o.shadow,
    each: (Lt, i) => {
      const e = { col: o.colOf ? o.colOf(Lt, i) : undefined };
      if (o.mode === 'slap') { const tl = t0 + i * step; if (t < tl) return { hide: true }; const u = pop(t, tl, .07); e.s = lerp(1.25, 1, u); e.dy = -(1 - u) * size * .08; }
      if (o.hideIdx && o.hideIdx(Lt, i)) return { hide: true };
      if (o.each) Object.assign(e, o.each(Lt, i));
      return e;
    },
  });
  return L;
}
// a small caption in League Spartan (labels only; the credits are League Gothic)
function cap(s, x, y, col, a = 1, size = 30, align = 'left', track = 4) {
  if (a <= 0) return; g.save(); g.globalAlpha = clamp(a); g.font = `700 ${size}px LSpartan`; g.fillStyle = col; g.textAlign = align; g.letterSpacing = track + 'px'; g.fillText(s, x, y); g.restore();
}
// cut-paper strip with a caption on it (illustrative tags, labels)
function tag(s, x, y, bg, fg, a = 1, size = 24, rot = -.015) {
  if (a <= 0) return;
  g.save(); g.font = `700 ${size}px LSpartan`; g.letterSpacing = '3px'; const w = g.measureText(s).width + size * 1.2, h = size * 1.55;
  g.translate(x, y); g.rotate(rot); g.globalAlpha = clamp(a);
  piece(roughC('tag' + s + size, () => [[0, 0], [w, -2], [w + 6, h / 2], [w, h], [0, h + 1], [-5, h / 2]], s.length, 1, 8), bg, { gap: 0 });
  g.fillStyle = fg; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(s, size * .6, h / 2 + 2); g.restore();
}
// people (all profile cut-outs). The founder's red scarf is the film's one hot accent on a person; customers carry teal.
const POSE = AGENT_POSE;
const walkA = (p, o = {}) => ({ ...walkPose(p, o), tie: o.tie ?? .2, tph: p * PI * 2 });
const runA = p => ({ ...walkPose(p, { lean: .2 }), thF: .1 + .7 * Math.sin(p * PI * 2), thB: .1 - .7 * Math.sin(p * PI * 2), tie: .7, tph: p * PI * 4, shF: .2 - .9 * Math.sin(p * PI * 2), shB: .2 + .9 * Math.sin(p * PI * 2), elF: 1.3, elB: 1.3 });
const banker = (x, y, s, pose, o = {}) => agentSide(x, y, s, pose, { hat: 'fedora', tieCol: C.paper, prop: o.prop ?? 'case', ...o });
const student = (x, y, s, pose, o = {}) => agentSide(x, y, s, pose, { hat: 'mortar', tieCol: C.teal, prop: o.prop ?? 'form', ...o });
const pro = (x, y, s, pose, o = {}) => agentSide(x, y, s, pose, { hat: 'fedora', tieCol: C.teal, prop: 'case', ...o });
const founder = (x, y, s, pose, o = {}) => agentSide(x, y, s, pose, { hat: 'bob', tieCol: C.red, ...o });

// tiny pictogram customer (crowds; one piece + a teal scarf). y = feet
function mini(x, y, s, col, acc, seed = 0, a = 1) {
  if (a <= 0) return;
  g.save(); g.translate(x, y); g.scale(s, s);
  if (a < 1) g.globalAlpha = a;
  const body = roughC('miniB' + (seed % 5), () => smooth([[-12, -54], [12, -54], [16, -26], [12, -24], [11, 0], [2, 0], [0, -20], [-2, 0], [-11, 0], [-12, -24], [-16, -26]], 1), seed % 5 + 300, 1.1, 6);
  piece([body, rough(circP(0, -68, 11, 16), seed % 5 + 310, .8, 5)], col, { shadow: false, gap: 1.6 });
  if (acc) piece([[-9, -56], [10, -56], [6, -46], [-1, -38], [-6, -48]], acc, { gap: 0, shadow: false });
  g.restore();
}
// shatter: the previous shot, frozen, sliced into strips parallel to the diagonal; the strips slide off alternately along it
function shatter(drawPrev, tPrev, u, n = 9) {
  if (u >= 1) return;
  const d = [Math.cos(DIAG), Math.sin(DIAG)], nr = [-d[1], d[0]], L = 2400;
  for (let k = 0; k < n; k++) {
    const o0 = -L / 2 + k * L / n, o1 = o0 + L / n + 1, sgn = k % 2 ? 1 : -1;
    const m = eio(clamp(u * 1.25 - k * .03)) * 2600 * sgn;
    const P = (o, e) => [960 + nr[0] * o + d[0] * e + d[0] * m, 540 + nr[1] * o + d[1] * e + d[1] * m];
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    g.beginPath(); const a = P(o0, -L), b = P(o0, L), c = P(o1, L), e = P(o1, -L); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c); g.lineTo(...e); g.closePath(); g.clip();
    OX = d[0] * m; OY = d[1] * m; drawPrev(tPrev); OX = OY = 0;
    g.restore();
  }
}
// ink-backed coin (money / customer value): cream disc on an ink keyline, a cut slit and a cut "$"
function coin(x, y, r, col = C.paper) {
  piece(rough(circP(x, y, r + Math.max(3, r * .06), 0), 501, Math.min(2.2, r * .02 + .8), 9), C.ink, { gap: 0 });
  piece(rough(circP(x, y, r, 0), 502, Math.min(2.2, r * .02 + .8), 9), col, { gap: 0, shadow: false });
  g.save(); g.font = `400 ${r * 1.25}px LGothic`; g.fillStyle = C.ink; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', x, y + r * .06); g.restore();
}

// ───────── shots ─────────
// 1 · cold open: one customer in a spotlight; the claim lands as a wall of type; a line of customers marches under it
function sCold(t) {
  clear(C.ink); const z = lerp(1, 1.06, seg(t, 0, K.real)); cam(960, 540, z);
  const T = tw(t);
  if (t < K.num) {
    piece(roughC('spot', () => circP(960, 520, 250, 90), 11, 2, 10), C.paper);
    student(960 - 30, 690, .52, POSE.stand, { flip: false });
    cap('ONE START-UP', 960, 860, C.paper, ss(seg(t, .3, .7)), 26, 'center', 8);
  } else {
    // the march: claimed customers, teal scarves, all walking the same way
    for (let i = 0; i < 46; i++) { const x = ((i * 52 + (T - K.num) * 160) % 2500) - 260; mini(x, 905, .9, C.paper, C.teal, i); }
    piece(roughC('floor', () => rectP(-200, 905, 2400, 14), 12, 1.2, 10), C.paper, { gap: 0 });
    cap('CLAIMED USERS', 960, 250, C.red, pop(t, K.num, .2), 34, 'center', 10);
    credit('4,250,000', 960, 720, 430, C.paper, t, K.num, { mode: 'slap', center: true, step: .055 });
    cap('FRANK · 2021', 960, 980, C.paper, ss(seg(t, K.num + .6, K.num + 1)), 22, 'center', 8);
  }
}
// 2 · in reality: fourteen slots, thirteen go empty
function sReal(t) {
  clear(C.paper); cam(960, 540, lerp(1.03, 1, eo(seg(t, K.real, K.real + 1.2))));
  const T = tw(t), go = K.three - .35;
  cap('CLAIMED', 300, 200, C.red, 1, 30, 'left', 8);
  credit('4,250,000', 300, 330, 150, C.red, t, K.real, { mode: 'none' });
  if (t > go + .2) { g.save(); g.lineCap = 'round'; piece(rough([[290, 268], [300 + 520 * eo(seg(t, go + .2, go + .45)), 252], [300 + 520 * eo(seg(t, go + .2, go + .45)), 264], [290, 280]], 21, 1, 8), C.ink, { gap: 0 }); g.restore(); }
  for (let i = 0; i < 14; i++) {
    const cx = 300 + (i % 7) * 200, by = i < 7 ? 640 : 930, keep = i === 10;
    piece(roughC('slot' + i, () => rectP(cx - 70, by - 230, 140, 236), 30 + i, 1.4, 9), C.paperD, { shadow: false, gap: 0 });
    const tg = go + Math.abs(i - 10) * .03, lift = keep ? 0 : eio(seg(T, tg, tg + .3));
    if (lift < 1) mini(cx, by - lift * 900, 2.9, C.ink, C.teal, i);
  }
  if (t > K.three) { cap('REAL USERS · ABOUT', 1700, 200, C.teal, pop(t, K.three, .15), 30, 'right', 8); credit('300,000', 1700, 330, 150, C.teal, t, K.three, { mode: 'slide', right: true, from: 500 }); }
  tag('1 IN 14', 300 + 3 * 200 - 60, 990, C.ink, C.paper, ss(seg(t, K.three + .5, K.three + .8)), 22);
}
// 3–4 · the rows existed / the customers did not
const ROWN = 11;
function rowsScene(t) {
  clear(C.red); const pan = eio(seg(t, K.rows, K.freeze)); cam(960, lerp(470, 640, pan), 1);
  credit('4,250,000+ ROWS', 150, 190, 120, C.paper, t, K.rows, { mode: 'slap', step: .035 });
  tag('ILLUSTRATIVE', 1510, 140, C.ink, C.paper, 1, 22);
  const T = tw(t), dead = t >= K.cust;
  for (let r = 0; r < ROWN; r++) {
    const y = 260 + r * 96, tin = K.rows + .05 + r * .045, fall = K.cust + .55 + r * .05;
    if (t < tin) continue;
    const dx = (1 - eo(seg(t, tin, tin + .18))) * -1700 + eio(seg(t, fall, fall + .35)) * 2300 * (r % 2 ? 1 : -1) * (t >= K.freeze && t < K.sept ? 0 : 1);
    g.save(); g.translate(dx, 0);
    piece(roughC('row' + r, () => rectP(150, y, 1620, 74), 40 + r, 1.3, 10), C.paper);
    piece(roughC('rowslot' + r, () => rectP(170, y + 9, 56, 56), 60 + r, .8, 8), dead ? C.redD : C.paperD, { shadow: false, gap: 0 });
    const out = dead ? eio(seg(T, K.cust + r * .025, K.cust + r * .025 + .2)) : 0;
    if (out < 1) mini(198, y + 64 + out * 60, .8, C.ink, C.teal, r, 1 - out);
    const id = String(1000001 + r * 1873).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    g.font = '400 50px LGothic'; g.fillStyle = C.ink; g.letterSpacing = '2px'; g.fillText('STUDENT  NO. ' + id, 260, y + 56);
    g.fillStyle = dead ? C.redD : C.inkL; for (let k = 0; k < 9; k++) g.fillRect(900 + k * 92, y + 30, 70, 14);
    g.restore();
  }
  if (dead) cap('NO CUSTOMER BEHIND THE ROW', 960, 1040 + lerp(0, -170, pan) + 170, C.paper, pop(t, K.cust + .25, .2), 26, 'center', 8);
}
// 5 · September 2021: the date is the street; the bank walks it
function sSept(t) {
  clear(C.teal); cam(lerp(960, 1010, seg(t, K.sept, K.bank)), 540, lerp(1, 1.05, seg(t, K.sept, K.bank)));
  piece(roughC('sun5', () => circP(1500, 300, 150, 70), 70, 2, 10), C.tealD, { shadow: false });
  credit('SEPTEMBER 2021', 960, 900, 300, C.ink, t, K.sept, { mode: 'slide', center: true, from: -1400, dur: .22 });
  const T = tw(t), x = lerp(150, 1150, seg(T, K.sept + .1, K.bank + .4));
  const L = lay('SEPTEMBER 2021', 300), top = 900 - 300 * .69;
  banker(x, top - 2, .42, walkA((T - K.sept) * 1.1));
}
// 6 · America's largest bank: the words are the colonnade; the price is the steps
function sBank(t) {
  clear(C.paper);
  const z = lerp(.94, 1.0, eio(seg(t, K.bank, K.money))) * lerp(1, 1.12, eio(seg(t, K.money + .3, K.aid)));
  cam(960, lerp(520, 640, eio(seg(t, K.money + .3, K.aid))), z);
  piece(roughC('ped', () => [[180, 300], [960, 90], [1740, 300]], 80, 2.2, 10), C.ink);
  piece(roughC('lint', () => rectP(200, 300, 1520, 46), 81, 1.6, 10), C.ink);
  cap('JPMORGAN CHASE', 960, 268, C.paper, pop(t, K.bank + .3, .2), 40, 'center', 14);
  credit("AMERICA'S LARGEST BANK", 960, 690, 190, C.ink, t, K.bank, { mode: 'slap', center: true, step: .04, track: .07 });
  piece(roughC('step1', () => rectP(170, 700, 1580, 30), 82, 1.5, 10), C.ink);
  if (t > K.money) {
    piece(roughC('step2', () => rectP(110, 744, 1700, 250), 83, 2, 10), C.ink, { shadow: true });
    credit('$175,000,000', 960, 960, 240, C.paper, t, K.money, { mode: 'slide', center: true, from: 1600 });
  }
  banker(1850, 700, .36, POSE.stand, { flip: true });
}
// 7 · a company that helped college students apply for financial aid (lateral track, students walk the line)
function sAid(t) {
  clear(C.teal); const T = tw(t);
  const cx = lerp(1000, 2500, seg(t, K.aid, K.frank)); cam(cx, 540, 1);
  credit('A COMPANY FOR COLLEGE STUDENTS · FINANCIAL AID', 300, 700, 260, C.paper, t, K.aid, { mode: 'none', track: .03,
    colOf: (L, i) => (i >= 31) && t > K.finaid ? C.ink : undefined });
  piece(roughC('aidfloor', () => rectP(0, 1000, 6200, 10), 90, 1, 10), C.paper, { gap: 0 });
  for (let i = 0; i < 7; i++) {
    const app = K.students - .4 + i * .12; if (T < app) continue;
    const x = 1300 + i * 330 + (T - K.aid) * 260;
    student(x, 1000, .4, walkA((T - K.aid) * 1.4 + i * .37), { tieCol: C.paper });
  }
  cap('FINANCIAL AID APPLICATIONS', cx + 600, 960, C.paper, ss(seg(t, K.finaid, K.finaid + .3)), 24, 'right', 8);
}
// 8 · It was called Frank.
function frankWord(t, col = C.ink) {
  return credit('FRANK', 960, 840, 640, col, t, K.frankWord, { mode: 'slap', center: true, step: .07, track: .04 });
}
function sFrank(t) {
  clear(C.paper); cam(960, 540, lerp(1, 1.04, seg(t, K.frank, K.founder)));
  cap('THE START-UP', 960, 200, C.inkL, pop(t, K.frank + .1, .2), 30, 'center', 12);
  frankWord(t);
  cap('FINANCIAL AID FOR STUDENTS', 960, 960, C.teal, ss(seg(t, K.frankWord + .45, K.frankWord + .75)), 26, 'center', 8);
}
// 9 · push into the A: its ink becomes the founder's stage
function sFounder(t) {
  const u = eio(seg(t, K.founder, K.founder + .45));
  if (u < 1) {   // push into the letter A of FRANK until its ink fills the frame
    clear(C.paper); const L = lay('FRANK', 640, .04), x0 = 960 - L.width / 2, A = L.letters[2];
    const ax = x0 + A.x + (A.x0 + A.x1) * .5 + 40, ay = 760;
    cam(lerp(960, ax, u), lerp(540, ay, u), Math.exp(lerp(0, Math.log(26), u)));
    frankWord(99); return;
  }
  clear(C.ink); const T = tw(t);
  cam(960, 540, lerp(1.06, 1, eo(seg(t, K.founder + .45, K.founder + 1.6))));
  const R = lerp(0, 300, eo(seg(t, K.founder + .45, K.founder + .8)));
  piece(rough(circP(960, 470, Math.max(1, R), 96), 100, 2.2, 10), C.paper);
  const pose = t > K.story ? { ...POSE.stand, shF: -1.1, elF: -.9, head: -.06 } : POSE.stand;
  founder(900, 760, .55, pose);
  if (t > K.story) { piece(roughC('podium', () => [[1010, 560], [1180, 560], [1160, 860], [1030, 860]], 101, 1.6, 9), C.ink, {});
    piece(roughC('mic', () => [[1060, 560], [1068, 560], [1030, 470], [1022, 472]], 102, .5, 6), C.ink); piece(rough(circP(1024, 462, 12, 16), 103, .5, 5), C.ink); }
  credit('FOUNDER  CHARLIE JAVICE', 960, 940, 120, C.paper, t, K.name, { mode: 'slide', center: true, from: -900 });
  if (t > K.young) cap('A YOUNG ENTREPRENEUR', 960, 1010, C.paper, pop(t, K.young, .2), 24, 'center', 10);
  if (t > K.story) tag('A COMPELLING PERSONAL STORY', 1270, 440, C.red, C.paper, pop(t, K.story, .15), 24);
}
// 10 · millions of purported customers → the credential (diagonal grid)
function gridCells(t) {
  const cells = [], ang = DIAG, c = Math.cos(ang), s = Math.sin(ang);
  for (let i = -6; i <= 12; i++) for (let j = -8; j <= 10; j++) {
    const x = 960 + i * 150 * c - j * 120 * s * .9 + j * 60, y = 540 + i * 150 * s + j * 120;
    if (x < -120 || x > 2040 || y < -80 || y > 1200) continue;
    const d = Math.hypot(x - 960, y - 540);
    cells.push({ x, y, d, k: cells.length });
  }
  return cells;
}
const CELLS = gridCells();
function sCrowd(t) {
  clear(C.red); const T = tw(t); cam(960, 540, lerp(1.1, 1, eo(seg(t, K.crowd, K.forbes))));
  const flip = K.cred + .1;
  for (const e of CELLS) {
    const tin = K.crowd + e.d / 1100 * .9; if (t < tin) continue;
    const ft = flip + (1500 - e.d) / 1500 * .3, f = seg(t, ft, ft + .14);
    const sc = (1 - eo(seg(t, tin, tin + .12))) * .4 + 1;
    g.save(); g.translate(e.x, e.y); g.rotate(DIAG); g.scale(sc * Math.max(.02, Math.abs(1 - 2 * f)), sc);
    piece(roughC('cell' + (e.k % 7), () => rectP(-62, -50, 124, 100), 120 + e.k % 7, 1.2, 9), f > .5 ? C.ink : C.paper, { shadow: false, gap: 2 });
    if (f < .5) { g.rotate(-DIAG); mini(0, 36, .95, C.ink, C.teal, e.k); }
    g.restore();
  }
  if (t < flip + .2) { // the credit band across the grid
    g.save(); g.translate(960, 540); g.rotate(DIAG);
    piece(roughC('band10', () => rectP(-1300, -80, 2600, 160), 130, 2, 10), C.ink);
    credit('MILLIONS OF PURPORTED CUSTOMERS', 0, 52, 140, C.paper, t, K.crowd + .35, { mode: 'slide', center: true, from: -1500 });
    g.restore();
  }
  if (t > flip + .25) {   // the credential: the brightest thing, on an ink backing
    const u = eo(seg(t, flip + .25, flip + .6));
    rosette(960, 500, 150 * u, t);
    cap('A PARTICULARLY USEFUL CREDENTIAL', 960, 830, C.paper, seg(t, flip + .5, flip + .8), 30, 'center', 8);
  }
}
function rosette(x, y, r, t) {
  if (r < 2) return;
  piece(rough([[x - r * .55, y + r * .5], [x - r * .2, y + r * .55], [x - r * .45, y + r * 1.9], [x - r * .62, y + r * 1.6], [x - r * .85, y + r * 1.75]], 141, 1.4, 9), C.paper, {});
  piece(rough([[x + r * .55, y + r * .5], [x + r * .2, y + r * .55], [x + r * .45, y + r * 1.9], [x + r * .62, y + r * 1.6], [x + r * .85, y + r * 1.75]], 142, 1.4, 9), C.paper, {});
  const star = []; for (let i = 0; i < 48; i++) { const a = i / 48 * PI * 2, rr = r * (i % 2 ? 1.0 : 1.12) + 6; star.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
  piece(star, C.ink, { gap: 0 });
  piece(rough(circP(x, y, r, 0), 143, 1.8, 9), C.paper, { gap: 0 });
  piece(rough(circP(x, y, r * .72, 0), 144, 1.4, 9), C.teal, { gap: 2.4, shadow: false });
}
// 11 · Forbes 30 Under 30: the founder stands inside the giant 0 (hero moment)
function sForbes(t) {
  clear(C.red); cam(960, 540, lerp(1, 1.05, seg(t, K.forbes, K.jpm)));
  const L1 = lay('FORBES', 250, .05);
  credit('FORBES', 960, 330, 250, C.paper, t, K.forbes, { mode: 'slap', center: true, step: .045, track: .05 });
  // "30 UNDER 30" with the first 0 as a giant cream disc behind the founder
  const t2 = K.forbes + .32;
  credit('3', 560, 930, 560, C.paper, t, t2, { mode: 'slap' });
  if (t > t2 + .06) { const u = pop(t, t2 + .06, .1); piece(rough(circP(865, 740, 180 * lerp(1.2, 1, u), 0), 150, 2.2, 10), C.paper); founder(865, 905, .58 * lerp(1.15, 1, u), POSE.stand, { tieCol: C.red }); }
  credit('UNDER', 1070, 930, 250, C.ink, t, t2 + .14, { mode: 'slap', step: .04 });
  credit('30', 1480, 930, 560, C.paper, t, t2 + .38, { mode: 'slap', step: .06 });
  cap('THE CREDENTIAL', 960, 120, C.ink, pop(t, K.forbes + .1, .2), 26, 'center', 10);
}
// 12 · For JPMorgan Chase, the acquisition made sense: FRANK slides into the bank's line
function sJPM(t) {
  clear(C.teal); const T = tw(t); cam(960, 560, lerp(1, 1.04, seg(t, K.jpm, K.stud)));
  const LA = lay('JPMORGAN CHASE', 190), LB = lay('+ FRANK', 190), tot = LA.width + 40 + LB.width, x0 = 960 - tot / 2;
  credit('JPMORGAN CHASE', x0, 860, 190, C.ink, t, K.jpm, { mode: 'slide', from: -1500 });
  credit('+ FRANK', x0 + LA.width + 40, 860, 190, C.paper, t, K.acq, { mode: 'slide', from: 1200, dur: .18 });
  const shake = T > K.sense ? { ...POSE.stand, shF: 1.45, elF: .1 } : POSE.stand;
  const top = 860 - 190 * .69;
  banker(830, top, .42, shake, { prop: null });
  if (T > K.acq + .2) founder(1010 + (1 - eo(seg(T, K.acq + .2, K.acq + .5))) * 500, top, .4, shake, { flip: true });
  if (T > K.sense) tag('THE ACQUISITION MADE SENSE', 960 - 230, 180, C.ink, C.paper, pop(t, K.sense, .15), 26);
}
// 13 · College students become professionals: the walk behind the I
function profWalkX(T) { return lerp(-120, 1900, seg(T, K.stud, K.mort + .2)); }
function sStud(t) {
  clear(C.paper); const T = tw(t); const cx = lerp(960, 1000, seg(t, K.stud, K.mort)); cam(cx, 540, 1);
  const L = credit('PROFESSIONALS', 960, 900, 420, C.ink, t, K.stud, { mode: 'none', center: true, track: .03 });
  const x0 = 960 - L.width / 2, I = L.letters.find(l => l.ch === 'I'), ix = x0 + I.x + (I.x0 + I.x1) / 2;
  const x = profWalkX(T), grown = x > ix;
  const fig = grown ? pro : student;
  // the walker passes behind the I: draw before the letters when near it
  const near = Math.abs(x - ix) < 60;
  if (near) { clear(C.paper); fig(x, 1000, .5, walkA((T - K.stud) * 1.2)); credit('PROFESSIONALS', 960, 900, 420, C.ink, t, K.stud, { mode: 'none', center: true, track: .03 }); }
  else fig(x, 1000, .5, walkA((T - K.stud) * 1.2));
  piece(roughC('floor13', () => rectP(-400, 1000, 2800, 12), 160, 1, 10), C.ink, { gap: 0 });
  cap(grown ? 'PROFESSIONAL' : 'STUDENT', x, 1050, grown ? C.teal : C.inkL, 1, 22, 'center', 8);
}
// 14 · what professionals need: four sets, four cuts (each the same walker, each a credit word)
function walker(T, s = .44, o = {}) { const x = lerp(-80, 2000, seg(T, o.t0, o.t1)); pro(x, o.y ?? 980, s, walkA((T - o.t0) * 1.25), o); return x; }
function sMort(t) {
  clear(C.teal); const T = tw(t); cam(960, 560, lerp(1, 1.04, seg(t, K.mort, K.card)));
  const L = credit('MORTGAGES', 960, 860, 380, C.ink, t, K.mortW - .3, { mode: 'slap', center: true, step: .03 });
  piece(roughC('roof', () => [[960 - L.width / 2 - 60, 600], [960, 330], [960 + L.width / 2 + 60, 600]], 170, 2.2, 10), C.paper);
  piece(roughC('chim', () => rectP(1330, 380, 70, 150), 171, 1.4, 9), C.paper);
  piece(roughC('floor14a', () => rectP(-200, 870, 2400, 12), 172, 1, 10), C.ink, { gap: 0 });
  walker(T, .3, { t0: K.mort - .6, t1: K.card + 1.6, y: 990 });
}
function sCard(t) {
  clear(C.ink); const T = tw(t); cam(960, 540, lerp(1.04, 1, seg(t, K.card, K.inv)));
  piece(roughC('card', () => smooth([[300, 260], [1620, 260], [1620, 820], [300, 820]], 0), 180, 2.2, 10), C.teal);
  piece(roughC('stripe', () => rectP(300, 340, 1320, 90), 181, 1.4, 10), C.ink, { shadow: false, gap: 0 });
  piece(roughC('chip', () => rectP(400, 500, 130, 100), 182, 1, 8), C.paper, { shadow: false, gap: 0 });
  credit('CREDIT CARDS', 960, 760, 210, C.paper, t, K.card + .1, { mode: 'slide', center: true, from: 900 });
  walker(T, .26, { t0: K.card - .3, t1: K.inv + 1.2, y: 260 });
}
function sInv(t) {
  clear(C.paper); const T = tw(t); cam(960, 540, 1);
  credit('INVESTMENTS', 160, 940, 300, C.ink, t, K.inv, { mode: 'slap', step: .025, each: (L, i) => ({ s: 1 + i * .07 }) });
  piece(roughC('floor14c', () => rectP(-200, 950, 2400, 12), 190, 1, 10), C.ink, { gap: 0 });
  const x = walker(T, .3, { t0: K.inv - .2, t1: K.ret + 1.4, y: 950 });
  piece(rough([[150, 600], [1750, 210], [1760, 236], [160, 626]], 191, 1.2, 9), C.teal, { gap: 2 });
}
function sRet(t) {
  clear(C.teal); const T = tw(t); cam(960, 560, lerp(1, 1.05, seg(t, K.ret, K.early)));
  piece(roughC('sunR', () => circP(960, 470, 330, 110), 200, 2.2, 10), C.paper);
  credit('RETIREMENT', 960, 960, 300, C.ink, t, K.ret, { mode: 'slap', center: true, step: .03 });
  const x = lerp(760, 1060, seg(T, K.ret, K.early));
  pro(x, 760, .5, walkA((T - K.ret) * .55, { lean: .12 }), { prop: 'cane' });
}
// 15 · acquire the relationship early: a handshake close-up, a coin today, a sun in forty years
function hand(x, y, s, flip, col, cuff) {
  g.save(); g.translate(x, y); g.scale(flip ? -s : s, s);
  piece(roughC('sleeve', () => [[-900, -70], [-120, -60], [-110, 70], [-900, 80]], 210, 2, 10), C.ink);
  piece(roughC('cuff', () => [[-120, -56], [-80, -54], [-78, 60], [-112, 66]], 211, 1, 8), cuff, { gap: 2 });
  piece(roughC('palm', () => smooth([[-80, -48], [10, -60], [90, -30], [120, 0], [70, 10], [40, 40], [-80, 50]], 1), 212, 1.6, 8), col);
  g.restore();
}
function sEarly(t) {
  clear(C.ink); const T = tw(t), u = eo(seg(T, K.early + .1, K.early + .6));
  cam(960, 540, lerp(1, 1.08, seg(t, K.early, K.cheap)));
  piece(roughC('sunE', () => circP(960, 540, 330, 110), 220, 2.2, 10), C.paper);
  hand(lerp(-200, 900, u), 560, 1, false, C.ink, C.paper);
  hand(lerp(2120, 1020, u), 540, 1, true, C.ink, C.teal);
  cap('THE BANK', 330, 860, C.paper, ss(seg(t, K.early + .4, K.early + .7)), 26, 'center', 8);
  cap('THE STUDENT', 1590, 860, C.teal, ss(seg(t, K.early + .4, K.early + .7)), 26, 'center', 8);
  credit('EARLY', 960, 230, 150, C.paper, t, K.early + .7, { mode: 'slap', center: true, step: .05 });
}
function sValue(t) {
  clear(C.paper); const T = tw(t);
  const p = eio(seg(t, K.big - .2, K.forty + .2));                       // track along 40 years
  const cx = lerp(560, 3400, p); cam(cx, 560, 1);
  piece(roughC('tl', () => rectP(200, 820, 3700, 14), 230, 1.2, 10), C.ink, { gap: 0 });
  for (let y = 0; y <= 40; y++) { const x = 400 + y * 75; piece(roughC('tk' + y, () => rectP(x - 3, 790 + (y % 10 ? 18 : 0), 6, y % 10 ? 30 : 48), 240 + y, .4, 6), C.ink, { gap: 0, shadow: false });
    if (y % 10 === 0) { g.font = '400 70px LGothic'; g.fillStyle = C.ink; g.textAlign = 'center'; g.fillText(String(2021 + y), x, 920); } }
  const yr = clamp((cx - 400 - 160) / 75, 0, 40), r = lerp(34, 330, Math.pow(seg(t, K.big, K.forty + .3), 1.5));
  const coinX = 400 + yr * 75 + 160;
  coin(coinX, 760 - r - 20, r, C.teal);
  const x = 400 + yr * 75 - 60, old = yr > 30;
  pro(x, 820, .4, walkA((T - K.cheap) * 1.1, { lean: old ? .12 : .05 }), old ? { prop: 'cane' } : {});
  cap('TODAY', 560, 300, C.inkL, ss(seg(t, K.cheap + .2, K.cheap + .5)) * (1 - seg(t, K.big, K.big + .3)), 30, 'center', 10);
  cap('INEXPENSIVE CUSTOMER', 560, 345, C.teal, ss(seg(t, K.cheap + .9, K.cheap + 1.2)) * (1 - seg(t, K.big, K.big + .3)), 26, 'center', 8);
  if (t > K.enorm) cap('ENORMOUSLY PROFITABLE?', coinX, 760 - 2 * r - 70, C.teal, ss(seg(t, K.enorm, K.enorm + .3)), 30, 'center', 8);
  if (t > K.forty) credit('40 YEARS', coinX - 360, 640, 170, C.ink, t, K.forty, { mode: 'slap', right: true, step: .05 });
  tag('LIFETIME VALUE · ILLUSTRATIVE', cx + 520, 980, C.ink, C.paper, 1, 20);
}
// 16–17 · a slight discrepancy: the crowd of claimed customers, cut along the diagonal; about four million go
const CROWD = (() => { const a = []; for (let r = 0; r < 9; r++) for (let c = 0; c < 28; c++) a.push({ x: 110 + c * 62 + (r % 2) * 31, y: 470 + r * 66, k: a.length }); return a; })();
const KEEP = new Set(); { // ~7% stay (300,000 of 4,250,000): a small cluster
  const ks = [[13, 4], [14, 4], [12, 5], [13, 5], [14, 5], [15, 5], [13, 6], [14, 6], [12, 4], [15, 4], [12, 6], [15, 6], [13, 3], [14, 3], [13, 7], [14, 7], [11, 5], [16, 5]];
  for (const [c, r] of ks) KEEP.add(r * 28 + c);
}
function sDisc(t) {
  clear(C.paper); const T = tw(t);
  const fourS = t >= K.four, frz = t >= K.stop;
  const tt = frz ? K.stop : t;
  cam(960, 560, lerp(1.08, 1, eo(seg(t, K.disc, K.disc + 2.5))));
  const claimed = credit('4,250,000 CUSTOMERS', 960, 330, 220, C.ink, t, K.disc, { mode: 'slide', center: true, from: -1600 });
  // the cut line
  const d = [Math.cos(DIAG), Math.sin(DIAG)];
  if (t > K.slight) {
    const u = eo(seg(t, K.slight, K.slight + .5));
    g.save(); g.translate(960, 760); g.rotate(DIAG);
    piece(rough([[-1100, -4], [-1100 + 2200 * u, -4], [-1100 + 2200 * u, 4], [-1100, 4]], 250, .8, 8), C.red, { gap: 0, shadow: false });
    g.restore();
  }
  for (const p of CROWD) {
    const keep = KEEP.has(p.k);
    let x = p.x, y = p.y, a = 1;
    if (fourS && !keep) {
      const along = (p.x - 960) * d[0] + (p.y - 760) * d[1], side = (p.x - 960) * -d[1] + (p.y - 760) * d[0];
      const strip = Math.floor(side / 70), sgn = strip % 2 ? 1 : -1, tk = K.four + .04 + Math.abs(strip) * .03;
      const m = eio(seg(tw(tt), tk, tk + .45)) * 2600 * sgn;
      x += d[0] * m; y += d[1] * m;
    }
    mini(x, y + 50, .82, C.ink, keep && fourS ? C.teal : C.teal, p.k);
  }
  if (fourS) {
    tag('ABOUT 4,000,000 MISSING', 960 - 270, 860, C.red, C.paper, pop(t, K.four + .55, .1), 40);
    tag('ABOUT 300,000 REAL', 960 + 40, 410 + 40, C.teal, C.paper, pop(t, K.four + .8, .1), 26);
  }
}

// ───────── timeline ─────────
const SHOTS = [
  [0, K.real, sCold], [K.real, K.rows, sReal], [K.rows, K.sept, rowsScene], [K.sept, K.bank, sSept], [K.bank, K.aid, sBank],
  [K.aid, K.frank, sAid], [K.frank, K.founder, sFrank], [K.founder, K.crowd, sFounder], [K.crowd, K.forbes, sCrowd],
  [K.forbes, K.jpm, sForbes], [K.jpm, K.stud, sJPM], [K.stud, K.mort, sStud], [K.mort, K.card, sMort], [K.card, K.inv, sCard],
  [K.inv, K.ret, sInv], [K.ret, K.early, sRet], [K.early, K.cheap, sEarly], [K.cheap, K.disc, sValue], [K.disc, 1e9, sDisc],
];
// shots that open by shattering the previous one along the diagonal (the rest are hard cuts on the brass)
const SHATTER = new Set([K.real, K.crowd, K.disc]);
function render(t) {
  const i = SHOTS.findIndex(s => t >= s[0] && t < s[1]); const [t0, , fn] = SHOTS[i < 0 ? SHOTS.length - 1 : i];
  let tf = t;
  if (t >= K.freeze && t < K.sept) tf = K.freeze;            // stop-time: the rows hold, in silence
  if (t >= K.stop) tf = K.stop;                               // final stop-time
  g.setTransform(1, 0, 0, 1, 0, 0); S.bg = C.ink;
  fn(tf);
  if (SHATTER.has(t0) && i > 0) { const prev = SHOTS[i - 1]; shatter(prev[2], t0 - .001, seg(t, t0, t0 + .45)); }
  g.setTransform(1, 0, 0, 1, 0, 0);
  paperFinish();
}
window.DUR = DUR;
window.render = t => {
  if (Q.has('frame')) return render(+Q.get('frame'));
  render(t);
};
window.READY = true;
