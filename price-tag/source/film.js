// ENSH*TTIFICATION — The Death of the Price Tag · timeline + render
import { W, H, C, F, setCtx, ctx, clamp, eo, lerp, hash, rect, text, TX, resetTX, makeGrain, grain, vignette, makeShelf, bug, srcTag, illTag, strap, IMG } from './engine.js';
import * as SC from './scenes.js';
import { CUT, CH } from './cut.js';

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
  if (!N) return 0; if (N.ch !== L.ch) return L.ch === 1 ? 4.2 : 2.6;
  const extra = { c01_03: .3, c01_05: .9, c01_12: .4, c01_19: .6, c02_03: .5, c02_11: .5, c03_11: .5, c04_08: .3, c04_16: .5, c05_17: .4, c06_04: .4, c06_09: .3, c07_06: .4, c08_10: .4, c09_06: .3, c09_19: .3, c10_16: .4, c10_19: .3, c11_07: .5, c11_13: .6, c11_16: .9, c11_18: .6, c11_19: .2 };
  const end = L.sub.trim().slice(-1); return .42 + (end === '?' ? .2 : 0) + (extra[L.id] || 0);
}
function build(lines, dur) {
  let t = 1.0; LINES = lines;
  lines.forEach((L, i) => { const d = dur[L.id]; t = snap(t); LS[L.id] = { t0: t, d, ch: L.ch, wt: wordTimes(L, d) }; ev(t, 'vo', { id: L.id }); t += d + gapAfter(L, lines[i + 1]); });
  const last = lines[lines.length - 1]; const endV = LS[last.id].t0 + LS[last.id].d;
  // shots
  CUT.forEach(([id, kind, P], i) => {
    const l = LS[id]; let t0 = P.w ? snap(l.t0 + l.wt[P.w] - .05) : l.t0;
    const first = !P.w && (i === 0 || CUT[i - 1][0].slice(0, 3) !== id.slice(0, 3));
    if (first && i > 0 && l.ch > 1) t0 = l.t0 - .5;
    SH.push({ id, kind, P, t0, ch: l.ch, base: P.w ? l.wt[P.w] - (t0 - l.t0) : (l.t0 - t0) });
  });
  // title sting after the cold open
  const c1end = LS.c01_19.t0 + LS.c01_19.d; const sting = { id: 'c01_19', kind: 'title', P: { sub: 'THE DEATH OF THE PRICE TAG', b: .9, size: 170, subc: C.rd }, t0: snap(c1end + .5), ch: 1, base: 0 };
  const k2 = SH.findIndex(s => s.id === 'c02_01'); SH.splice(k2, 0, sting);
  // ending: ESL "?" → black → title
  const tb = snap(endV + .6); SH.push({ id: last.id, kind: 'black', P: {}, t0: tb, ch: 11, base: 0 });
  const tt = tb + 1.5; SH.push({ id: last.id, kind: 'title', P: { sub: 'WHY EVERYTHING GOT WORSE.', b: 1.2, size: 170 }, t0: tt, ch: 11, base: 0 });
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
  ev(LS.c01_01.t0, 'open');
}
// local word time for a shot (relative to shot start)
function mkS(s) {
  const l = LS[s.id];
  return { dur: s.dur, wt: i => (l.t0 + l.wt[i]) - s.t0 };
}
function drawShot(s, t) {
  const u = t - s.t0; const fn = SC[s.kind]; if (!fn) { rect(0, 0, W, H, '#300'); return; }
  ctx.save(); fn(u, s.P, mkS(s)); ctx.restore();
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
  const [lines, dur] = await Promise.all([fetch('lines.json').then(r => r.json()), fetch('voice/dur.json').then(r => r.json())]);
  let man = []; try { man = await fetch('assets/manifest.json').then(r => r.json()); } catch (e) { }
  await Promise.all(man.map(n => new Promise(ok => { const im = new Image(); im.onload = () => { IMG[n] = im; ok(); }; im.onerror = ok; im.src = `assets/${n}.jpg`; })));
  await Promise.all([F.h(40), F.h6(40), F.b(40), F.b6(40), F.m(40), F.m6(40)].map(f => document.fonts.load(f, 'Aa$1')));
  makeGrain(); makeShelf(); build(lines, dur);
  window.DUR = DUR; window.EV = EVS.sort((a, b) => a.t - b.t); window.SHOTS = SH.map(s => ({ id: s.id, kind: s.kind, t0: s.t0, t1: s.t1 })); window.LT = LS;
  render(0); window.READY = true;
})();
