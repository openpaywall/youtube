// ENSH*TTIFICATION — The Enshittification of Forbes · the first minute, Stick-figure Explainer (Lemo-Opuscar No. 18).
// Uses the figure rig from index.html (joints, figure, rest, walkPose, popS, text, paper, C, GEO, FIGS…). Handshake helpers adapted from the style's demo (MIT).
(function () {
if (SCENE !== 'full') return;
const TAU = Math.PI * 2;
const V = { add: (a, b) => [a[0] + b[0], a[1] + b[1]], sub: (a, b) => [a[0] - b[0], a[1] - b[1]], mul: (a, k) => [a[0] * k, a[1] * k],
  len: a => Math.hypot(a[0], a[1]), norm: a => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; } };
const eo = x => { x = clamp(x); return 1 - Math.pow(1 - x, 3); };
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const lerpZ = (a, b, u) => Math.exp(lerp(Math.log(a), Math.log(b), u));
function idle(seed, t) {
  const p = rest(), ph = seed * 1.93 + .4;
  p.hx += .004 * Math.sin(t * 1.25 + ph); p.lean += .012 * Math.sin(t * 1.05 + ph * 1.3);
  p.hy += .004 * (.5 + .5 * Math.sin(t * 2.1 + ph)); p.la -= .03 * Math.sin(t * 1.5 + ph); p.ra += .03 * Math.sin(t * 1.5 + ph + .7);
  p.head += .05 * Math.sin(t * .7 + ph * 2.1);
  return p;
}
function elbowD(Sh, Hn, L1, L2, down) {
  let dx = Hn[0] - Sh[0], dy = Hn[1] - Sh[1], d = Math.hypot(dx, dy) || 1e-6;
  if (d >= L1 + L2) return [Sh[0] + dx * L1 / (L1 + L2), Sh[1] + dy * L1 / (L1 + L2)];
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  let nx = -dy / d, ny = dx / d; if (nx * down[0] + ny * down[1] < 0) { nx = -nx; ny = -ny; }
  return [Sh[0] + a * dx / d + nx * h, Sh[1] + a * dy / d + ny * h];
}
function wJ(e, T) {
  const sc = popS(T - e.appear); if (sc <= .01) return null;
  const S = e.S * sc, p = e.pose(T), j = joints({ x: 0, gy: 0, S }, p);
  const c = Math.cos(e.rot || 0), s = Math.sin(e.rot || 0), M = q => [e.x + c * q[0] - s * q[1], e.y + s * q[0] + c * q[1]];
  return { S, sc, p, Sh: M(j.Sh), aL: [M(j.aL[0]), M(j.aL[1])], aR: [M(j.aR[0]), M(j.aR[1])], head: M(j.Hd), down: [-s, c] };
}
function linkGeoW(L, T, A, B) {
  const c = L.c;
  let r = seg(T, c - .3, c); r = r < .3 ? -.10 * Math.sin(Math.PI * r / .3) : ss((r - .3) / .7);
  if (L.rel != null) r = Math.min(r, 1 - ss(seg(T, L.rel, L.rel + .32)));
  const joined = T >= c && (L.rel == null || T < L.rel);
  const down = V.norm(V.add(A.down, B.down)), S = (A.S + B.S) / 2;
  const tc = T - c, bounce = tc > 0 && joined ? .045 * Math.exp(-tc * 6) * Math.sin(tc * 21) : 0;
  const mid = V.mul(V.add(A.Sh, B.Sh), .5), Pc = V.add(mid, V.mul(down, ((L.sag ? L.sag(T) : .17) + bounce) * S));
  const hi = L2D(A.aR[1], Pc, r), hj = L2D(B.aL[1], Pc, r);
  const Ei = elbowD(A.Sh, hi, GEO.upper * A.S, GEO.fore * A.S, down), Ej = elbowD(B.Sh, hj, GEO.upper * B.S, GEO.fore * B.S, down);
  let Qi = ctrl(A.Sh, Ei, hi, FIGS.A.k), Qj = ctrl(B.Sh, Ej, hj, FIGS.A.k);
  const jw = joined ? ss(seg(T, c, c + .14)) : 0;
  if (jw > 0) { const d = V.norm(V.sub(Qj, Qi)), li = V.len(V.sub(Pc, Qi)), lj = V.len(V.sub(Qj, Pc));
    Qi = L2D(Qi, V.sub(Pc, V.mul(d, li)), jw); Qj = L2D(Qj, V.add(Pc, V.mul(d, lj)), jw); }
  return { Si: A.Sh, Qi, hi, Sj: B.Sh, Qj, hj, Pc, joined };
}
const engaged = (L, T) => T >= L.c - .3 && (L.rel == null || T < L.rel + .32);
function lwOf(e, J) { return Math.max(1.2, FIGS.A.w * (e.lws ?? clamp(Math.sqrt(J.S / 380), .6, 1.05)) * clamp(J.sc * 1.6)); }
function drawGroup(P, Ls, T) {
  const J = P.map(e => wJ(e, T));
  for (const L of Ls) { const A = J[L.a], B = J[L.b]; if (!A || !B || !engaged(L, T)) continue;
    const geo = linkGeoW(L, T, A, B); g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = P[L.a].col(T); g.lineWidth = lwOf(P[L.a], A); g.beginPath(); g.moveTo(geo.Si[0], geo.Si[1]); g.quadraticCurveTo(geo.Qi[0], geo.Qi[1], geo.hi[0], geo.hi[1]); g.stroke();
    g.strokeStyle = P[L.b].col(T); g.lineWidth = lwOf(P[L.b], B); g.beginPath(); g.moveTo(geo.hj[0], geo.hj[1]); g.quadraticCurveTo(geo.Qj[0], geo.Qj[1], geo.Sj[0], geo.Sj[1]); g.stroke(); }
  P.forEach((e, i) => { const j = J[i]; if (!j) return; let noL = false, noR = false;
    for (const L of Ls) { if (!engaged(L, T) || !J[L.a] || !J[L.b]) continue; if (L.a === i) noR = true; if (L.b === i) noL = true; }
    g.save(); g.translate(e.x, e.y); g.rotate(e.rot || 0);
    figure({ x: 0, gy: 0, S: j.S, col: e.col(T), fill: e.fill(T), lwk: clamp(j.sc * 1.6), lws: e.lws, noL, noR }, j.p); g.restore(); });
  return J;
}
let T_NOW = 0;
function hud(s, x, y, o, tin, tout = 1e9, dy = 16) {
  const a = eo(seg(T_NOW, tin, tin + .38)) * (1 - seg(T_NOW, tout, tout + .3)); if (a <= 0) return;
  text(s, x, y + dy * (1 - eo(seg(T_NOW, tin, tin + .45))), { ...o, a });
}
const M = 124;                                    // the left margin
const cap = (s, x, y, tin, o = {}) => hud(s, x, y, { size: 21, w: 500, col: o.col ?? C.mute, track: 3 }, tin, o.out);
const fmt = n => Math.round(n).toLocaleString('en-US');
function cam(cx, cy, z) { g.setTransform(z, 0, 0, z, W / 2 - cx * z, H / 2 - cy * z); }
function scr() { g.setTransform(1, 0, 0, 1, 0, 0); }
function ground(x0, x1, y) { g.save(); g.lineCap = 'round'; g.strokeStyle = C.tint; g.lineWidth = LW; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); g.restore(); }

