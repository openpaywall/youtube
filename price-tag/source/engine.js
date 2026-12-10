// ENSH*TTIFICATION — The Death of the Price Tag · drawing engine (Canvas 2D, deterministic)
// One editorial system: Caption News (evidence) · Broadcast News Package (institutions) · Constructivist Montage (mechanism).
export const W = 1920, H = 1080;
export const C = { bk: '#090909', ow: '#F1EFE8', rd: '#FF0808', ch: '#252525', gy: '#777777', ch2: '#161616', ch3: '#1d1d1d', paper: '#E6E3DA', eink: '#D9D7CF' };
export const F = {
  h: s => `800 ${s}px BC`, h6: s => `600 ${s}px BC`, b: s => `500 ${s}px BS`, b6: s => `600 ${s}px BS`, m: s => `500 ${s}px PM`, m6: s => `600 ${s}px PM`,
};
export let ctx = null; export function setCtx(c) { ctx = c; }
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const lerp = (a, b, k) => a + (b - a) * k;
export const eo = x => 1 - Math.pow(1 - clamp(x), 3);
export const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const back = x => { x = clamp(x); const s = 1.7; return 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2); };
export function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

// —— text registry for readcheck ——
export let TX = []; export function resetTX() { TX = []; }
let tid = 0;
export function text(s, x, y, font, color, align = 'left', ls = 0) {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.letterSpacing = ls + 'px'; ctx.fillText(s, x, y);
  const w = ctx.measureText(s).width; ctx.letterSpacing = '0px';
  if (ctx.globalAlpha > .5 && s.trim()) {
    const m = ctx.getTransform(); const x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2; const fs = parseInt(font.match(/(\d+(\.\d+)?)px/)[1]);
    const p0 = m.transformPoint({ x: x0, y: y - fs * .78 }), p1 = m.transformPoint({ x: x0 + w, y: y + fs * .12 });
    TX.push({ id: 't' + (tid++ % 100000), text: s, x0: Math.min(p0.x, p1.x), y0: Math.min(p0.y, p1.y), x1: Math.max(p0.x, p1.x), y1: Math.max(p0.y, p1.y) });
  }
  return w;
}
export function tw(s, font, ls = 0) { ctx.font = font; ctx.letterSpacing = ls + 'px'; const w = ctx.measureText(s).width; ctx.letterSpacing = '0px'; return w; }
export function fit(s, fontFn, size, maxW, ls = 0) { while (size > 10 && tw(s, fontFn(size), ls) > maxW) size -= 2; return size; }
export function wrap(s, font, maxW) {
  const words = s.split(' '); const out = []; let cur = '';
  for (const w of words) { const n = cur ? cur + ' ' + w : w; if (tw(n, font) > maxW && cur) { out.push(cur); cur = w; } else cur = n; }
  if (cur) out.push(cur); return out;
}
export function rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
export function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
export function line(x0, y0, x1, y1, c, lw = 2) { ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); }

// —— images ——
export const IMG = {};
export function photo(img, s, fx = .5, fy = .5, rx = 0, ry = 0, rw = W, rh = H) {
  s = Math.max(s, 1) * Math.max(rw / img.width, rh / img.height);
  let ox = rx + rw / 2 - fx * img.width * s, oy = ry + rh / 2 - fy * img.height * s;
  ox = Math.min(rx, Math.max(rx + rw - img.width * s, ox)); oy = Math.min(ry, Math.max(ry + rh - img.height * s, oy));
  ctx.save(); ctx.beginPath(); ctx.rect(rx, ry, rw, rh); ctx.clip(); ctx.drawImage(img, ox, oy, img.width * s, img.height * s); ctx.restore();
}

