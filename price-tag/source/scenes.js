// Scene renderers. Each: (u, P, S) with u = seconds into the shot, P = params, S = {dur, wt(i)} (wt: local time of word i of the shot's line).
import { W, H, C, F, ctx, clamp, seg, lerp, eo, eio, back, hash, text, tw, fit, wrap, rect, rrect, line, IMG, photo, shelf, srcTag, illTag, strap, stamp, eyebrow,
  capLine, cerealBox, priceTag, esl, phone, receipt, flap, counter, band, bandText, vignette } from './engine.js';

const at = (P, S, k, def = 0) => { const v = P[k]; if (v == null) return def; return typeof v === 'string' && v[0] === 'w' ? S.wt(+v.slice(1)) : v; };
function cam(u, P, S, fn) {
  const z = P.z || [1, 1.03]; const k = clamp(u / Math.max(1, S.dur)); const s = lerp(z[0], z[1], k);
  const fx = P.fx ?? W / 2, fy = P.fy ?? H / 2;
  ctx.save(); ctx.translate(fx, fy); ctx.scale(s, s); ctx.translate(-fx, -fy); fn(); ctx.restore();
}
function bg(u, P) {
  rect(0, 0, W, H, C.bk);
  if (P.bg === 'shelf') shelf(u, P.dim ?? .66, 16, P.off || 0);
  else if (P.bg && P.bg.startsWith('img:')) { const im = IMG[P.bg.slice(4)]; if (im) { const z = P.pz || [1.04, 1.12]; photo(im, lerp(z[0], z[1], clamp(u / 8)), P.px ?? .5, P.py ?? .5); rect(0, 0, W, H, `rgba(9,9,9,${P.dim ?? .45})`); } else shelf(u, .7, 16, P.off || 0); }
  if (P.grad) { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(9,9,9,.97)'); g.addColorStop(.3, 'rgba(9,9,9,.92)'); g.addColorStop(.42, 'rgba(9,9,9,0)'); g.addColorStop(.62, 'rgba(9,9,9,0)'); g.addColorStop(.75, 'rgba(9,9,9,.9)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
  if (P.bg === 'grid') { ctx.save(); ctx.globalAlpha = .5; for (let x = 0; x < W; x += 60) rect(x, 0, 1, H, '#161616'); for (let y = 0; y < H; y += 60) rect(0, y, W, 1, '#161616'); ctx.restore(); }
}
// ———————————————— CAPTION NEWS ————————————————
// big chunked caption, lines appear at their own times (P.at: list of times or 'wN')
export function cap(u, P, S) {
  bg(u, P);
  cam(u, { z: P.z || [1, 1.02] }, S, () => {
    const L = P.t; const size = P.size || 132; const lh = size * 1.08; const n = L.length;
    const y0 = (P.y ?? (P.strap ? 430 : H / 2)) - (n - 1) * lh / 2 + size * .34; const x = P.align === 'center' ? W / 2 : (P.x ?? 150);
    L.forEach((s, i) => {
      const a = P.at ? at({ v: P.at[i] }, S, 'v') : 0; if (u < a) return;
      const k = clamp((u - a) / .12);
      ctx.save(); ctx.globalAlpha = 1; capLine(s, x, y0 + i * lh + (1 - eo(k)) * 18, size, P.align || 'left', C.ow, eo(clamp((u - a) / .2)));
      ctx.restore();
    });
    if (P.small) { const f = F.b(38); wrap(P.small, f, 1400).forEach((s, i) => text(s, P.align === 'center' ? W / 2 : x, y0 + n * lh - size * .2 + 20 + i * 50, f, C.gy, P.align || 'left')); }
  });
}
// big number + label
export function num(u, P, S) {
  bg(u, P);
  const a = at(P, S, 'a', 0); const k = eo((u - a) / (P.roll ?? .9));
  const v = P.from != null ? lerp(P.from, P.v, k) : P.v * k; const size = P.strap ? Math.min(P.size || 300, 250) : (P.size || 300); const Y = P.strap ? 200 : 330;
  cam(u, P, S, () => {
    if (P.eye) eyebrow(P.eye, 150, Y);
    const s = (P.pre || '') + (P.dec ? v.toFixed(P.dec) : Math.round(v).toLocaleString('en-US')) + (P.suf || '');
    const fs = fit(s, F.h, size, 1620); text(s, 150, Y + fs * .9, F.h(fs), P.red ? C.rd : C.ow, 'left', 2);
    if (P.label) capLine(P.label, 156, Y + fs * .9 + 120, 88, 'left');
    if (P.note) { const f = F.b(36); wrap(P.note, f, 1400).forEach((s, i) => text(s, 158, Y + fs * .9 + 195 + i * 48, f, C.gy)); }
  });
}
// three cereal boxes; P.stage = number of tags shown; P.all = all red
export function cereal(u, P, S) {
  rect(0, 0, W, H, C.bk);
  cam(u, P, S, () => {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0e0e0e'); g.addColorStop(1, '#141414'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    rect(0, 740, W, 34, '#1f1f1f'); rect(0, 774, W, 306, '#0c0c0c');
    const xs = [430, 810, 1190], prices = ['$2.99', '$3.49', '$3.69'];
    xs.forEach((x, i) => {
      const on = i < (P.stage ?? 3); const focus = P.focus === i;
      cerealBox(x, 300, 300, 440, on ? (P.focus != null && !focus ? .55 : 0) : .7);
      if (on) { const k = P.pop === i ? back((u - at(P, S, 'pa', 0)) / .25) : 1; if (k > 0) { ctx.save(); ctx.translate(x + 150, 790); ctx.scale(k, k); priceTag(-125, 0, 250, 132, prices[i], P.all || (P.pop === i) || focus, 'USD'); ctx.restore(); } }
      else { rect(x + 25, 790, 250, 132, '#161616'); }
    });
    if (P.pct) { const k = eo((u - at(P, S, 'pa', 0)) / .4); if (k > 0) { line(555, 950, 555 + (1315 - 555) * k, 950, C.rd, 6); if (k > .95) { rect(820, 960, 280, 76, C.rd); text('+23%', 960, 1020, F.h(70), C.ow, 'center', 2); } } }
  });
  srcTag(P.src || 'INSTACART · SAFEWAY, WASHINGTON, D.C. · SEPT 2025 · CR / GROUNDWORK', 140);
}
// receipts: Seattle basket
export function basket(u, P, S) {
  rect(0, 0, W, H, C.bk);
  cam(u, P, S, () => {
    const T = ['$114.34', '$119.85', '$123.93']; const xs = [250, 770, 1290];
    T.forEach((t, i) => { const a = (P.seq ? i * .35 : 0); const k = eo((u - a) / .35); if (k <= 0) return;
      ctx.save(); ctx.globalAlpha = (P.hi != null && P.hi !== i) ? .45 : 1; receipt(xs[i], 160 + (1 - k) * 60, 380, 720, 12, t, { head: 'SAME BASKET', hi: P.hi === i, sub: 'SHOPPER ' + 'ABC'[i] }); ctx.restore(); });
    if (P.diff) { const k = eo((u - at(P, S, 'da', 0)) / .4); if (k > 0) { ctx.save(); ctx.globalAlpha = k; rect(560, 470, 800, 190, C.rd); text('≈ $9.59 USD', 960, 590, F.h(110), C.ow, 'center', 2); text('BETWEEN CHEAPEST AND DEAREST', 960, 640, F.m6(22), C.ow, 'center', 2); ctx.restore(); } }
  });
  srcTag('SAFEWAY, SEATTLE · INSTACART · SEPT 2025 · USD · CR / GROUNDWORK');
  illTag('RECEIPT LAYOUT ILLUSTRATIVE · TOTALS AS REPORTED');
}
export function target5(u, P, S) {
  rect(0, 0, W, H, C.bk); bg(u, { bg: 'grid' });
  eyebrow('SAME STUDY · ANOTHER STORE', 150, 250);
  capLine('TARGET · NORTH CANTON, OHIO', 150, 360, 96, 'left');
  capLine('[5 DIFFERENT TOTALS] FOR ONE BASKET', 150, 480, 96, 'left');
  const T = ['$84.43', '$84.81', '$84.92', '$87.91', '$90.47'];
  T.forEach((t, i) => { const a = .5 + i * .18; if (u < a) return; const k = back((u - a) / .25); ctx.save(); ctx.translate(150 + i * 330 + 140, 700); ctx.scale(k, k); priceTag(-140, -70, 280, 140, t, i === 4, 'USD'); ctx.restore(); });
  srcTag('GROUNDWORK COLLABORATIVE / CONSUMER REPORTS · DEC 9, 2025');
}
// ———————————————— MECHANISM: randomized tests ————————————————
function productTile(x, y, w, price, hi) {
  rect(x, y, w, w * .9, '#262626'); rect(x + w * .3, y + w * .12, w * .4, w * .55, '#E9E5DA'); rect(x + w * .3, y + w * .12, w * .4, w * .1, C.rd);
  text(price, x + w / 2, y + w * .9 + w * .2, F.h(w * .22), hi ? C.rd : C.ow, 'center');
}
export function abtest(u, P, S) {
  rect(0, 0, W, H, C.bk); bg(u, { bg: 'grid' });
  const mode = P.mode || 'one';
  if (mode === 'one') {
    phone(760, 140, 400, 800, (w, h) => { rect(0, 0, w, h, '#151515'); text('ITEM', 30, 70, F.m6(22), C.gy, 'left', 2);
      const steps = P.steps || ['$4.00']; let p = steps[0]; (P.st || []).forEach((t, i) => { if (u >= at({ v: t }, S, 'v')) p = steps[i + 1]; });
      productTile(40, 110, w - 80, p, p !== steps[0]); });
    if (P.q) { const a = at(P, S, 'qa', 0); if (u > a) { text('?', 1420, 640, F.h(380), C.rd, 'center'); } }
  } else if (mode === 'abc') {
    const P3 = ['$4.00', '$4.50', '$5.00'], B = [[.82, .18, .62], [.71, .26, .69], [.55, .38, .64]];
    [0, 1, 2].forEach(i => { const x = 230 + i * 520;
      text('GROUP ' + 'ABC'[i], x + 160, 150, F.h(56), C.ow, 'center', 3);
      phone(x + 40, 190, 240, 470, (w, h) => { rect(0, 0, w, h, '#151515'); productTile(24, 60, w - 48, P3[i], i > 0); });
      const lab = ['BUY', 'REMOVE', 'REVENUE'];
      lab.forEach((l, j) => { const a = at({ v: (P.bars || [])[j] ?? 1 + j }, S, 'v'); const k = eo((u - a) / .6); const y = 720 + j * 80;
        text(l, x, y + 34, F.m6(22), C.gy, 'left', 2); rect(x + 150, y + 8, 300, 34, '#1c1c1c'); rect(x + 150, y + 8, 300 * B[i][j] * k, 34, j === 2 ? C.rd : C.ow); });
    });
  } else if (mode === 'grid') {
    const n = P.n || 120; const cols = Math.ceil(Math.sqrt(n * 16 / 9)); const cw = (W - 200) / cols; const rows = Math.ceil(n / cols);
    const shown = Math.floor(lerp(P.from || 6, n, eio(u / (P.grow || 3))));
    for (let i = 0; i < shown; i++) { const x = 100 + (i % cols) * cw, y = 170 + Math.floor(i / cols) * Math.min(cw, 760 / rows);
      const v = 3 + Math.floor(hash(i + Math.floor(u * 4 + hash(i) * 4) * 31) * 3) * .5; const hi = hash(i * 7 + Math.floor(u * 3)) > .8;
      rect(x + 4, y + 4, cw - 8, Math.min(cw, 760 / rows) - 8, hi ? '#2a1010' : '#1a1a1a'); text('$' + v.toFixed(2), x + cw / 2, y + Math.min(cw, 760 / rows) * .62, F.h(Math.min(cw, 760 / rows) * .38), hi ? C.rd : C.gy, 'center'); }
    if (P.label) capLine(P.label, W / 2, 1000, 84, 'center');
  }
  illTag();
}
// glossary: two practices kept distinct
export function terms(u, P, S) {
  rect(0, 0, W, H, C.bk);
  const T = P.items; const n = T.length; const w = (W - 300 - (n - 1) * 40) / n;
  T.forEach(([h, d, red], i) => { const a = at({ v: (P.at || [])[i] ?? i * .3 }, S, 'v'); const k = eo((u - a) / .3); if (k <= 0) return;
    const x = 150 + i * (w + 40); ctx.save(); ctx.globalAlpha = k;
    rect(x, 260, w, 560, red ? '#1f0b0b' : C.ch); rect(x, 260, w, 10, red ? C.rd : C.ow);
    const hs = fit(h, F.h, 84, w - 60); text(h, x + 30, 380, F.h(hs), C.ow, 'left', 1);
    const f = F.b(38); wrap(d, f, w - 60).forEach((s, j) => text(s, x + 30, 470 + j * 52, f, '#cfcdc6'));
    ctx.restore(); });
  if (P.eye) eyebrow(P.eye, 150, 220);
}
// ———————————————— NEWS PACKAGE ————————————————
export function timeline(u, P, S) {
  rect(0, 0, W, H, C.bk); bg(u, { bg: 'grid' });
  const N = P.nodes; const x0 = 230, x1 = 1690; const y = 500;
  eyebrow(P.eye || '', 150, 210);
  if (P.title) capLine(P.title, 150, 320, 92);
  const k0 = eo(u / .6); line(x0 - 60, y, x0 - 60 + (x1 - x0 + 120) * k0, y, '#3a3a3a', 4);
  N.forEach((nd, i) => {
    const x = nd.x != null ? lerp(x0, x1, nd.x) : lerp(x0, x1, N.length === 1 ? .5 : i / (N.length - 1));
    const st = P.lit?.includes(i) ? 2 : P.dim?.includes(i) ? 0 : 1; const a = at({ v: (P.at || [])[i] ?? .2 + i * .25 }, S, 'v'); if (u < a) return;
    const k = back((u - a) / .3);
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    ctx.fillStyle = st === 2 ? C.rd : st === 1 ? C.ow : '#3a3a3a'; ctx.beginPath(); ctx.arc(0, 0, st === 2 ? 22 : 16, 0, 7); ctx.fill(); ctx.restore();
    ctx.save(); ctx.globalAlpha = clamp((u - a) / .2) * (st ? 1 : .5);
    const ds = fit(nd.d, F.h, 66, 380); text(nd.d, x, y - 50, F.h(ds), st === 2 ? C.rd : C.ow, 'center', 1);
    const f = F.b(32); wrap(nd.l, f, 360).forEach((s, j) => text(s, x, y + 75 + j * 42, f, st ? '#d8d6cf' : C.gy, 'center'));
    ctx.restore();
  });
  if (P.span) { const [a, b, lab] = P.span; const xa = lerp(x0, x1, a), xb = lerp(x0, x1, b); const k = eo((u - .3) / .8); rect(xa, y - 9, (xb - xa) * k, 18, C.rd); if (lab) text(lab, (xa + xb) / 2, y + 60, F.m6(24), C.rd, 'center', 2); }
}
export function money(u, P, S) {
  rect(0, 0, W, H, C.bk); bg(u, P.bg ? P : { bg: 'grid' });
  if (P.eye) eyebrow(P.eye, 150, 260);
  const s = P.s; const cw = Math.min(118, 1560 / s.length / 1.1);
  flap(u - at(P, S, 'a', 0), s, W / 2, 400, cw, cw * 1.5, .05, P.red ? C.rd : C.ow);
  if (P.cur) text(P.cur, W / 2, 400 + cw * 1.5 + 80, F.m6(30), C.gy, 'center', 4);
  if (P.label) capLine(P.label, W / 2, 400 + cw * 1.5 + 190, 72, 'center');
}
export function quote(u, P, S) {
  rect(0, 0, W, H, C.bk); bg(u, P.bg ? P : {});
  const x = 170, mw = P.mw || 1480; const f = F.b6(P.size || 60); const lh = (P.size || 60) * 1.28;
  const L = wrap(P.q, f, mw); const k = clamp((u - .1) / .5); const oy = P.strap ? 0 : Math.max(0, (H - (L.length * lh + 60)) / 2 - 200);
  ctx.save(); ctx.translate(0, oy); if (P.eye) eyebrow(P.eye, x, 230);
  const shown = Math.ceil(L.length * eo(k * 1.6));
  rect(x - 40, 270, 8, L.length * lh + 20, C.rd);
  L.slice(0, shown).forEach((s, i) => {
    const y = 270 + lh * .8 + i * lh; text(s, x, y, f, C.ow);
    if (P.hl) for (const h of P.hl) { const j = s.indexOf(h); if (j >= 0) { const xa = x + tw(s.slice(0, j), f), xw = tw(h, f); const kk = eo((u - at({ v: P.ha ?? .9 }, S, 'v')) / .4); rect(xa, y + 10, xw * kk, 6, C.rd); } }
  });
  if (P.strike) { const a = at(P, S, 'sa', 1.5); const kk = eo((u - a) / .4); for (let i = 0; i < L.length; i++) { const y = 270 + lh * .8 + i * lh - (P.size || 60) * .3; rect(x - 10, y, (tw(L[i], f) + 20) * clamp(kk * L.length - i), 7, C.rd); } }
  if (P.by) text(P.by, x, 270 + L.length * lh + 90, F.m6(24), C.gy, 'left', 2);
  ctx.restore();
  if (P.stamp) stamp(u - at(P, S, 'sta', 1.6), P.stamp, P.sx || 1450, P.sy || 820, P.ss || 64);
  if (P.reset !== false) text('TEXT RE-SET FROM SOURCE · NOT A SCREENSHOT', W - 72, 1040, F.m(16), '#555', 'right', 1);
}
export function ledger(u, P, S) {
  rect(0, 0, W, H, C.bk); bg(u, P.bg ? P : {});
  const R = P.rows; const rh = P.rh || 120; const ch = (P.title ? 380 : 280) + R.length * rh - 140; const oy = Math.max(0, (H - ch) / 2 - 90);
  ctx.save(); ctx.translate(0, oy);
  const x = 150; if (P.eye) eyebrow(P.eye, x, 200); if (P.title) capLine(P.title, x, 305, 84);
  const y0 = P.title ? 380 : 280;
  R.forEach((r, i) => { const a = at({ v: (P.at || [])[i] ?? .15 + i * .3 }, S, 'v'); if (u < a) return; const k = eo((u - a) / .25);
    const y = y0 + i * rh; const act = P.act == null || P.act === i; ctx.save(); ctx.globalAlpha = k * (act ? 1 : .45);
    rect(x, y, 1620, rh - 14, act ? '#1c1c1c' : '#141414'); rect(x, y, 8, rh - 14, act ? C.rd : '#333');
    const lf = F.b6(Math.min(44, rh * .4)); const lw = r[1] ? 1060 : 1540;
    const ls = wrap(r[0], lf, lw); ls.slice(0, 2).forEach((s, j) => text(s, x + 40, y + (ls.length > 1 ? rh * .38 : rh * .52) + j * rh * .34, lf, C.ow));
    if (r[1]) { const vs = fit(r[1], F.h, rh * .62, 460); text(r[1], x + 1590, y + rh * .5 + vs * .32, F.h(vs), r[2] ? C.rd : C.ow, 'right', 1); }
    ctx.restore(); });
  ctx.restore();
  if (P.stamp) stamp(u - at(P, S, 'sta', 1.2), P.stamp, P.sx || 1480, P.sy || 220, P.ss || 54);
}
export function names(u, P, S) {
  rect(0, 0, W, H, C.bk); bg(u, { bg: 'grid' });
  eyebrow('FTC 6(b) ORDERS · OCT 28, 2026 · USA', 150, 190);
  const G = [['DELTA', 'UNITED', 'JETBLUE'], ['LYFT', 'UBER'], ['DOORDASH', 'INSTACART'], ['TARGET', 'WALMART']];
  let i = 0;
  G.forEach((g, r) => g.forEach((n, c) => { const a = at({ v: (P.at || [])[r] ?? r * .8 }, S, 'v') + c * .15; const x = 150 + c * 560, y = 250 + r * 165;
    rect(x, y, 520, 140, '#151515'); if (u >= a) flap(u - a, n.padEnd(9, ' '), x + 260, y + 15, 50, 110, .03); i++; }));
  if (P.note) { const k = clamp((u - at(P, S, 'na', 0)) / .2); if (k > 0) { ctx.save(); ctx.globalAlpha = k; rect(150, 930, 1620, 80, C.ow); text(P.note, 960, 985, F.h(50), C.bk, 'center', 2); ctx.restore(); } }
}
export function split(u, P, S) {
  rect(0, 0, W, H, C.bk);
  const k = eo(u / .4);
  [P.L, P.R].forEach((side, i) => { const x = i ? W / 2 + 10 : 0; const w = W / 2 - 10;
    ctx.save(); ctx.beginPath(); ctx.rect(x, 0, w, H); ctx.clip();
    rect(x, 0, w, H, side.red ? '#170707' : '#121212');
    const a = at({ v: side.a ?? i * .4 }, S, 'v'); if (u >= a) { const kk = eo((u - a) / .3);
      ctx.globalAlpha = kk;
      eyebrow(side.eye, x + 90, 230, side.red ? C.rd : C.gy, 24);
      const hs = fit(side.h, F.h, 170, w - 180); text(side.h, x + 90, 230 + hs * .95 + 20, F.h(hs), side.red ? C.rd : C.ow, 'left', 2);
      const f = F.b(38); wrap(side.d, f, w - 180).forEach((s, j) => text(s, x + 90, 520 + j * 54, f, '#d4d2cb'));
      if (side.tag) { const tf = F.m6(22); const tW = tw(side.tag, tf, 2) + 36; ctx.strokeStyle = C.ow; ctx.lineWidth = 2; ctx.strokeRect(x + 90, 860, tW, 52); text(side.tag, x + 108, 895, tf, C.ow, 'left', 2); }
    }
    ctx.restore(); });
  rect(W / 2 - 10, 0, 20, H * k, C.rd);
}
// ———————————————— LOYALTY ————————————————
export function receipts(u, P, S) {
  rect(0, 0, W, H, C.bk);
  const n = P.n || 1; const grow = P.grow ? eio(u / P.grow) : 1;
  if (n === 1) { receipt(760, 150 + (1 - eo(u / .4)) * 40, 400, 780, 14, P.total || '$—', { head: 'ONE RECEIPT', sub: P.sub || '' }); }
  else {
    const cnt = Math.floor(lerp(1, n, grow)); const cols = 26; const cw = W / cols;
    for (let i = 0; i < cnt; i++) { const c = i % cols, r = Math.floor(i / cols); const x = c * cw + 6, y = 140 + r * 120 - (P.scroll ? u * 22 : 0);
      if (y > H || y < -120) continue; rect(x, y, cw - 12, 104, hash(i * 3.7) > .92 ? '#3a1414' : '#cfcbc0'); rect(x + 8, y + 16, (cw - 28) * .7, 5, '#8d897f'); rect(x + 8, y + 30, (cw - 28) * .5, 5, '#8d897f'); rect(x + 8, y + 44, (cw - 28) * .6, 5, '#8d897f'); }
    rect(0, 0, W, H, 'rgba(9,9,9,.35)');
    if (P.years) { const yr = Math.floor(lerp(P.years[0], P.years[1], grow)); rect(150, 420, 560, 240, C.bk); text(String(yr), 180, 600, F.h(200), C.rd, 'left', 2); }
    if (P.label) { rect(0, 840, W, 150, 'rgba(9,9,9,.9)'); capLine(P.label, 150, 950, 84); }
  }
  if (P.items) { P.items.forEach((s, i) => { const a = at({ v: P.at[i] }, S, 'v'); if (u < a) return; const k = eo((u - a) / .2); ctx.save(); ctx.globalAlpha = k;
    rect(1240, 200 + i * 150, 560, 120, i === P.items.length - 1 ? C.rd : C.ow); const fs = fit(s, F.h, 54, 500); text(s, 1270, 278 + i * 150, F.h(fs), i === P.items.length - 1 ? C.ow : C.bk, 'left', 1); ctx.restore(); }); }
  illTag();
}
export function account(u, P, S) {
  rect(0, 0, W, H, C.bk); bg(u, { bg: 'grid' });
  eyebrow('AFTER AN ACCOUNT WAS CLOSED · OPC FINDINGS #2026-001 · CANADA', 150, 170);
  const rows = [['NAME', 'del'], ['EMAIL ADDRESS', 'del'], ['PHONE NUMBER', 'del'], ['MAILING ADDRESS', 'del'], ['PURCHASE TRANSACTIONS', 'keep'], ['PCid LOGIN', 'pcid']];
  rows.forEach(([n, st], i) => { const y = 220 + i * 112; const a = .2 + i * .12; if (u < a) return;
    const d = at(P, S, 'da', 1.2), kk = at(P, S, 'ka', 2.2), pc = at(P, S, 'pa', 3.2);
    const gone = st === 'del' && u > d; const kept = st === 'keep' && u > kk; const pci = st === 'pcid' && u > pc;
    rect(150, y, 1000, 92, gone ? '#101010' : '#1d1d1d'); text(n, 190, y + 60, F.h(52), gone ? '#3c3c3c' : C.ow, 'left', 2);
    if (gone) { const k = eo((u - d) / .3); rect(180, y + 44, (tw(n, F.h(52), 2) + 20) * k, 6, C.gy); text('REMOVED', 1180, y + 60, F.m6(26), C.gy, 'left', 2); }
    if (kept) { ctx.strokeStyle = C.rd; ctx.lineWidth = 5; ctx.strokeRect(146, y - 4, 1008, 100); text('KEPT', 1180, y + 60, F.h(56), C.rd, 'left', 3); }
    if (pci) { ctx.strokeStyle = C.ow; ctx.lineWidth = 3; ctx.strokeRect(146, y - 4, 1008, 100); text('KEPT UNLESS', 1180, y + 42, F.h(40), C.ow, 'left', 2); text('SPECIFICALLY REQUESTED', 1180, y + 80, F.m6(22), C.ow, 'left', 1); }
  });
  if (P.anon) { const a = at(P, S, 'aa', 4); if (u > a) { const k = eo((u - a) / .3); ctx.save(); ctx.globalAlpha = k;
    rect(150, 905, 1620, 110, '#1d1d1d'); text('LOBLAW: RETAINED DATA IS ANONYMIZED', 190, 950, F.h(40), C.ow, 'left', 1); text('COMMISSIONER: LOBLAW HAD NOT DEMONSTRATED PEOPLE COULD NOT BE REIDENTIFIED', 190, 995, F.h(34), C.rd, 'left', 1); ctx.restore(); } }
}
// ———————————————— ESL ————————————————
export function eslHero(u, P, S) {
  rect(0, 0, W, H, C.bk); if (P.bg) bg(u, P);
  cam(u, { z: P.z || [1.0, 1.05] }, S, () => {
    const w = P.ew || 900; const x = W / 2 - w / 2; const y = P.y ?? (H / 2 - w * .26 - 20);
    rect(0, y + w * .52 + 26, W, 60, '#1a1a1a');
    let price = P.p || '$3.49'; let flash = false;
    if (P.ch) { const ta = at(P, S, 'ca', 1.5); if (u > ta) { price = P.ch; } flash = u > ta - .12 && u < ta + .12 && Math.floor(u * 25) % 2 === 0; }
    if (P.qa != null) { const ta = at(P, S, 'qa', 2); if (u > ta + .25) price = '?'; flash = flash || (u > ta && u < ta + .25 && Math.floor(u * 25) % 2 === 0); }
    esl(x, y, w, price, { name: P.name || 'ITEM · 1 UNIT', unit: P.unit, flash, q: price === '?', promo: P.promo });
  });
  if (P.tag !== false) illTag(P.tagS || 'GENERIC LABEL · ILLUSTRATIVE');
}
export function eslWall(u, P, S) {
  rect(0, 0, W, H, C.bk);
  const cols = 9, rows = 5, w = 180; const k = P.ripple ? u : 99;
  for (let r = 0; r < rows; r++) { rect(0, 150 + r * 180 + 96, W, 18, '#1a1a1a'); for (let c = 0; c < cols; c++) {
    const x = 70 + c * 200, y = 150 + r * 180; const d = Math.hypot(c - 4, r - 2) * .12; const fl = P.ripple && k > d + .5 && k < d + .7 && Math.floor(u * 25) % 2 === 0;
    const v = P.ripple && k > d + .6 ? (2 + hash(c * 9 + r) * 6 + .19).toFixed(2) : (2 + hash(c * 9 + r) * 6).toFixed(2); esl(x, y, w, '$' + v, { name: false, flash: fl }); } }
  rect(0, 0, W, H, `rgba(9,9,9,${P.dim ?? .35})`);
  if (P.big) { const a = at(P, S, 'a', .3); if (u > a) { const kk = eo((u - a) / 1); rect(110, 330, 1240, 400, 'rgba(9,9,9,.9)');
    text(Math.round(1099 * kk).toLocaleString('en-US') + '+', 150, 560, F.h(260), C.ow, 'left', 2); capLine('[LOBLAW GROCERY STORES] WITH ESLs', 156, 680, 64); } }
  if (P.src) srcTag(P.src);
  illTag(P.ill || 'GENERIC LABELS · ILLUSTRATIVE');
}
// ———————————————— BREAD / MARKET ————————————————
export function split500(u, P, S) {
  rect(0, 0, W, H, C.bk); bg(u, { bg: 'grid' });
  eyebrow('BREAD CLASS ACTION · LOBLAW & GEORGE WESTON · CANADA · CAD', 150, 230);
  const x = 150, w = 1620, y = 420, h = 170; const k = eo(u / .7);
  rect(x, y, w * k, h, '#2a2a2a');
  const s1 = at(P, S, 's1', .8), s2 = at(P, S, 's2', 2);
  text('$500M', x, y - 40, F.h(110), C.ow, 'left', 2);
  if (u > s1) { const kk = eo((u - s1) / .4); rect(x, y, w * 96 / 500 * kk, h, C.gy); text('$96M', x + 20, y + 120, F.h(90), C.bk, 'left'); text('ALREADY PAID AS', x, y + h + 60, F.m6(24), C.gy, 'left', 2); text('GIFT CARDS', x, y + h + 96, F.m6(24), C.gy, 'left', 2); }
  if (u > s2) { const kk = eo((u - s2) / .5); const xa = x + w * 96 / 500 + 8; rect(xa, y, (w - (xa - x)) * kk, h, C.rd); text('$404M', xa + 30, y + 120, F.h(90), C.ow, 'left'); text('PAID INTO THE SETTLEMENT', xa, y + h + 60, F.m6(24), C.rd, 'left', 2); }
  if (P.closed) { const a = at(P, S, 'ca', 3); stamp(u - a, 'CLAIMS PERIOD CLOSED · DEC 12, 2025', 1180, 880, 44, -.04, C.ow); }
  srcTag('COURT-APPROVED 2025 · ONTARIO & QUEBEC', 140);
}
export function chains(u, P, S) {
  rect(0, 0, W, H, C.bk);
  const N = ['LOBLAW', 'SOBEYS', 'METRO', 'COSTCO', 'WALMART'];
  if (!P.banners) {
    eyebrow('WHERE MOST CANADIANS BUY GROCERIES · COMPETITION BUREAU, 2023', 150, 170);
    N.forEach((n, i) => { const a = .2 + i * .25; if (u < a) return; const k = eo((u - a) / .2); const y = 230 + i * 160;
      band(W / 2, y + 60, 2600, 130, i === 0 ? C.rd : (i % 2 ? '#1a1a1a' : '#222'), k, 0); text(n, 150 + (1 - k) * -80, y + 108, F.h(130), C.ow, 'left', 6); });
  } else {
    const B = ['NO FRILLS', 'MAXI', 'REAL CANADIAN SUPERSTORE', 'YOUR INDEPENDENT GROCER', 'ZEHRS', 'PROVIGO', 'FORTINOS', 'LOBLAWS', 'T&T SUPERMARKET'];
    eyebrow('ONE GROUP · MANY BANNERS · LOBLAW COMPANIES (SELECTION)', 150, 170);
    B.forEach((n, i) => { const a = .1 + i * .14; if (u < a) return; const y = 200 + i * 86; const k = eo((u - a) / .2);
      rect(150, y, 1000 * k, 72, i % 2 ? '#1c1c1c' : '#232323'); text(n, 180, y + 56, F.h(56), C.ow, 'left', 3); });
    const a = at(P, S, 'oa', 1.8); if (u > a) { const k = eo((u - a) / .4); band(1520, 560, 900, 220, C.rd, k); bandText(1520, 560, 'SAME OWNER', 110, C.ow); }
  }
}
// ———————————————— PROFILING ————————————————
export function surplus(u, P, S) {
  rect(0, 0, W, H, C.bk); bg(u, { bg: 'grid' });
  // coat silhouette (simple)
  ctx.save(); ctx.translate(380, 300); ctx.fillStyle = '#2c2c2c';
  ctx.beginPath(); ctx.moveTo(-60, 0); ctx.lineTo(60, 0); ctx.lineTo(150, 60); ctx.lineTo(190, 420); ctx.lineTo(130, 430); ctx.lineTo(110, 180); ctx.lineTo(120, 560); ctx.lineTo(-120, 560); ctx.lineTo(-110, 180); ctx.lineTo(-130, 430); ctx.lineTo(-190, 420); ctx.lineTo(-150, 60); ctx.closePath(); ctx.fill();
  rect(-4, 20, 8, 540, '#111'); for (let i = 0; i < 5; i++) { ctx.fillStyle = '#555'; ctx.beginPath(); ctx.arc(20, 80 + i * 100, 9, 0, 7); ctx.fill(); }
  ctx.restore();
  const base = 860, sc = 2; const x0 = 800;
  const a1 = at(P, S, 'a1', 0), a2 = at(P, S, 'a2', .6), a3 = at(P, S, 'a3', 1.4);
  if (u > a1) { const k = eo((u - a1) / .5); rect(x0, base - 300 * sc * k, 300, 300 * sc * k, '#3a3a3a'); text('$300', x0 + 150, base - 300 * sc * k - 20, F.h(80), C.ow, 'center'); text('YOU WOULD PAY', x0 + 150, base + 50, F.m6(24), C.gy, 'center', 2); }
  if (u > a2) { const k = eo((u - a2) / .5); rect(x0 + 400, base - 200 * sc * k, 300, 200 * sc * k, C.ow); text('$200', x0 + 550, base - 200 * sc * k - 20, F.h(80), C.ow, 'center'); text('THE PRICE', x0 + 550, base + 50, F.m6(24), C.gy, 'center', 2); }
  if (u > a3) { const k = eo((u - a3) / .5); rect(x0 + 400, base - 300 * sc, 300, 100 * sc * k, C.rd); if (k > .9) { text('$100', x0 + 550, base - 300 * sc + 125, F.h(80), C.ow, 'center'); text(P.gap || 'CONSUMER SURPLUS', x0 + 740, base - 300 * sc + 110, F.h(48), C.rd, 'left', 2); } line(x0, base - 300 * sc, x0 + 1020, base - 300 * sc, '#555', 2); }
  rect(x0 - 20, base, 1080, 4, C.gy);
  illTag('ILLUSTRATIVE · ANY CURRENCY');
}
export function datalist(u, P, S) {
  rect(0, 0, W, H, C.bk);
  eyebrow('FTC · SURVEILLANCE PRICING STUDY · PRELIMINARY FINDINGS · JAN 17, 2025 · USA', 150, 170);
  const T = P.items || ['LOCATION', 'DEMOGRAPHICS', 'BROWSING HISTORY', 'MOUSE MOVEMENTS ON A WEBPAGE', 'PRODUCTS LEFT IN AN ONLINE CART'];
  T.forEach((s, i) => { const a = at({ v: (P.at || [])[i] ?? .2 + i * .35 }, S, 'v'); if (u < a) return; const k = eo((u - a) / .25); const y = 230 + i * 120;
    const red = (P.red || []).includes(i); ctx.save(); ctx.globalAlpha = k; rect(150, y, 1100, 100, red ? C.rd : '#1d1d1d'); text(s, 190, y + 70, F.h(60), C.ow, 'left', 2); ctx.restore(); });
  if (P.clients) { const a = at(P, S, 'ca', 2); if (u > a) { const k = eo((u - a) / .8); text('≥ ' + Math.round(250 * k), 1340, 520, F.h(240), C.ow, 'left', 2); capLine('[CLIENTS]', 1350, 620, 72); text('OF THE INTERMEDIARIES STUDIED', 1350, 680, F.m6(22), C.gy, 'left', 1); } }
  text('EXAMPLES NAMED BY THE FTC · NOT EVERY CLIENT USED EVERY SOURCE', 150, 1010, F.m(19), C.gy, 'left', 1);
}
export function nessie(u, P, S) {
  rect(0, 0, W, H, C.bk); bg(u, { bg: 'grid' });
  eyebrow('PROJECT NESSIE · AS ALLEGED BY THE FTC · FTC v. AMAZON (2023)', 150, 170);
  const x0 = 200, x1 = 1700, yb = 880, sc = 170; const T = P.T || 8; const tt = clamp(u / T) * 8;
  const lead = t => t < 2 ? 0 : t < 6 ? 2 : (P.back ? (t < 6.6 ? 2 : 0.6) : 2);
  const fol = (t, d) => t < 2 + d ? 0 : t < 6 ? 2 : (P.back ? 0 : 2);
  const draw = (fn, col, lw, d) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); for (let i = 0; i <= 200; i++) { const t = i / 200 * 8; if (t > tt) break; const x = lerp(x0, x1, t / 8), y = yb - 120 - fn(t, d) * sc; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke(); };
  if (!P.back) { draw(fol, '#7a7a7a', 5, .8); draw(fol, '#5a5a5a', 5, 1.3); }
  else { draw((t) => t < 2.8 ? 0 : 0, '#7a7a7a', 5); draw((t) => 0, '#5a5a5a', 5); }
  draw(lead, C.rd, 8);
  text('LEADER', x0, yb + 50, F.m6(22), C.rd, 'left', 2); text('COMPETITORS', x0 + 200, yb + 50, F.m6(22), C.gy, 'left', 2);
  if (P.cap) capLine(P.cap, 150, 330, 84);
  illTag('MECHANISM AS ALLEGED · ILLUSTRATIVE');
  if (P.stamp) stamp(u - at(P, S, 'sta', 1), 'ALLEGATION', 1500, 300, 70);
}
// ———————————————— MONTAGE ————————————————
// diagonal bands with slam words: P.w = [[text, color, at]]
export function bands(u, P, S) {
  rect(0, 0, W, H, P.paper ? C.ow : C.bk);
  if (P.img && IMG[P.img]) { ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-18 * Math.PI / 180); ctx.beginPath(); ctx.rect(-1400, -260, 2800, 520); ctx.restore(); ctx.save(); ctx.clip(); photo(IMG[P.img], 1.05 + u * .01); ctx.restore(); }
  const L = P.bw; const n = L.length;
  L.forEach(([s, col, a0], i) => { const a = at({ v: a0 ?? i * .35 }, S, 'v'); if (u < a) return; const k = eo((u - a) / .18);
    const cy = H / 2 + (i - (n - 1) / 2) * (P.gap || 250); const cx = W / 2 + (i - (n - 1) / 2) * 80;
    band(cx, cy, 2800, P.th || 200, col === C.ow ? C.ow : col, k); const tc = col === C.ow ? C.bk : C.ow;
    if (k > .6) { const fs = fit(s, F.h, (P.th || 200) * .8, 1500); bandText(cx, cy, s, fs, tc); } });
  if (P.ill) illTag(P.ill);
}
export function slam(u, P, S) {
  const a = at(P, S, 'a', 0); rect(0, 0, W, H, P.bgc || C.bk); if (u < a) return;
  const k = clamp((u - a) / .1); const sh = u - a < .15 ? (hash(Math.floor(u * 60)) - .5) * 16 : 0;
  ctx.save(); ctx.translate(W / 2 + sh, H / 2); ctx.scale(lerp(1.25, 1, eo(k)), lerp(1.25, 1, eo(k)));
  const L = P.t; const size = P.size || 260;
  L.forEach((s, i) => { const fs = fit(s.replace(/[\[\]]/g, ''), F.h, size, 1700); capLine(s, 0, (i - (L.length - 1) / 2) * fs * 1.0 + fs * .34, fs, 'center', P.col || C.ow); });
  ctx.restore();
  if (P.sub) text(P.sub, W / 2, 980, F.m6(24), C.gy, 'center', 3);
}
export function formula(u, P, S) {
  rect(0, 0, W, H, C.bk);
  const [A, B, Cc] = P.t; const a1 = at(P, S, 'a1', 0), a2 = at(P, S, 'a2', 1), a3 = at(P, S, 'a3', 2);
  const box = (s, x, col, a) => { if (u < a) return; const k = back((u - a) / .25); ctx.save(); ctx.translate(x, 470); ctx.scale(k, k); rect(-270, -170, 540, 340, col); const f = F.h(64); wrap(s, f, 460).forEach((l, i, arr) => text(l, 0, (i - (arr.length - 1) / 2) * 70 + 22, f, col === C.ow ? C.bk : C.ow, 'center', 2)); ctx.restore(); };
  box(A, 380, C.ch, a1); if (u > a2) text('+', 700, 500, F.h(140), C.ow, 'center'); box(B, 1020, C.ch, a2);
  if (u > a3) { text('→', 1330, 505, F.h(140), C.rd, 'center'); box(Cc, 1620, C.rd, a3); }
  if (P.sub) text(P.sub, W / 2, 800, F.b(40), C.gy, 'center');
  if (P.ill) illTag(P.ill);
}
// shopper dots: 437 shoppers comparing screens
export function dots(u, P, S) {
  rect(0, 0, W, H, C.bk);
  const n = 437, cols = 31; const s = 46; const x0 = (W - cols * s) / 2, y0 = 190;
  const lit = Math.floor(lerp(0, n, eio(u / (P.grow || 3))));
  for (let i = 0; i < n; i++) { const x = x0 + (i % cols) * s, y = y0 + Math.floor(i / cols) * s; const on = P.alone ? i === 218 : i < lit;
    ctx.fillStyle = on ? (P.alone ? C.rd : (hash(i * 3.1) < .33 ? C.rd : C.ow)) : '#262626'; rrect(x + 8, y + 4, 24, 38, 5); ctx.fill(); }
  if (P.cap) { rect(0, 900, W, 140, 'rgba(9,9,9,.85)'); capLine(P.cap, W / 2, 995, 80, 'center'); }
  if (!P.alone) illTag('ONE ICON = ONE PARTICIPANT · COLOURS ILLUSTRATIVE', 72, 150);
}
// price vs total (fees)
export function fees(u, P, S) {
  rect(0, 0, W, H, C.bk); bg(u, { bg: 'grid' });
  const R = [['MILK', '$4.00', 0], ['DELIVERY', '+ FEE', 1], ['SERVICE', '+ FEE', 1], ['SUBSCRIPTION', '+ $/MO', 1]];
  R.forEach(([n, v, red], i) => { const a = at({ v: (P.at || [])[i] ?? i * .5 }, S, 'v'); if (u < a) return; const k = eo((u - a) / .25); const y = 230 + i * 130;
    ctx.save(); ctx.globalAlpha = k; rect(150, y, 960, 110, i ? '#1c1c1c' : C.ow); text(n, 190, y + 76, F.h(64), i ? C.ow : C.bk, 'left', 2); text(v, 1080, y + 76, F.h(64), red ? C.rd : C.bk, 'right', 1); ctx.restore(); });
  const tot = (P.at || []).filter(a => u >= at({ v: a }, S, 'v')).length; const h = 120 + tot * 110;
  rect(1300, 860 - h, 380, h, C.rd); text('TOTAL', 1490, 860 - h + 70, F.h(60), C.ow, 'center', 3); rect(1300, 860, 380, 4, C.gy);
  text('WHAT YOU PAY', 1490, 920, F.m6(24), C.gy, 'center', 2);
  illTag('ILLUSTRATIVE · NOT INSTACART DATA');
}
export function checklist(u, P, S) {
  rect(0, 0, W, H, C.bk);
  if (P.eye) eyebrow(P.eye, 150, 180);
  P.items.forEach((s, i) => { const a = at({ v: (P.at || [])[i] ?? i * .4 }, S, 'v'); if (u < a) return; const k = eo((u - a) / .15); const y = 230 + i * 150;
    ctx.save(); ctx.globalAlpha = k; ctx.translate((1 - k) * -60, 0);
    rect(150, y, 120, 120, C.rd); text(String((P.n0 || 1) + i).padStart(2, '0'), 210, y + 86, F.h(76), C.ow, 'center');
    rect(290, y, 1480, 120, '#1c1c1c'); const fs = fit(s, F.h, 70, 1420); text(s, 330, y + 84, F.h(fs), C.ow, 'left', 1); ctx.restore(); });
  if (P.tag) srcTag(P.tag);
}
export function title(u, P, S) {
  rect(0, 0, W, H, C.bk);
  const a = at(P, S, 'a', 0); if (u < a) return;
  const k = clamp((u - a) / .08);
  ctx.save(); ctx.globalAlpha = k;
  const f = F.h(P.size || 190); const s1 = 'ENSH', s2 = '*', s3 = 'TTIFICATION'; const tot = tw(s1 + s2 + s3, f, 8); let x = W / 2 - tot / 2; const y = H / 2 + (P.sub ? 10 : 60);
  x += text(s1, x, y, f, C.ow, 'left', 8); x += text(s2, x, y, f, C.rd, 'left', 8); text(s3, x, y, f, C.ow, 'left', 8);
  if (P.sub) { const b = at(P, S, 'b', .5); if (u > b) text(P.sub, W / 2, y + 110, F.h(70), P.subc || C.ow, 'center', 10); }
  ctx.restore();
}
export function black() { rect(0, 0, W, H, C.bk); }
