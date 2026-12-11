// ENSH*TTIFICATION — The Death of the Price Tag · timeline + render
import { W, H, C, F, setCtx, ctx, clamp, eo, lerp, hash, rect, text, TX, resetTX, makeGrain, grain, vignette, makeShelf, bug, srcTag, illTag, strap, IMG, capLine, fit, tw } from './engine.js';
import * as SC0 from './scenes.js';
import * as WD from './world.js';
import { CUT, CH } from './cut2.js';
const SC = { ...SC0, ...WD };

const cv = document.getElementById('c'); setCtx(cv.getContext('2d'));
const GRID = .25;                                     // 120 BPM half-beat
const snap = t => Math.round(t / GRID) * GRID;
let LINES = [], DUR = 0; const LS = {}; const SH = []; const EVS = [];
const ev = (t, type, o = {}) => EVS.push({ t: Math.round(t * 1000) / 1000, type, ...o });

function wordTimes(L, dur) {
  const ws = L.text.split(' '); const wt = ws.map(w => w.length + 1 + (/[,;:]$/.test(w) ? 5 : /[.?!]$/.test(w) ? 8 : 0));
  const tot = wt.reduce((a, b) => a + b, 0); const lead = .08; let acc = 0;
  return ws.map((w, i) => { const s = lead + (dur - lead - .1) * acc / tot; acc += wt[i]; return s; });
}
function gapAfter(L, N) {
  if (!N) return 0; if (N.ch !== L.ch) return L.ch === 1 ? 2.0 : .9;
  const extra = { n01_01: .1, n01_04: .25, n01_05: .1, c01_12: .2, n02_01: .1, c02_11: .2, c03_09: .2, c04_08: .15, c04_16: .25, c05_17: .2, c07_05: .15, c07_15: .2, c09_11: .1, c09_19: .2, c11_04: .25, c11_07: .2, c11_13: .3, c11_16: .4, c11_18: .3, c11_19: .2 };
  const end = L.sub.trim().slice(-1); return .14 + (end === '?' ? .12 : 0) + (extra[L.id] || 0);
}
function build(lines, dur) {
  let t = .35; LINES = lines;
  lines.forEach((L, i) => { const d = dur[L.id]; t = snap(t); LS[L.id] = { t0: t, d, ch: L.ch, wt: wordTimes(L, d) }; ev(t, 'vo', { id: L.id }); t += d + gapAfter(L, lines[i + 1]); });
  const last = lines[lines.length - 1]; const endV = LS[last.id].t0 + LS[last.id].d;
  // shots
  CUT.forEach(([id, kind, P], i) => {
    const l = LS[id]; let t0 = P.w ? snap(l.t0 + l.wt[P.w] - .05) : l.t0;
    const first = !P.w && (i === 0 || LS[CUT[i - 1][0]].ch !== l.ch);
    if (first && i > 0) t0 = l.t0 - .45;
    SH.push({ id, kind, P: first && l.ch > 1 ? { tr: 'band', ...P, chap: CH[l.ch] } : P, t0, ch: l.ch, base: P.w ? l.wt[P.w] - (t0 - l.t0) : (l.t0 - t0) });
  });
  // title sting after the cold open
  const c1end = LS.n01_09.t0 + LS.n01_09.d; const sting = { id: 'n01_09', kind: 'title', P: { sub: 'THE DEATH OF THE PRICE TAG', b: .5, size: 170, subc: C.rd }, t0: snap(c1end + .2), ch: 1, base: 0 };
  const k2 = SH.findIndex(s => s.id === 'c01_06'); SH.splice(k2, 0, sting);
  // ending: ESL "?" → black → title
  const tb = snap(endV + .6); SH.push({ id: last.id, kind: 'black', P: {}, t0: tb, ch: 10, base: 0 });
  const tt = tb + 1.5; SH.push({ id: last.id, kind: 'title', P: { sub: 'WHY EVERYTHING GOT WORSE.', b: 1.2, size: 170 }, t0: tt, ch: 10, base: 0 });
  DUR = tt + 7.5;
  SH.forEach((s, i) => { s.t1 = i + 1 < SH.length ? SH[i + 1].t0 : DUR; s.dur = s.t1 - s.t0; });
  // events for the mix
  SH.forEach(s => {
    const P = s.P; const T = v => (typeof v === 'string' && v[0] === 'w') ? LS[s.id].t0 + LS[s.id].wt[+v.slice(1)] : s.t0 + (v || 0);
    ev(s.t0, 'cut', { kind: s.kind, ch: s.ch });
    if (P.tr) ev(s.t0, 'wipe', { style: P.tr });
    if (s.kind === 'slam') ev(s.t0 + .02, 'slam');
    if (s.kind === 'money' || s.kind === 'names') ev(s.t0 + .05, 'flap', { dur: 1.2 });
    if (P.stamp && typeof P.stamp === 'string') { const v = P.sta ?? 1.2; if (!(typeof v === 'number' && v < 0)) ev(T(v), 'stamp'); }
    if (s.kind === 'cereal' && P.pop != null) ev(T(P.pa || 0), 'pop');
    if (s.kind === 'eslHero' && (P.ch || P.qa)) ev(T(P.ca || P.qa), 'eink');
    if (s.kind === 'eslWall' && P.ripple) ev(s.t0 + .5, 'eink');
    if (s.kind === 'title') ev(s.t0, 'title');
    if (s.kind === 'black') ev(s.t0, 'black');
  });
  ev(LS.n01_01.t0, 'open');
  SH.forEach(s => { if (s.P.chap) ev(s.t0, 'chap', { ch: s.ch }); });
}
// local word time for a shot (relative to shot start)
function mkS(s) {
  const l = LS[s.id];
  return { dur: s.dur, wt: i => (l.t0 + l.wt[i]) - s.t0, lt: id => LS[id].t0 - s.t0 };
}
const PUNCH = new Set(['cap', 'quote', 'ledger', 'checklist', 'num', 'split', 'terms', 'timeline', 'money', 'datalist', 'formula', 'names', 'eslWall']);
function chapCard(u, label) {
  if (u > 1.5) return; const [n, name] = label.split(' · ');
  const kin = eo(clamp(u / .25)), kout = eo(clamp((u - 1.15) / .3)); const x = lerp(-900, 0, kin) - kout * 1200;
  ctx.save(); ctx.translate(x, 0); rect(0, 380, 1100, 300, C.rd); text(n, 120, 520, F.h(120), C.bk, 'left', 2); text(name, 120, 630, F.h(110), C.ow, 'left', 3); ctx.restore();
}
function drawShot(s, t) {
  const u = t - s.t0; const fn = SC[s.kind]; if (!fn) { rect(0, 0, W, H, '#300'); return; }
  const S = mkS(s);
  ctx.save();
  if (PUNCH.has(s.kind) && s.dur > 3.6) { const k = eo(clamp((u - s.dur * .5) / .12)); const z = 1 + .055 * k; ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2); }
  fn(u, s.P, S); ctx.restore();
  if (s.P.ocap) { const a = s.P.oca != null ? WD.T(S, s.P.oca) : .3; if (u > a) { const k = eo(clamp((u - a) / .25)); ctx.save(); ctx.globalAlpha = k;
    rect(0, 880, W, 200, 'rgba(9,9,9,.78)'); const fs = s.P.ocs || 72; capLine(s.P.ocap, W / 2, 985 + (1 - k) * 20, fs, 'center'); ctx.restore(); } }
  if (s.P.chap) chapCard(u, s.P.chap);
  if (s.P.strap) { const [a, b, c] = s.P.strap; strap(u - .2, a, b, c); }
  if (s.P.src && s.kind !== 'cereal') srcTag(s.P.src, s.P.srcY || 1010);
  if (s.ch > 1 || s.kind !== 'title') { if (!(s.ch === 1) && !['title', 'black', 'slam'].includes(s.kind)) bug(CH[s.ch]); }
}
function findShot(t) { let lo = 0, hi = SH.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (SH[m].t0 <= t) lo = m; else hi = m - 1; } return lo; }
function render(t) {
  resetTX(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (t < SH[0].t0) { rect(0, 0, W, H, C.bk); }
  const i = findShot(t); const s = SH[i];
  drawShot(s, t);
  // wipes into this shot: old shot shows on the far side of the band
  const tr = s.P.tr; const u = t - s.t0;
  if (tr && i > 0 && u < .45) {
    const k = eo(u / .45); const prev = SH[i - 1];
    if (tr === 'band') { const bx = lerp(-260, W + 40, k);
      ctx.save(); ctx.beginPath(); ctx.rect(bx + 260, 0, W, H); ctx.clip(); drawShot(prev, t); ctx.restore(); rect(bx, 0, 260, H, C.rd); rect(bx + 240, 0, 20, H, C.ow); }
    else { const bx = lerp(-900, W + 900, k); ctx.save(); ctx.beginPath(); const sk = Math.tan(18 * Math.PI / 180) * H;
      ctx.moveTo(bx + 300, 0); ctx.lineTo(W + 2000, 0); ctx.lineTo(W + 2000, H); ctx.lineTo(bx + 300 - sk, H); ctx.closePath(); ctx.clip(); drawShot(prev, t); ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.moveTo(bx, 0); ctx.lineTo(bx + 300, 0); ctx.lineTo(bx + 300 - sk, H); ctx.lineTo(bx - sk, H); ctx.closePath(); ctx.fillStyle = C.rd; ctx.fill(); ctx.restore(); }
  }
  if (!['title', 'black'].includes(s.kind)) vignette(.38);
  grain(t, .05);
  // final fade
  if (t > DUR - 1.2) rect(0, 0, W, H, `rgba(9,9,9,${clamp((t - (DUR - 1.2)) / 1.1)})`);
}
window.render = render; window.TEXTS = t => { render(t); return TX; };
(async () => {
  const [lines, dur] = await Promise.all([fetch('lines.json').then(r => r.json()), fetch('voice2/dur.json').then(r => r.json())]);
  let man = []; try { man = await fetch('assets/manifest.json').then(r => r.json()); } catch (e) { }
  await Promise.all(man.map(n => new Promise(ok => { const im = new Image(); im.onload = () => { IMG[n] = im; ok(); }; im.onerror = ok; im.src = `assets/${n}.jpg`; })));
  await Promise.all([F.h(40), F.h6(40), F.b(40), F.b6(40), F.m(40), F.m6(40)].map(f => document.fonts.load(f, 'Aa$1')));
  makeGrain(); makeShelf(); build(lines, dur);
  window.DUR = DUR; window.EV = EVS.sort((a, b) => a.t - b.t); window.SHOTS = SH.map(s => ({ id: s.id, kind: s.kind, t0: s.t0, t1: s.t1 })); window.LT = LS;
  render(0); window.READY = true;
})();