let S = {}, WD = {}, DL = {};
const wt = (id, i) => S[id] + Math.max(0, WD[id][i][1]);
let SH = [], EVS = [];

function build() {
  const ev = (t, type, o = {}) => EVS.push({ t: +t.toFixed(3), type, ...o });
  // ---------------- the row of claimed customers (cold open and the cliffhanger) ----------------
  const NR = 30, KEEP = [14, 15];
  const rowP = (t0, greyAt) => Array.from({ length: NR }, (_, i) => {
    const kept = KEEP.includes(i), gt = greyAt != null ? greyAt + Math.abs(i - 14.5) * .045 : null;
    return { x: 150 + i * 55.5, y: 900, S: 165, appear: t0 - 1, rot: 0,
      col: T => kept && gt != null && T > greyAt ? C.ink : (gt != null && T > gt ? mix(C.ink, C.tint, seg(T, gt, gt + .45)) : C.ink),
      fill: T => kept && gt != null && T > greyAt ? C.sig : C.paper,
      pose: T => { const p = idle(i * 1.7, T); if (gt != null && !kept && T > gt) { const k = ss(seg(T, gt, gt + .5)); p.lean += .1 * k * (i < 15 ? -1 : 1); p.hy += .02 * k; p.head += .25 * k; } return p; } };
  });
  const rowL = (relAt) => Array.from({ length: NR - 1 }, (_, i) => ({ a: i, b: i + 1, c: -10,
    rel: relAt != null && !(KEEP.includes(i) && KEEP.includes(i + 1)) ? relAt + Math.abs(i + .5 - 14.5) * .045 : null }));

  // 0 · cold open: 4,250,000 → ≈ 300,000 (93 % let go and grey); the rows existed, the customers did not
  const R0 = wt('c01', 11);
  const P0 = rowP(0, R0), L0 = rowL(R0);
  SH.push({ t0: 0, t1: S.c02, draw: T => {
    cam(960, 560, lerp(1.0, 1.03, seg(T, 0, S.c02)));
    ground(90, 1830, 900); drawGroup(P0, L0, T);
    scr();
    const k = eio(seg(T, R0, wt('c01', 16) + .4)), n = lerp(4250000, 300000, k);
    cap('USERS, AS CLAIMED TO JPMORGAN CHASE', M, 150, -1);
    text(fmt(n), M, 300, { size: 150, w: 600, col: k > .98 ? C.sig : C.ink, track: -2 });
    if (T < R0) cap('A $175 MILLION ACQUISITION', M, 360, -1, { out: R0 - .2 }); else cap('IN REALITY', M, 360, R0 + .3, { col: C.sig });
  } });
  ev(R0, 'letgo', { d: .9 }); ev(wt('c01', 16), 'tick');

  const TROW = 6;
  const tableP = Array.from({ length: TROW }, (_, r) => ({ x: 560, y: 410 + r * 100, S: 92, appear: S.c02 - .5 + r * .04, rot: 0,
    col: T => T > S.c03 + r * .05 ? mix(C.ink, C.tint, seg(T, S.c03 + r * .05, S.c03 + r * .05 + .3)) : C.ink, fill: () => C.paper, pose: T => idle(r * 2.3, T) }));
  SH.push({ t0: S.c02, t1: S.a01, draw: T => {
    cam(960, 500, lerpZ(1, 1.05, seg(T, S.c02, S.a01)));
    g.save(); g.strokeStyle = C.ink; g.lineWidth = GUIDE; g.lineCap = 'round';
    for (let r = 0; r <= TROW; r++) { g.beginPath(); g.moveTo(480, 330 + r * 100); g.lineTo(1500, 330 + r * 100); g.stroke(); }
    g.restore();
    for (let r = 0; r < TROW; r++) { g.fillStyle = C.tint; g.beginPath(); g.roundRect(660, 370 + r * 100, 520 + 200 * hash01(r), 22, 11); g.fill(); }
    drawGroup(tableP, [], T);
    scr();
    hud('The rows existed.', M, 160, { size: 60, w: 600, track: -1 }, S.c02);
    if (T > S.c03) hud('The customers did not.', M, 240, { size: 60, w: 600, col: C.sig, track: -1 }, S.c03);
  } });
  ev(S.c02, 'pops', { n: TROW }); ev(S.c03, 'letgo', { d: .5 });

  // 1 · September 2021: the bank and the founder join hands on $175 million
  const CL = wt('a01', 7);
  const dealP = [
    { x: 840, y: 880, S: 320, appear: S.a01, col: () => C.ink, fill: () => C.paper, pose: T => idle(1, T) },
    { x: 1060, y: 880, S: 300, appear: S.a01 + .25, col: () => C.ink, fill: () => C.paper, pose: T => idle(5, T) }];
  const dealL = [{ a: 0, b: 1, c: CL, sag: () => .17 }];
  SH.push({ t0: S.a01, t1: S.a03, draw: T => {
    cam(960, 560, lerpZ(1, 1.06, seg(T, S.a01, S.a03)));
    ground(300, 1700, 880); bankLine(520, 880, 1.0, T - S.a01);
    drawGroup(dealP, dealL, T);
    scr();
    cap('SEPTEMBER 2021', M, 150, S.a01 + .2);
    hud("America's largest bank buys a start-up", M, 205, { size: 40, w: 500 }, S.a01 + .4);
    if (T > CL) hud('$175,000,000', M, 340, { size: 130, w: 600, col: C.sig, track: -2 }, CL, 1e9, 26);
    cap('JPMORGAN CHASE', 430, 950, S.a01 + .6); cap('FRANK', 1010, 950, S.a01 + .9);
  } });
  ev(S.a01, 'pop'); ev(S.a01 + .25, 'pop'); ev(CL, 'clasp', { big: 1 });

  // 2 · Frank, its founder, millions of purported customers, the credential
  const NC = 16, FOUND = { x: 430, y: 900, S: 330 };
  const chainP = [{ ...FOUND, appear: S.a03 - .2, col: () => C.ink, fill: () => C.paper, pose: T => idle(3, T) }]
    .concat(Array.from({ length: NC }, (_, i) => { const t = wt('a03', 17) + Math.pow(i / NC, .7) * 1.6;
      return { x: 600 + i * 78, y: 900, S: 175, appear: t, col: () => C.ink, fill: () => C.paper, pose: T => idle(i + 9, T) }; }));
  const chainL = Array.from({ length: NC }, (_, i) => ({ a: i, b: i + 1, c: chainP[i + 1].appear + .25, sag: () => .17 }));
  SH.push({ t0: S.a03, t1: S.a05, draw: T => {
    cam(960, 560, lerpZ(1.04, 1.0, seg(T, S.a03, S.a05)));
    ground(260, 1880, 900); drawGroup(chainP, chainL, T);
    scr();
    hud('frank', M, 250, { size: 150, w: 600, track: -3 }, wt('a03', 3) - .1);
    cap('FOUNDER · CHARLIE JAVICE', M, 320, wt('a03', 7));
    if (T > wt('a03', 17)) cap('MILLIONS OF PURPORTED CUSTOMERS', 1000, 470, wt('a03', 17) + .3);
    if (T > wt('a03', 24)) { cap('THE CREDENTIAL', 1000, 210, wt('a03', 24)); hud('Forbes 30 Under 30', 1000, 300, { size: 88, w: 600, col: C.sig, track: -2 }, wt('a03', 25)); }
  } });
  ev(S.a03, 'pop'); chainP.slice(1).forEach((p, i) => { ev(p.appear, 'pop', { g: .5 }); ev(p.appear + .25, 'clasp', { note: i }); }); ev(wt('a03', 25), 'tick', { bell: 1 });

  // 3 · the logic: one customer walks a 40-year line; products light as she reaches them
  const NODES = [['MORTGAGE', 'a06', 7], ['CREDIT CARDS', 'a06', 8], ['INVESTMENTS', 'a06', 10], ['RETIREMENT', 'a06', 13]];
  const NX = [600, 940, 1280, 1620], WK = [[S.a06 - .2, 220]].concat(NODES.map(([, id, i], k) => [wt(id, i), NX[k]])).concat([[wt('a07', 21), 1800]]);
  const walkX = T => { if (T <= WK[0][0]) return WK[0][1]; for (let k = 1; k < WK.length; k++) if (T <= WK[k][0]) return lerp(WK[k - 1][1], WK[k][1], ss(seg(T, WK[k - 1][0], WK[k][0]))); return WK[WK.length - 1][1]; };
  const walker = [{ x: 0, y: 860, S: 300, appear: S.a05, col: () => C.ink, fill: () => C.paper, pose: T => T > S.a06 - .2 && T < wt('a07', 21) ? walkPose(walkX(T) / 70, 1) : idle(2, T) }];
  SH.push({ t0: S.a05, t1: S.a08, draw: T => {
    cam(960, 560, 1);
    g.save(); g.lineCap = 'round'; g.strokeStyle = C.tint; g.lineWidth = LW; g.beginPath(); g.moveTo(180, 860); g.lineTo(1830, 860); g.stroke();
    const wx = walkX(T); g.strokeStyle = C.sig; g.beginPath(); g.moveTo(180, 860); g.lineTo(Math.max(180, wx), 860); g.stroke(); g.restore();
    NODES.forEach(([lab, id, i], k) => { const on = ss(seg(T, wt(id, i) - .05, wt(id, i) + .12)), pop = bell(T, wt(id, i) - .02, wt(id, i) + .3);
      g.beginPath(); g.arc(NX[k], 860, 13 + 7 * pop, 0, TAU); g.fillStyle = mix(C.tint, C.sig, on); g.fill(); text(lab, NX[k], 920, { size: 21, w: 500, col: on > .5 ? C.ink : C.mute, align: 'center', track: 3 }); });
    text('TODAY', 220, 920, { size: 21, w: 500, col: C.mute, align: 'center', track: 3 });
    if (T > wt('a07', 20)) text('40 YEARS', 1800, 920, { size: 21, w: 500, col: C.sig, align: 'center', track: 3 });
    walker[0].x = wx; walker[0].S = lerp(260, 400, seg(T, S.a06, wt('a07', 21)));
    drawGroup(walker, [], T);
    scr();
    cap('FOR JPMORGAN CHASE', M, 150, S.a05 + .2);
    hud('The acquisition made sense.', M, 220, { size: 60, w: 600, track: -1 }, S.a05 + .4, S.a07 - .2);
    hud('Acquire the relationship early.', M, 220, { size: 60, w: 600, track: -1 }, S.a07);
    if (T > wt('a07', 15)) hud('Enormously profitable', M, 300, { size: 44, w: 500, col: C.sig }, wt('a07', 15));
  } });
  ev(S.a05, 'pop'); NODES.forEach(([, id, i], k) => ev(wt(id, i), 'node', { note: k })); ev(S.a06 - .2, 'walk', { d: wt('a07', 21) - S.a06 });

  // 4 · back to the row: a slight discrepancy, about four million of them
  const P4 = rowP(S.a08), L4 = rowL(null), BR = wt('a09', 1);
  SH.push({ t0: S.a08, t1: 1e9, draw: T => {
    cam(960, 560, lerpZ(1.0, 1.04, seg(T, S.a08, S.a08 + 6)));
    ground(90, 1830, 900); drawGroup(P4, L4, T);
    // brackets over the 28 who were never there (left and right of the two who were)
    const k = eo(seg(T, BR - .1, BR + .5));
    if (k > 0) { g.save(); g.strokeStyle = C.sig; g.lineWidth = GUIDE + 1; g.lineCap = 'round';
      const br = (x0, x1) => { const xm = (x0 + x1) / 2, w = (x1 - x0) / 2 * k; g.beginPath(); g.moveTo(xm - w, 640); g.lineTo(xm - w, 620); g.lineTo(xm + w, 620); g.lineTo(xm + w, 640); g.stroke(); };
      br(130, 150 + 13 * 55.5 + 20); br(150 + 16 * 55.5 - 20, 150 + 29 * 55.5 + 20); g.restore(); }
    scr();
    cap('CUSTOMERS', M, 150, S.a08 + .2);
    hud('A slight discrepancy.', M, 225, { size: 60, w: 600, track: -1 }, wt('a08', 4));
    if (T > BR) hud('≈ 4,000,000', M, 400, { size: 140, w: 600, col: C.sig, track: -2 }, BR, 1e9, 26);
  } });
  ev(S.a08, 'cut'); ev(BR, 'clasp', { big: 1 });
}
const hash01 = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function bankLine(x, y, s, t) {   // a plain line drawing of a bank (no logo), drawn on
  const k = eo(seg(t, 0, .6)); g.save(); g.strokeStyle = C.ink; g.lineWidth = GUIDE + 1; g.lineCap = 'round'; g.lineJoin = 'round'; g.globalAlpha = k;
  g.beginPath(); g.moveTo(x - 170 * s, y); g.lineTo(x + 170 * s, y); g.moveTo(x - 160 * s, y - 220 * s); g.lineTo(x, y - 300 * s); g.lineTo(x + 160 * s, y - 220 * s); g.closePath(); g.stroke();
  for (let i = 0; i < 4; i++) { const cx = x - 105 * s + i * 70 * s; g.beginPath(); g.moveTo(cx, y - 20 * s); g.lineTo(cx, y - 200 * s); g.stroke(); }
  g.restore();
}

function render(T) {
  T_NOW = T; scr(); paper();
  const s = SH.find(s => T >= s.t0 && T < s.t1) || SH[SH.length - 1];
  s.draw(T); scr();
  const f = 1 - seg(T, window.DUR - .5, window.DUR); if (f < 1) { g.fillStyle = C.paper; g.globalAlpha = 1 - f; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
}

Promise.all(['act1_starts.json', 'voice/words.json', 'voice/dur.json'].map(f => fetch(f).then(r => r.json()))).then(([s, w, d]) => {
  S = s; WD = w; DL = d; build();
  window.DUR = S.a09 + DL.a09 + 1.4;
  window.render = render;
  window.EV = EVS.concat([{ t: 0, type: 'meta', S, DUR: window.DUR }]).sort((a, b) => a.t - b.t);
  window.TEXTS = t => { TXT = []; render(t); const o = TXT; TXT = null; return o; };
  return FONTS_READY;
}).then(() => { window.render(0); window.READY = true; });
})();