// —— grain & vignette ——
const GR = [];
export function makeGrain() {
  for (let k = 0; k < 6; k++) {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const d = g.createImageData(256, 256);
    for (let i = 0; i < d.data.length; i += 4) { const v = 128 + (hash(i * .37 + k * 9.1) + hash(i * .11 + k) - 1) * 120; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0); GR.push(c);
  }
}
export function grain(t, a = .05) {
  const f = Math.floor(t * 30), c = GR[f % GR.length]; if (!c) return;
  ctx.save(); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = a;
  const ox = -Math.floor(hash(f) * 256), oy = -Math.floor(hash(f + 7) * 256);
  for (let x = ox; x < W; x += 256) for (let y = oy; y < H; y += 256) ctx.drawImage(c, x, y);
  ctx.restore();
}
export function vignette(a = .55) {
  const g = ctx.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .95);
  g.addColorStop(0, 'rgba(9,9,9,0)'); g.addColorStop(1, `rgba(9,9,9,${a})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}

// —— code-drawn shelf texture (generic, no brands) ——
let SHELF = null;
export function makeShelf() {
  const c = document.createElement('canvas'); c.width = 4200; c.height = 1080; const g = c.getContext('2d');
  g.fillStyle = '#0c0c0c'; g.fillRect(0, 0, c.width, c.height);
  const rows = [[60, 250], [380, 250], [700, 260]]; let k = 0;
  for (const [y0, hh] of rows) {
    let x = 10;
    while (x < c.width - 60) {
      const w = 110 + Math.floor(hash(k * 3.1) * 110), h = hh - 40 - Math.floor(hash(k * 7.7) * 70); k++;
      const tone = 26 + Math.floor(hash(k * 1.9) * 22); g.fillStyle = `rgb(${tone},${tone},${tone})`;
      const y = y0 + hh - h; g.fillRect(x, y, w, h);
      g.fillStyle = `rgba(241,239,232,${.10 + hash(k * 5.3) * .12})`; g.fillRect(x + 12, y + h * .35, w - 24, 10); g.fillRect(x + 12, y + h * .35 + 20, (w - 24) * .6, 6);
      if (hash(k * 2.2) < .14) { g.fillStyle = 'rgba(255,8,8,.55)'; g.fillRect(x, y, w, 8); }
      x += w + 8;
    }
    g.fillStyle = '#1a1a1a'; g.fillRect(0, y0 + hh, c.width, 34);
    for (let tx = 40; tx < c.width; tx += 150 + Math.floor(hash(tx) * 60)) {
      g.fillStyle = '#cfcdc5'; g.fillRect(tx, y0 + hh + 4, 78, 26); g.fillStyle = '#111'; g.fillRect(tx + 8, y0 + hh + 10, 34, 12); g.fillRect(tx + 48, y0 + hh + 10, 20, 7);
    }
  }
  SHELF = c;
}
export function shelf(u, dim = .62, speed = 18, off = 0) {
  if (!SHELF) return;
  const x = -((off + u * speed) % (SHELF.width - W));
  ctx.drawImage(SHELF, x, 0); ctx.fillStyle = `rgba(9,9,9,${dim})`; ctx.fillRect(0, 0, W, H);
}

// —— overlays ——
export function bug(label) {
  const x = 72, y = 78;
  ctx.save(); ctx.globalAlpha = .92;
  let cx = x; cx += text('ENSH', cx, y, F.h(30), C.ow, 'left', 2); cx += text('*', cx, y, F.h(30), C.rd, 'left', 2); cx += text('TTIFICATION', cx, y, F.h(30), C.ow, 'left', 2);
  if (label) { rect(cx + 18, y - 22, 2, 26, C.gy); text(label, cx + 34, y - 2, F.m(19), C.gy, 'left', 1); }
  ctx.restore();
}
export function srcTag(s, y = 1010) {
  if (!s) return; const f = F.m(19); const w = tw(s, f, .5) + 36;
  ctx.save(); rect(W - 72 - w, y - 34, w, 46, 'rgba(9,9,9,.82)'); rect(W - 72 - w, y - 34, 4, 46, C.rd);
  text(s, W - 72 - 16, y - 4, f, C.ow, 'right', .5); ctx.restore();
}
export function illTag(s = 'ILLUSTRATIVE', x = 72, y = 1010) {
  const f = F.m6(19); const w = tw(s, f, 2) + 32;
  ctx.save(); ctx.strokeStyle = C.ow; ctx.lineWidth = 2; ctx.strokeRect(x, y - 34, w, 46); text(s, x + 16, y - 4, f, C.ow, 'left', 2); ctx.restore();
}
// News Package lower-third strap
export function strap(u, tab, head, src) {
  const k = eo(u / .35); if (k <= 0) return;
  const x0 = 96, ty = 856, by = 904, bh = 104, bw = 1250;
  ctx.save(); ctx.beginPath(); ctx.rect(0, ty - 4, x0 + (bw + 600) * k, 220); ctx.clip();
  rect(x0 + 8, by + 8, bw, bh, 'rgba(0,0,0,.45)'); rect(x0, by, bw, bh, C.ow); rect(x0, by, 14, bh, C.rd);
  const hs = fit(head, F.h, 62, bw - 70); text(head, x0 + 40, by + 74, F.h(hs), C.bk, 'left', .5);
  const tf = F.m6(22); const tW = tw(tab, tf, 2) + 40; rect(x0, ty, tW, by - ty, C.rd); text(tab, x0 + 20, ty + 33, tf, C.ow, 'left', 2);
  if (src) { const ls = src.split('\n'); ls.forEach((s, i) => text(s, 1836, 950 + i * 28, F.m(19), C.ow, 'right', .5)); }
  ctx.restore();
}
export function stamp(u, s, x, y, size = 64, rot = -.06, col = C.rd) {
  if (u < 0) return; const k = clamp(u / .16); const sc = lerp(1.5, 1, eo(k));
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc); ctx.globalAlpha = k;
  const f = F.h(size); const w = tw(s, f, 3) + size * .8, h = size * 1.35;
  ctx.strokeStyle = col; ctx.lineWidth = Math.max(4, size / 12); ctx.strokeRect(-w / 2, -h / 2, w, h);
  text(s, 0, size * .36, f, col, 'center', 3); ctx.restore();
}
export function eyebrow(s, x, y, col = C.rd, size = 24) { return text(s, x, y, F.m6(size), col, 'left', 2.5); }

// Caption News chunk: segments in [brackets] get the red keyword block
export function capLine(s, x, y, size, align = 'left', col = C.ow, k = 1) {
  const parts = s.split(/(\[[^\]]+\])/).filter(Boolean); const f = F.h(size);
  const tot = parts.reduce((a, p) => a + tw(p.replace(/[\[\]]/g, ''), f, 1), 0);
  let cx = align === 'center' ? x - tot / 2 : align === 'right' ? x - tot : x;
  for (const p of parts) {
    const key = p.startsWith('['); const s2 = p.replace(/[\[\]]/g, ''); const w = tw(s2, f, 1);
    if (key) { const lead = s2.startsWith(' ') ? tw(' ', f, 1) : 0, trail = s2.endsWith(' ') ? tw(' ', f, 1) : 0;
      rect(cx + lead - size * .12, y - size * .86, (w - lead - trail) * k + size * .24, size * 1.02, C.rd); }
    text(s2, cx, y, f, col, 'left', 1); cx += w;
  }
  return tot;
}

// —— objects ——
export function cerealBox(x, y, w, h, dim = 0) {
  ctx.save(); ctx.translate(x, y);
  rect(8, 10, w, h, 'rgba(0,0,0,.5)'); rect(0, 0, w, h, '#E9E5DA'); rect(w, 6, 14, h - 6, '#bdb9ae');
  rect(0, 0, w, h * .2, C.rd);
  text('CORN', w / 2, h * .34, F.h(w * .25), C.bk, 'center', 2); text('FLAKES', w / 2, h * .34 + w * .22, F.h(w * .25), C.bk, 'center', 2);
  ctx.fillStyle = C.ch; ctx.beginPath(); ctx.ellipse(w / 2, h * .74, w * .34, h * .14, 0, 0, Math.PI); ctx.fill();
  for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? '#d9cfa8' : '#cfc292'; ctx.beginPath(); ctx.ellipse(w / 2 + (i - 4) * w * .065, h * .73 - Math.abs(i - 4) * -2 - 6, w * .05, h * .022, i, 0, Math.PI * 2); ctx.fill(); }
  text('18 OZ', w * .08, h * .95, F.m6(w * .06), C.bk);
  if (dim) rect(-2, -2, w + 20, h + 14, `rgba(9,9,9,${dim})`);
  ctx.restore();
}
export function priceTag(x, y, w, h, s, lit, sub) {
  ctx.save(); rect(x + 6, y + 6, w, h, 'rgba(0,0,0,.5)'); rect(x, y, w, h, lit ? C.rd : C.ow);
  const fs = fit(s, F.h, h * .7, w - 30); text(s, x + w / 2, y + h * .5 + fs * .34, F.h(fs), lit ? C.ow : C.bk, 'center', 1);
  if (sub) text(sub, x + w / 2, y + h - 12, F.m(16), lit ? C.ow : C.ch, 'center', 1);
  ctx.restore();
}
// electronic shelf label (e-paper), generic
export function esl(x, y, w, price, o = {}) {
  const h = w * .52; ctx.save(); ctx.translate(x, y);
  rect(6, 8, w, h, 'rgba(0,0,0,.55)'); rrect(0, 0, w, h, w * .03); ctx.fillStyle = '#2a2a2a'; ctx.fill();
  const p = w * .045; rrect(p, p, w - 2 * p, h - 2 * p, w * .015); ctx.fillStyle = o.flash ? '#151515' : C.eink; ctx.fill();
  const ink = o.flash ? C.eink : '#121212';
  if (o.name !== false) text(o.name || 'ITEM · 1 UNIT', p * 2.4, p + h * .2, F.b6(w * .045), ink, 'left', 1);
  const big = h * .56, small = big * .42, xr = w - p * 2.4, base = h * .82, ps = String(price);
  if (ps.startsWith('$') && ps.length > 2) { const [d, c = ''] = ps.slice(1).split('.'); const cw = tw(c, F.h(small)); text(c, xr, base - big * .4, F.h(small), ink, 'right');
    const dw = tw(d, F.h(big)); text(d, xr - cw - 6, base, F.h(big), ink, 'right'); text('$', xr - cw - 12 - dw, base - big * .4, F.h(small), ink, 'right'); }
  else text(ps, xr, base, F.h(big), o.q ? C.rd : ink, 'right');
  if (o.unit) text(o.unit, p * 2.2, h - p * 2, F.m(w * .036), ink, 'left');
  // barcode stub
  for (let i = 0; i < 18; i++) rect(p * 2.4 + i * w * .009, h * .5, (i % 3 ? 1 : 2) * w * .003, h * .22, ink);
  if (o.promo) { rect(p, h - p - h * .16, w - 2 * p, h * .16, C.rd); text(o.promo, w / 2, h - p - h * .045, F.h(h * .11), C.ow, 'center', 2); }
  ctx.restore(); return h;
}
export function phone(x, y, w, h, fn) {
  ctx.save(); rect(x + 8, y + 10, w, h, 'rgba(0,0,0,.5)'); rrect(x, y, w, h, w * .12); ctx.fillStyle = '#111'; ctx.fill();
  ctx.strokeStyle = '#3a3a3a'; ctx.lineWidth = 3; ctx.stroke();
  rrect(x + w * .05, y + w * .05, w * .9, h - w * .1, w * .08); ctx.fillStyle = '#1b1b1b'; ctx.fill(); ctx.clip();
  rect(x + w * .38, y + w * .07, w * .24, w * .05, '#000');
  ctx.translate(x + w * .05, y + w * .05); fn && fn(w * .9, h - w * .1); ctx.restore();
}
export function receipt(x, y, w, h, rows, total, o = {}) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(8, 10, w, h);
  ctx.beginPath(); ctx.moveTo(0, 0); for (let i = 0; i <= 20; i++) ctx.lineTo(w * i / 20, i % 2 ? 10 : 0); ctx.lineTo(w, h);
  for (let i = 20; i >= 0; i--) ctx.lineTo(w * i / 20, h - (i % 2 ? 10 : 0)); ctx.closePath(); ctx.fillStyle = o.lit ? '#F6F3EA' : C.paper; ctx.fill();
  if (o.head) text(o.head, w / 2, 56, F.m6(w * .06), C.bk, 'center', 2);
  for (let i = 0; i < rows; i++) { const yy = 90 + i * 30; rect(24, yy, (w - 48) * (.35 + hash(i * 3.3) * .3), 10, '#b7b3a8'); rect(w - 24 - 54, yy, 54, 10, '#b7b3a8'); }
  const ty = 90 + rows * 30 + 20; rect(24, ty, w - 48, 3, C.bk);
  if (total) { text('TOTAL', 24, ty + 58, F.m6(w * .065), C.bk); const fs = fit(total, F.h, w * .2, w * .62); text(total, w - 24, ty + 64, F.h(fs), o.hi ? C.rd : C.bk, 'right'); }
  if (o.sub) text(o.sub, w / 2, h - 30, F.m(w * .05), C.ch, 'center', 1);
  ctx.restore();
}
// split-flap board
export function flap(u, s, cx, y, cw = 92, chh = 138, stagger = .045, col = C.ow, onFlip) {
  const n = s.length; const gap = cw * .1; const tot = n * cw + (n - 1) * gap; let x = cx - tot / 2;
  const glyphs = '0123456789$,.%ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let i = 0; i < n; i++) {
    const ch = s[i]; const done = u - i * stagger; let g = ch;
    if (done < .5 && ch !== ' ') g = glyphs[Math.floor(hash(i * 13 + Math.floor(u * 30)) * glyphs.length)];
    if (ch !== ' ') {
      rect(x + 4, y + 6, cw, chh, 'rgba(0,0,0,.5)'); rrect(x, y, cw, chh, 6); ctx.fillStyle = '#1c1c1c'; ctx.fill();
      text(g, x + cw / 2, y + chh * .5 + chh * .3, F.h(chh * .82), done < .5 ? '#9a9a9a' : col, 'center');
      rect(x, y + chh / 2 - 1.5, cw, 3, '#090909');
    }
    x += cw + gap;
  }
  return tot;
}
export function counter(v, x, y, size, col = C.ow, align = 'center', prefix = '', suffix = '') {
  return text(prefix + Math.round(v).toLocaleString('en-US') + suffix, x, y, F.h(size), col, align, 1);
}
// −18° diagonal band (Constructivist Montage)
export function band(cx, cy, len, th, col, k = 1, ang = -18) {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang * Math.PI / 180); rect(-len / 2, -th / 2, len * k, th, col); ctx.restore();
}
export function bandText(cx, cy, s, size, col, ang = -18, align = 'center') {
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(ang * Math.PI / 180); text(s, 0, size * .35, F.h(size), col, align, 2); ctx.restore();
}
