// ENSHITTIFICATION · Canada — Broadcast News Package edition. Canvas 2D, deterministic render(t).
// Picture only: every graphic is drawn in code (no generated images). Beats (beats.js) are keyed to the narration's word timings (data.js).
import { LINES, META } from './data.js';
import { BEATS, CHAPTERS, PARTS } from './beats.js';

const W = 1920, H = 1080;
const cv = document.getElementById('out'); const ctx = cv.getContext('2d');
const C = {
  ink: '#121417', ink2: '#1B1E23', ink3: '#22262C', ink4: '#2C3139', line: '#454B55',
  acc: '#D8432A', accL: '#E8634A', accD: '#B5321D', accDD: '#7A2414', gold: '#D4B064', goldD: '#8C7440',
  paper: '#F1EBDD', paper2: '#E2D9C4', white: '#FFFFFF', grey: '#C9CCD2', grey2: '#7D838D', sea: '#1A2430', sea2: '#243242',
};
const F = { b8: s => `800 ${s}px Barlow`, b6: s => `600 ${s}px Barlow`, b6i: s => `italic 600 ${s}px Barlow`, mono: s => `500 ${s}px Plex`, fell: s => `${s}px Fell`, fsc: s => `${s}px FellSC` };

// —— helpers ——
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, k) => a + (b - a) * k;
const eo = x => 1 - Math.pow(1 - x, 3);
const eio = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
const back = (x, s = 1.70158) => x <= 0 ? 0 : 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);
function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
const IM = {};
function loadImg(src) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(src); i.src = src; }); }
let TX = [];
function text(s, x, y, font, color, align = 'left', ls = 0) {
  ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  ctx.letterSpacing = ls + 'px'; ctx.fillText(s, x, y); const w = ctx.measureText(s).width; ctx.letterSpacing = '0px';
  TX.push(s); return w;
}
function tw(s, font, ls = 0) { ctx.font = font; ctx.letterSpacing = ls + 'px'; const w = ctx.measureText(s).width; ctx.letterSpacing = '0px'; return w; }
function fitSize(lines, font, max, maxW, ls = 0) { let s = max; for (const L of lines) { const w = tw(L, font(s), ls); if (w > maxW) s = Math.floor(s * maxW / w); } return s; }
// mask push-up: draws fn() sliding up through a window [y-h, y+pad]
function pushUp(k, y, h, fn, x0 = 0, x1 = W) { if (k <= 0) return; ctx.save(); ctx.beginPath(); ctx.rect(x0, y - h, x1 - x0, h * 1.32); ctx.clip(); ctx.translate(0, (1 - eo(k)) * h * 1.2); fn(); ctx.restore(); }
const rv = (t, a, d = .3) => eo(seg(t, a, a + d));

// —— word anchors ——
const norm = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const EV = [];
function anchor(b, spec, i = 0) {
  const def = b.t0 + .45 + i * .5;
  if (spec === undefined || spec === null) return def;
  if (typeof spec === 'number') return b.t0 + spec;
  let id = b.id, w = spec, n = 1, off = 0;
  if (w.includes(':')) [id, w] = w.split(':');
  const mo = w.match(/([+-]\d*\.?\d+)$/); if (mo) { off = +mo[1]; w = w.slice(0, -mo[1].length); }
  if (w.includes('#')) { const p = w.split('#'); w = p[0]; n = +p[1]; }
  const L = LINES[id]; if (!L) { console.warn('no line', id); return def; }
  if (w === '^') return L.t0 + off; if (w === '$') return L.t1 + off;
  const q = norm(w); let c = 0;
  for (let i = 0; i < L.w.length; i++) { const ww = L.w[i][0]; const cat = ww + (L.w[i + 1]?.[0] || '') + (L.w[i + 2]?.[0] || ''); if ((ww.startsWith(q) || (ww && q.startsWith(ww) && cat.startsWith(q))) && ++c === n) return L.w[i][1] + off; }
  const s = L.sub.toLowerCase(), ix = s.indexOf(w.toLowerCase());
  if (ix >= 0) return L.t0 + (ix / s.length) * (L.t1 - L.t0) + off;
  console.warn('anchor miss', id, spec); return def;
}

// —— brand ——
function plateShape(w, h) { const k = h * .28, p = new Path2D(); p.moveTo(-w / 2 + k, -h / 2); p.lineTo(w / 2 + k, -h / 2); p.lineTo(w / 2 - k, h / 2); p.lineTo(-w / 2 - k, h / 2); p.closePath(); return p; }
function plate(cx, cy, s, glint = -1, drop = 1) {
  const w = 560 * s, h = 180 * s, k = h * .28;
  ctx.save(); ctx.translate(cx, cy);
  const path = plateShape(w, h);
  const g = ctx.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, C.accL); g.addColorStop(1, C.accD);
  ctx.fillStyle = g; ctx.fill(path);
  ctx.save(); ctx.clip(path);
  const gx = -w / 2 - k;
  ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(gx + 2 * k, -h / 2); ctx.lineTo(gx + 2 * k + w * .085, -h / 2); ctx.lineTo(gx + w * .085, h / 2); ctx.lineTo(gx, h / 2); ctx.fill();
  ctx.fillStyle = C.gold; ctx.beginPath(); ctx.moveTo(gx + 2 * k + w * .085, -h / 2); ctx.lineTo(gx + 2 * k + w * .105, -h / 2); ctx.lineTo(gx + w * .105, h / 2); ctx.lineTo(gx + w * .085, h / 2); ctx.fill();
  // engraved E on a paper tile
  const d0 = clamp(drop * 2), d1 = clamp(drop * 2 - 1);
  const eh = h * .8, ew = eh * IM.e.width / IM.e.height;
  ctx.save(); ctx.globalAlpha *= clamp(d0 * 3); ctx.translate(-w * .14, (1 - eo(d0)) * -h * 1.1);
  ctx.fillStyle = C.paper; ctx.fillRect(-ew * .62, -h * .44, ew * 1.24, h * .88);
  ctx.drawImage(IM.e, -ew / 2, -eh / 2, ew, eh); ctx.restore();
  // asterisk
  const ah = h * .78, aw = ah * IM.ast.width / IM.ast.height;
  ctx.save(); ctx.globalAlpha *= clamp(d1 * 3); ctx.translate(w * .2, 0); ctx.rotate((1 - eo(d1)) * 2.2); ctx.scale(lerp(1.6, 1, eo(d1)), lerp(1.6, 1, eo(d1)));
  ctx.fillStyle = 'rgba(18,20,23,.85)'; ctx.beginPath(); ctx.arc(0, 0, ah * .56, 0, Math.PI * 2); ctx.fill();
  ctx.drawImage(IM.ast, -aw / 2, -ah / 2, aw, ah); ctx.restore();
  if (glint >= 0 && glint <= 1) {
    const gx2 = lerp(-w, w, glint); const gg = ctx.createLinearGradient(gx2 - 80 * s, 0, gx2 + 80 * s, 0);
    gg.addColorStop(0, 'rgba(255,255,255,0)'); gg.addColorStop(.5, 'rgba(255,255,255,.55)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gg; ctx.fillRect(-w, -h, w * 2, h * 2);
  }
  ctx.restore(); ctx.restore();
}
function wordmark(cx, cy, hgt, a = 1) { const w = hgt * IM.brand.width / IM.brand.height; ctx.save(); ctx.globalAlpha *= a; ctx.drawImage(IM.brand, cx - w / 2, cy - hgt / 2, w, hgt); ctx.restore(); return w; }

// —— icons (flat, drawn around 0,0 in a ~200 px box) ——
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill(); }
function person(x, y, s, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y - 52 * s, 22 * s, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - 40 * s, y + 30 * s); ctx.quadraticCurveTo(x - 40 * s, y - 24 * s, x, y - 24 * s); ctx.quadraticCurveTo(x + 40 * s, y - 24 * s, x + 40 * s, y + 30 * s); ctx.closePath(); ctx.fill(); }
const ICON = {
  house(c, a) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-90, -10); ctx.lineTo(0, -90); ctx.lineTo(90, -10); ctx.lineTo(70, -10); ctx.lineTo(70, 80); ctx.lineTo(-70, 80); ctx.lineTo(-70, -10); ctx.closePath(); ctx.fill(); ctx.fillStyle = a; ctx.fillRect(-18, 20, 36, 60); ctx.fillRect(30, 5, 26, 26); ctx.fillRect(-56, 5, 26, 26); ctx.fillRect(40, -80, 18, 40); },
  car(c, a) { ctx.fillStyle = a; ctx.beginPath(); ctx.moveTo(-100, 30); ctx.lineTo(-96, -6); ctx.lineTo(-56, -14); ctx.lineTo(-30, -50); ctx.lineTo(40, -50); ctx.lineTo(70, -14); ctx.lineTo(100, -4); ctx.lineTo(100, 30); ctx.closePath(); ctx.fill(); ctx.fillStyle = C.ink; ctx.fillRect(-22, -42, 28, 26); ctx.fillRect(12, -42, 28, 26); ctx.fillStyle = c; [-56, 56].forEach(x => { ctx.beginPath(); ctx.arc(x, 32, 22, 0, Math.PI * 2); ctx.fill(); }); ctx.fillStyle = C.ink; [-56, 56].forEach(x => { ctx.beginPath(); ctx.arc(x, 32, 9, 0, Math.PI * 2); ctx.fill(); }); },
  clinic(c, a) { ctx.fillStyle = c; ctx.fillRect(-90, -50, 180, 130); ctx.fillRect(-40, -90, 80, 40); ctx.fillStyle = a; ctx.fillRect(-10, -84, 20, 30); ctx.fillRect(-22, -72, 44, 8); ctx.fillStyle = C.ink; for (let i = 0; i < 4; i++) { ctx.fillRect(-72 + i * 40, -30, 24, 24); ctx.fillRect(-72 + i * 40, 10, 24, 24); } ctx.fillStyle = a; ctx.fillRect(-16, 46, 32, 34); },
  person(c, a) { person(0, 30, 1.6, c); },
  people(c, a) { person(-62, 40, 1.1, C.grey2); person(62, 40, 1.1, C.grey2); person(0, 50, 1.35, c); },
  factory(c, a) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-100, 80); ctx.lineTo(-100, -10); ctx.lineTo(-50, -40); ctx.lineTo(-50, -10); ctx.lineTo(0, -40); ctx.lineTo(0, -10); ctx.lineTo(50, -40); ctx.lineTo(50, -100); ctx.lineTo(80, -100); ctx.lineTo(80, 80); ctx.closePath(); ctx.fill(); ctx.fillStyle = a; for (let i = 0; i < 4; i++) ctx.fillRect(-84 + i * 40, 20, 22, 22); },
  barrel(c, a) { ctx.fillStyle = c; rr(-60, -85, 120, 170, 18); ctx.fillStyle = a; ctx.fillRect(-60, -45, 120, 12); ctx.fillRect(-60, 33, 120, 12); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.ellipse(0, -85, 60, 10, 0, 0, Math.PI * 2); ctx.fill(); },
  coin(c, a) { ctx.fillStyle = a; ctx.beginPath(); ctx.arc(0, 0, 85, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 66, 0, Math.PI * 2); ctx.stroke(); text('$', 0, 38, F.b8(110), C.ink, 'center'); },
  gear(c, a) { ctx.fillStyle = c; ctx.beginPath(); for (let i = 0; i < 20; i++) { const r = i % 2 ? 66 : 88, an = i / 20 * Math.PI * 2; ctx.lineTo(Math.cos(an) * r, Math.sin(an) * r); } ctx.closePath(); ctx.fill(); ctx.fillStyle = a; ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill(); },
  plane(c, a) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(0, 0, 100, 16, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-40, -70); ctx.lineTo(-20, -70); ctx.lineTo(30, 0); ctx.lineTo(-20, 70); ctx.lineTo(-40, 70); ctx.closePath(); ctx.fill(); ctx.fillStyle = a; ctx.beginPath(); ctx.moveTo(-100, 0); ctx.lineTo(-96, -40); ctx.lineTo(-80, -40); ctx.lineTo(-70, 0); ctx.fill(); },
  toll(c, a) { ctx.fillStyle = C.ink4; ctx.beginPath(); ctx.moveTo(-40, -10); ctx.lineTo(40, -10); ctx.lineTo(110, 90); ctx.lineTo(-110, 90); ctx.fill(); ctx.fillStyle = C.gold; for (let i = 0; i < 3; i++) ctx.fillRect(-3, 6 + i * 28, 6, 16 + i * 4); ctx.fillStyle = c; ctx.fillRect(-100, -80, 14, 170); ctx.fillRect(86, -80, 14, 170); ctx.fillStyle = a; ctx.fillRect(-100, -90, 200, 36); ctx.fillStyle = C.ink; for (let i = 0; i < 4; i++) ctx.fillRect(-80 + i * 44, -82, 28, 20); },
  bolt(c, a) { ctx.fillStyle = a; ctx.beginPath(); ctx.moveTo(20, -100); ctx.lineTo(-50, 10); ctx.lineTo(-5, 10); ctx.lineTo(-25, 100); ctx.lineTo(55, -20); ctx.lineTo(8, -20); ctx.closePath(); ctx.fill(); },
  train(c, a) { ctx.fillStyle = c; rr(-100, -60, 200, 110, 14); ctx.fillStyle = C.ink; ctx.fillRect(-84, -44, 50, 36); ctx.fillRect(-20, -44, 50, 36); ctx.fillRect(44, -44, 40, 36); ctx.fillStyle = a; ctx.fillRect(-100, 14, 200, 12); ctx.fillStyle = C.grey2; [-60, -20, 20, 60].forEach(x => { ctx.beginPath(); ctx.arc(x, 58, 12, 0, Math.PI * 2); ctx.fill(); }); ctx.fillRect(-110, 72, 220, 6); },
  flask(c, a) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-22, -90); ctx.lineTo(22, -90); ctx.lineTo(22, -20); ctx.lineTo(80, 80); ctx.lineTo(-80, 80); ctx.lineTo(-22, -20); ctx.closePath(); ctx.fill(); ctx.fillStyle = a; ctx.beginPath(); ctx.moveTo(-50, 30); ctx.lineTo(50, 30); ctx.lineTo(72, 72); ctx.lineTo(-72, 72); ctx.fill(); },
  bank(c, a) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-100, -40); ctx.lineTo(0, -95); ctx.lineTo(100, -40); ctx.fill(); ctx.fillRect(-100, 70, 200, 18); for (let i = 0; i < 5; i++) ctx.fillRect(-84 + i * 38, -30, 20, 96); ctx.fillStyle = a; ctx.beginPath(); ctx.arc(0, -56, 12, 0, Math.PI * 2); ctx.fill(); },
  chart(c, a) { ctx.strokeStyle = c; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-90, -90); ctx.lineTo(-90, 80); ctx.lineTo(95, 80); ctx.stroke(); ctx.strokeStyle = a; ctx.lineWidth = 14; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-70, 50); ctx.lineTo(-20, 0); ctx.lineTo(15, 25); ctx.lineTo(75, -55); ctx.stroke(); ctx.fillStyle = a; ctx.beginPath(); ctx.moveTo(90, -75); ctx.lineTo(50, -65); ctx.lineTo(82, -35); ctx.fill(); },
  crane(c, a) { ctx.fillStyle = a; ctx.fillRect(-60, -90, 16, 180); ctx.fillRect(-100, -90, 200, 14); ctx.fillStyle = c; ctx.fillRect(70, -76, 3, 90); ctx.fillRect(56, 14, 30, 24); ctx.fillRect(-100, 82, 200, 10); },
  school(c, a) { ctx.fillStyle = a; ctx.fillRect(-100, -40, 200, 120); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-110, -40); ctx.lineTo(0, -95); ctx.lineTo(110, -40); ctx.fill(); ctx.fillStyle = C.paper; for (let i = 0; i < 4; i++) ctx.fillRect(-82 + i * 44, -16, 28, 28); ctx.fillStyle = C.ink; ctx.fillRect(-16, 30, 32, 50); },
  globe(c, a) { ctx.fillStyle = C.sea2; ctx.beginPath(); ctx.arc(0, 0, 90, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = C.grey2; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(0, 0, 40, 90, 0, 0, Math.PI * 2); ctx.moveTo(-90, 0); ctx.lineTo(90, 0); ctx.stroke(); ctx.fillStyle = a; ctx.beginPath(); ctx.ellipse(-30, -30, 34, 22, .5, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(36, 30, 24, 30, -.4, 0, Math.PI * 2); ctx.fill(); },
  doc(c, a) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-70, -95); ctx.lineTo(40, -95); ctx.lineTo(75, -60); ctx.lineTo(75, 95); ctx.lineTo(-70, 95); ctx.fill(); ctx.fillStyle = C.grey2; for (let i = 0; i < 6; i++) ctx.fillRect(-48, -50 + i * 24, i % 3 === 2 ? 70 : 100, 8); ctx.fillStyle = a; ctx.fillRect(-48, -76, 60, 12); },
  vial(c, a) { ctx.fillStyle = c; rr(-34, -60, 68, 150, 12); ctx.fillStyle = C.grey2; ctx.fillRect(-40, -90, 80, 34); ctx.fillStyle = a; ctx.fillRect(-34, 10, 68, 80); },
  radio(c, a) { ctx.fillStyle = c; rr(-100, -50, 200, 130, 16); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(-40, 15, 40, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = a; ctx.fillRect(20, -20, 60, 10); ctx.fillRect(20, 2, 60, 10); ctx.fillRect(20, 24, 60, 10); ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(-60, -50); ctx.lineTo(60, -100); ctx.stroke(); },
  clock(c, a) { ctx.strokeStyle = c; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(0, 0, 80, 0, Math.PI * 2); ctx.stroke(); ctx.strokeStyle = a; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -54); ctx.moveTo(0, 0); ctx.lineTo(40, 18); ctx.stroke(); ctx.lineCap = 'butt'; },
  phone(c, a) { ctx.fillStyle = c; rr(-50, -95, 100, 190, 16); ctx.fillStyle = C.ink; ctx.fillRect(-40, -76, 80, 140); ctx.fillStyle = a; ctx.fillRect(-28, -60, 56, 8); ctx.fillRect(-28, -40, 40, 8); },
  cart(c, a) { ctx.strokeStyle = c; ctx.lineWidth = 12; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-100, -70); ctx.lineTo(-70, -70); ctx.lineTo(-45, 40); ctx.lineTo(70, 40); ctx.lineTo(90, -40); ctx.lineTo(-58, -40); ctx.stroke(); ctx.fillStyle = a; [-30, 55].forEach(x => { ctx.beginPath(); ctx.arc(x, 70, 14, 0, Math.PI * 2); ctx.fill(); }); },
  road(c, a) { ctx.fillStyle = C.ink4; ctx.beginPath(); ctx.moveTo(-30, -90); ctx.lineTo(30, -90); ctx.lineTo(110, 90); ctx.lineTo(-110, 90); ctx.fill(); ctx.fillStyle = a; for (let i = 0; i < 4; i++) { const y = -80 + i * 46, w = 4 + i * 2; ctx.fillRect(-w / 2, y, w, 22 + i * 4); } ctx.fillStyle = c; ctx.fillRect(-104, 86, 208, 6); },
  shield(c, a) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(-80, -80); ctx.lineTo(80, -80); ctx.lineTo(80, 10); ctx.quadraticCurveTo(80, 70, 0, 95); ctx.quadraticCurveTo(-80, 70, -80, 10); ctx.closePath(); ctx.fill(); ctx.fillStyle = a; ctx.fillRect(-80, -80, 160, 30); text('407', 0, 46, F.b8(84), C.ink, 'center'); },
  ballot(c, a) { ctx.fillStyle = c; ctx.fillRect(-90, -10, 180, 100); ctx.fillStyle = C.ink; ctx.fillRect(-50, -10, 100, 12); ctx.fillStyle = C.paper; ctx.save(); ctx.translate(0, -40); ctx.rotate(-.08); ctx.fillRect(-40, -50, 80, 90); ctx.restore(); ctx.fillStyle = a; ctx.fillRect(-20, -70, 40, 8); },
  q(c, a) { text('?', 0, 70, F.b8(220), a, 'center'); },
};
function icon(name, x, y, s, c = C.paper, a = C.acc) { if (!ICON[name]) return; ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ICON[name](c, a); ctx.restore(); }

// —— backgrounds ——
function studioBg(t, hue = 0) {
  ctx.fillStyle = C.ink; ctx.fillRect(0, 0, W, H);
  const cx = hue ? 520 : 1350;
  const rg = ctx.createRadialGradient(cx, 380, 60, cx, 380, 1100); rg.addColorStop(0, 'rgba(216,67,42,.17)'); rg.addColorStop(1, 'rgba(216,67,42,0)');
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 7; i++) {
    const x = ((i * 380 + t * (26 + i * 5)) % 2600) - 400, w = 40 + hash(i) * 120;
    ctx.fillStyle = `rgba(216,67,42,${.02 + hash(i + 9) * .03})`;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + w, 0); ctx.lineTo(x + w - 500, H); ctx.lineTo(x - 500, H); ctx.fill();
  }
  dots(t, .05);
}
function dots(t, a) { ctx.fillStyle = `rgba(241,235,221,${a})`; for (let x = 40 - (t * 12) % 48; x < W; x += 48) for (let y = 24; y < H; y += 48) ctx.fillRect(x, y, 2, 2); }
function gridBg(t) {
  ctx.fillStyle = '#101215'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(241,235,221,.045)'; ctx.lineWidth = 1;
  const o = (t * 6) % 96;
  for (let x = -o; x < W; x += 96) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 96) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  const rg = ctx.createRadialGradient(960, 420, 100, 960, 420, 1200); rg.addColorStop(0, 'rgba(212,176,100,.07)'); rg.addColorStop(1, 'rgba(0,0,0,.35)');
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
}
function deskBg(t) {   // for documents: dark desk with a warm pool of light
  ctx.fillStyle = '#16181C'; ctx.fillRect(0, 0, W, H);
  const rg = ctx.createRadialGradient(900, 430, 80, 900, 430, 1000); rg.addColorStop(0, 'rgba(212,176,100,.13)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(241,235,221,.03)'; for (let i = 0; i < 18; i++) { const y = (i * 61 + t * 4) % H; ctx.fillRect(0, y, W, 1); }
}

// —— shared package bits ——
function kicker(s, x, y, k = 1, col = C.gold) { if (!s || k <= 0) return; ctx.save(); ctx.globalAlpha *= k; ctx.fillStyle = C.acc; ctx.fillRect(x, y - 20, 10 * k, 24); text(s, x + 24, y, F.mono(24), col, 'left', 4); ctx.restore(); }
function stamp(st, t, b) {
  if (!st) return; const k = seg(t, st.T, st.T + .16); if (k <= 0) return;
  const s = 1 + .9 * (1 - eo(k)), f = F.b8(st.size || 54), w = tw(st.txt, f, 3) + 70, h = (st.size || 54) * 1.6;
  ctx.save(); ctx.translate(st.x || 1420, st.y || 690); ctx.rotate(st.rot ?? -.06); ctx.scale(s, s); ctx.globalAlpha = clamp(k * 3);
  ctx.fillStyle = st.ink ? 'rgba(18,20,23,.94)' : C.acc; ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.strokeStyle = st.ink ? C.acc : C.ink; ctx.lineWidth = 4; ctx.strokeRect(-w / 2 + 10, -h / 2 + 10, w - 20, h - 20);
  text(st.txt, 0, (st.size || 54) * .36, f, st.ink ? C.acc : C.white, 'center', 3);
  ctx.restore();
  const r = seg(t, st.T + .04, st.T + .5); if (r < 1) { ctx.strokeStyle = `rgba(216,67,42,${.8 * (1 - r)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(st.x || 1420, st.y || 690, w / 2 + r * 160, h / 2 + r * 70, st.rot ?? -.06, 0, Math.PI * 2); ctx.stroke(); }
}
function markBox(type, x, y, k) {
  if (k <= 0) return; const s = back(k, 2.6); ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  if (type === 'x') { ctx.fillStyle = C.ink4; ctx.fillRect(-26, -26, 52, 52); ctx.strokeStyle = C.acc; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-12, -12); ctx.lineTo(12, 12); ctx.moveTo(12, -12); ctx.lineTo(-12, 12); ctx.stroke(); }
  else if (type === 'up' || type === 'down') { ctx.fillStyle = C.acc; ctx.fillRect(-26, -26, 52, 52); ctx.fillStyle = C.white; ctx.beginPath(); const d = type === 'up' ? 1 : -1; ctx.moveTo(0, -16 * d); ctx.lineTo(16, 4 * d); ctx.lineTo(6, 4 * d); ctx.lineTo(6, 16 * d); ctx.lineTo(-6, 16 * d); ctx.lineTo(-6, 4 * d); ctx.lineTo(-16, 4 * d); ctx.fill(); }
  else if (type === 'q') { ctx.fillStyle = C.acc; ctx.fillRect(-26, -26, 52, 52); text('?', 0, 16, F.b8(46), C.white, 'center'); }
  else if (type === 'dot') { ctx.fillStyle = C.gold; ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.fill(); }
  else if (type === 'arrow') { ctx.fillStyle = C.gold; ctx.beginPath(); ctx.moveTo(-14, -16); ctx.lineTo(16, 0); ctx.lineTo(-14, 16); ctx.fill(); }
  else { ctx.fillStyle = C.acc; ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = C.white; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(-13, 1); ctx.lineTo(-3, 11); ctx.lineTo(15, -10); ctx.stroke(); }
  ctx.restore(); ctx.lineCap = 'butt';
}
function badge(s, x, y, k, size = 30, fill = C.gold, col = C.ink) {
  if (k <= 0) return; const sc = back(k, 2.4), w = tw(s, F.b8(size), 2) + 40;
  ctx.save(); ctx.translate(x, y); ctx.scale(sc, sc); ctx.fillStyle = fill; ctx.fillRect(-w / 2, -size * .9, w, size * 1.8); text(s, 0, size * .36, F.b8(size), col, 'center', 2); ctx.restore();
}
function panel(x, y, w, h, k = 1, edge = C.acc) { ctx.save(); ctx.globalAlpha *= k; ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(x + 12, y + 14, w, h); ctx.fillStyle = C.ink2; ctx.fillRect(x, y, w, h); ctx.fillStyle = edge; ctx.fillRect(x, y, w, 6); ctx.restore(); }
function fmt(v, dec = 0) { return v.toFixed(dec).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function wrap(s, font, maxW) { const out = []; let cur = ''; for (const wd of s.split(' ')) { const tst = cur ? cur + ' ' + wd : wd; if (tw(tst, font) > maxW && cur) { out.push(cur); cur = wd; } else cur = tst; } if (cur) out.push(cur); return out; }

// ============ graphic kinds ============
// Each kind: prep(b) resolves anchors to absolute times (b.*.T) and pushes sound events; draw(b, t) draws the content layer.
const ev = (t, type, extra) => EV.push({ t: Math.round(t * 1000) / 1000, type, ...extra });
const K = {};

// headline card: kicker + 1–3 big lines pushed up on their words, optional accent line, sub, icon, strikes
K.head = {
  prep(b) { b.lines.forEach((L, i) => { b['T' + i] = Math.max(b.t0 + .12 + i * .14, anchor(b, b.at?.[i], i)); ev(b['T' + i], i ? 'slam_l' : 'slam'); }); if (b.sub) { b.subT = anchor(b, b.subAt, b.lines.length + 1); } (b.strike || []).forEach(s => { s.T = anchor(b, s.at); ev(s.T, 'swipe'); }); if (b.icon) ev(b.t0 + .2, 'pop'); },
  draw(b, t) {
    const x = 150, maxW = b.icon ? 1040 : 1600, n = b.lines.length;
    const size = fitSize(b.lines, F.b8, n === 1 ? 210 : n === 2 ? 168 : 132, maxW, 1);
    const lh = size * 1.0, top = (b.y0 || (n === 1 ? 480 : n === 2 ? 400 : 330));
    kicker(b.kick, x + 4, top - size - 26, rv(t, b.t0 + .05));
    b.lines.forEach((L, i) => {
      const y = top + i * lh, k = seg(t, b['T' + i], b['T' + i] + .32);
      const col = (b.acc === i || (Array.isArray(b.acc) && b.acc.includes(i))) ? C.acc : C.white;
      pushUp(k, y, size, () => text(L, x, y, F.b8(size), col, 'left', 1));
      const st = (b.strike || []).find(s => s.i === i);
      if (st) { const sk = eio(seg(t, st.T, st.T + .35)); if (sk > 0) { ctx.fillStyle = C.acc; ctx.fillRect(x - 10, y - size * .36, (tw(L, F.b8(size), 1) + 20) * sk, size * .1); } }
    });
    if (b.sub) { const k = rv(t, b.subT); const y = top + (n - 1) * lh + 86; ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = C.acc; ctx.fillRect(x, y - 52, 70 * k, 5); const ls = wrap(b.sub, F.b6(40), maxW); ls.forEach((s, j) => text(s, x, y + j * 46, F.b6(40), C.grey, 'left', 2)); ctx.restore(); }
    if (b.icon) {
      const k = seg(t, b.t0 + .15, b.t0 + .5), s = back(k, 1.8), cx = 1490, cy = 450;
      if (k > 0) {
        ctx.save(); ctx.translate(cx, cy); ctx.scale(s, s);
        ctx.fillStyle = C.ink2; ctx.beginPath(); ctx.arc(0, 0, 250, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = C.acc; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 0, 250, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * eio(seg(t, b.t0 + .2, b.t0 + 1.1))); ctx.stroke();
        ctx.strokeStyle = 'rgba(212,176,100,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 272, 0, Math.PI * 2); ctx.stroke();
        const bob = Math.sin((t - b.t0) * 1.3) * 6; icon(b.icon, 0, bob, 1.45);
        ctx.restore();
      }
    }
  },
};

// big number that counts up on its word
K.num = {
  prep(b) { b.T = Math.max(b.t0 + .15, anchor(b, b.at)); ev(b.T, 'roll'); ev(b.T + .55, 'hit_s'); if (b.sub) b.subT = anchor(b, b.subAt, 3); if (b.sub2) b.sub2T = anchor(b, b.sub2At, 4); },
  draw(b, t) {
    const x = 150; kicker(b.kick, x + 4, 250, rv(t, b.t0 + .05));
    const k = eio(seg(t, b.T, b.T + .6)), v = b.val * k, dec = b.dec || 0;
    const s = (b.pre || '') + (b.raw ? b.val : fmt(v, dec)) + (b.suf || '');
    const size = b.size || 300;
    if (k > 0) { ctx.save(); ctx.globalAlpha = clamp(k * 4); const pop = 1 + .06 * (1 - eo(seg(t, b.T + .55, b.T + .8))) * (t > b.T + .55 ? 1 : 0); ctx.translate(x, 560); ctx.scale(pop, pop); text(s, 0, 0, F.b8(size), b.col || C.acc, 'left', 2); ctx.restore(); }
    const lk = rv(t, b.T + .3); ctx.save(); ctx.globalAlpha = lk;
    ctx.fillStyle = C.paper; ctx.fillRect(x, 600, 120 * lk, 5);
    text(b.lab, x, 668, F.b8(54), C.white, 'left', 2);
    if (b.sub) { ctx.globalAlpha = rv(t, b.subT); text(b.sub, x, 726, F.b6(36), C.grey, 'left', 2); }
    if (b.sub2) { ctx.globalAlpha = rv(t, b.sub2T); text(b.sub2, x, 776, F.b6(36), C.gold, 'left', 2); }
    ctx.restore();
    if (b.icon) { const ik = seg(t, b.t0 + .15, b.t0 + .5); if (ik > 0) { ctx.save(); ctx.translate(1560, 420); ctx.scale(back(ik, 1.8), back(ik, 1.8)); ctx.fillStyle = C.ink2; ctx.beginPath(); ctx.arc(0, 0, 200, 0, Math.PI * 2); ctx.fill(); icon(b.icon, 0, Math.sin((t - b.t0) * 1.3) * 5, 1.15); ctx.restore(); } }
  },
};

// split-flap board: rows of [label, value, anchor]
const FLAPCH = '0123456789$,.%+-';
function flipTile(x, y, w, h, from, to, t0, t, font, col) {
  const p = from === null ? 1 : seg(t, t0, t0 + .2);
  const half = (s, top, sc = 1) => { if (s === null) return; ctx.save(); ctx.beginPath(); ctx.rect(x, top ? y : y + h / 2, w, h / 2); ctx.clip(); ctx.translate(0, y + h / 2); ctx.scale(1, sc); ctx.translate(0, -(y + h / 2)); ctx.fillStyle = top ? '#2B3038' : '#262A31'; ctx.fillRect(x, y, w, h); text(s, x + w / 2, y + h * .74, font, col, 'center'); ctx.restore(); };
  if (p >= 1) { half(to, true); half(to, false); } else if (p <= 0) { half(from, true); half(from, false); }
  else { half(to, true); half(from, false); if (p < .5) half(from, true, 1 - p * 2); else half(to, false, (p - .5) * 2); }
  ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x, y + h / 2 - 1.5, w, 3);
}
K.flap = {
  prep(b) { b.rows.forEach((r, i) => { r.T = Math.max(b.t0 + .3 + i * .3, anchor(b, r[2], i)); for (let j = 0; j < r[1].length; j++) ev(r.T + j * .06, 'flap'); }); if (b.delta) { b.delta.T = anchor(b, b.delta.at, 5); ev(b.delta.T, 'ding'); } },
  draw(b, t) {
    const x = 150; kicker(b.kick, x + 4, 200, rv(t, b.t0 + .05));
    pushUp(rv(t, b.t0 + .1, .35), 290, 70, () => text(b.title, x, 290, F.b8(64), C.white, 'left', 2));
    b.rows.forEach((r, i) => {
      const y = 360 + i * 210, la = rv(t, b.t0 + .2 + i * .1);
      ctx.save(); ctx.globalAlpha = la; text(r[0], x, y + 120, F.b8(84), C.grey2, 'left', 2); ctx.restore();
      const cw = 104, ch = 170, x0 = x + 330;
      for (let j = 0; j < r[1].length; j++) {
        const c = r[1][j], tj = r.T + j * .06, sp = Math.floor((t - tj) * 30);
        const ix = j + i * 7;
        let from = t < tj ? ' ' : null, to = c;
        if (t >= tj && t < tj + .5) { const rnd = FLAPCH[Math.floor(hash(sp * 3.7 + ix) * FLAPCH.length)]; from = rnd; to = t > tj + .4 ? c : FLAPCH[Math.floor(hash(sp * 5.1 + ix) * FLAPCH.length)]; }
        if (t < tj) { ctx.fillStyle = '#262A31'; ctx.fillRect(x0 + j * (cw + 10), y, cw, ch); ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(x0 + j * (cw + 10), y + ch / 2 - 1.5, cw, 3); }
        else flipTile(x0 + j * (cw + 10), y, cw, ch, from, to, t >= tj + .4 ? tj + .4 : tj, t, F.b8(132), r[3] ? C.acc : C.white);
      }
    });
    if (b.delta) badge(b.delta.txt, b.delta.x || 1560, b.delta.y || 470, seg(t, b.delta.T, b.delta.T + .22), 44, C.acc, C.white);
  },
};

// horizontal bars on one scale: items [label, value, valueText, 'acc'|'paper'|'grey', anchor, lo]
K.bars = {
  prep(b) { b.items.forEach((it, i) => { it.T = Math.max(b.t0 + .3 + i * .3, anchor(b, it[4], i)); ev(it.T, 'bar'); }); if (b.badge) { b.badge.T = anchor(b, b.badge.at, 6); ev(b.badge.T, 'ding'); } },
  draw(b, t) {
    const x = 150, n = b.items.length; kicker(b.kick, x + 4, 200, rv(t, b.t0 + .05));
    pushUp(rv(t, b.t0 + .1, .35), 286, 66, () => text(b.title, x, 286, F.b8(b.tsize || 60), C.white, 'left', 2));
    const BW = b.bw || 1180, gap = n > 3 ? 120 : 160, y0 = n > 3 ? 360 : 380;
    b.items.forEach((it, i) => {
      const y = y0 + i * gap, la = rv(t, it.T - .2);
      ctx.save(); ctx.globalAlpha = la; text(it[0], x, y + 4, F.b8(40), C.white, 'left', 2); ctx.restore();
      ctx.fillStyle = C.ink3; ctx.fillRect(x, y + 20, BW, 66);
      const k = eio(seg(t, it.T, it.T + .55)), w = Math.max(3, BW * it[1] / b.max * k);
      const col = it[3] === 'acc' ? C.acc : it[3] === 'grey' ? C.grey2 : C.paper;
      if (it[5] !== undefined) { const lw = BW * it[5] / b.max * k; ctx.fillStyle = col; ctx.fillRect(x, y + 20, lw, 66); ctx.fillStyle = 'rgba(216,67,42,.45)'; ctx.fillRect(x + lw, y + 20, w - lw, 66); }
      else { ctx.fillStyle = col; ctx.fillRect(x, y + 20, w, 66); }
      if (k > .05 && it[2]) text(it[2], x + w + 24, y + 78, F.b8(70), it[3] === 'acc' ? C.acc : C.white, 'left', 1);
    });
    if (b.badge) badge(b.badge.txt, b.badge.x || 1500, b.badge.y || 250, seg(t, b.badge.T, b.badge.T + .22), 34);
  },
};

// line chart: pts [[label, value]], drawn from a to b; thresh badge
K.chart = {
  prep(b) { b.A = Math.max(b.t0 + .3, anchor(b, b.at)); b.B = b.A + (b.dur || 1.6); ev(b.A, 'draw', { dur: b.dur || 1.6 }); if (b.badge) { b.badge.T = anchor(b, b.badge.at, 6); ev(b.badge.T, 'stamp_l'); } },
  draw(b, t) {
    const x = 150; kicker(b.kick, x + 4, 200, rv(t, b.t0 + .05));
    pushUp(rv(t, b.t0 + .1, .35), 286, 66, () => text(b.title, x, 286, F.b8(60), C.white, 'left', 2));
    const X0 = 260, X1 = 1500, Y0 = 760, Y1 = 380, [lo, hi] = b.range;
    const Y = v => lerp(Y0, Y1, (v - lo) / (hi - lo)), Xi = i => lerp(X0, X1, i / (b.pts.length - 1));
    const ga = rv(t, b.t0 + .15);
    ctx.save(); ctx.globalAlpha = ga; ctx.strokeStyle = 'rgba(241,235,221,.1)'; ctx.lineWidth = 1;
    (b.ticks || []).forEach(v => { ctx.beginPath(); ctx.moveTo(X0, Y(v)); ctx.lineTo(X1 + 60, Y(v)); ctx.stroke(); text(String(v), X0 - 20, Y(v) + 8, F.mono(20), C.grey2, 'right'); });
    b.pts.forEach((p, i) => text(p[0], Xi(i), Y0 + 44, F.mono(22), C.grey, 'center', 1));
    ctx.restore();
    const k = eio(seg(t, b.A, b.B)), n = b.pts.length - 1, pos = k * n;
    ctx.strokeStyle = C.paper; ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.beginPath();
    let last = null;
    for (let i = 0; i <= n; i++) { if (i > pos + 1e-6) { const a = b.pts[i - 1], f = pos - (i - 1); last = [lerp(Xi(i - 1), Xi(i), f), lerp(Y(a[1]), Y(b.pts[i][1]), f)]; ctx.lineTo(...last); break; } last = [Xi(i), Y(b.pts[i][1])]; i ? ctx.lineTo(...last) : ctx.moveTo(...last); }
    if (k > 0) { ctx.stroke(); ctx.fillStyle = k >= 1 ? C.acc : C.paper; ctx.beginPath(); ctx.arc(last[0], last[1], 12, 0, Math.PI * 2); ctx.fill(); }
    if (k > 0) { const p0 = b.pts[0]; text(b.fmt ? b.fmt(p0[1]) : String(p0[1]), Xi(0), Y(p0[1]) - 26, F.b8(44), C.paper, 'center'); }
    if (k >= 1) { const pn = b.pts[n]; text(b.fmt ? b.fmt(pn[1]) : String(pn[1]), Xi(n) + 30, Y(pn[1]) + 14, F.b8(44), C.acc, 'left'); }
    if (b.badge) badge(b.badge.txt, b.badge.x || 1560, b.badge.y || 560, seg(t, b.badge.T, b.badge.T + .22), 64, C.acc, C.white);
  },
};

// two schematic curves that start together and diverge
K.diverge = {
  prep(b) { b.A = b.t0 + .4; b.D = Math.max(b.A + .8, anchor(b, b.at)); ev(b.A, 'draw', { dur: 1.2 }); ev(b.D, 'swipe'); },
  draw(b, t) {
    const x = 150; kicker(b.kick, x + 4, 200, rv(t, b.t0 + .05));
    pushUp(rv(t, b.t0 + .1, .35), 286, 66, () => text(b.title, x, 286, F.b8(60), C.white, 'left', 2));
    const X0 = 200, X1 = 1600, XD = 760, Y0 = 680;
    ctx.strokeStyle = 'rgba(241,235,221,.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(X0, 780); ctx.lineTo(X1 + 40, 780); ctx.stroke();
    text(b.xl || 'TIME →', X1 + 40, 820, F.mono(20), C.grey2, 'right', 2);
    const k1 = eio(seg(t, b.A, b.A + 1.0)), k2 = eio(seg(t, b.D, b.D + 1.6));
    const f1 = x => Y0 - (x - X0) * .12, f2 = x => x < XD ? f1(x) : f1(XD) - (x - XD) * .44, f3 = x => x < XD ? f1(x) : f1(XD) - (x - XD) * .015;
    const drawC = (f, col, w, xe) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); for (let xx = X0; xx <= xe; xx += 8) xx === X0 ? ctx.moveTo(xx, f(xx)) : ctx.lineTo(xx, f(xx)); ctx.stroke(); };
    drawC(f1, C.paper, 6, lerp(X0, XD, k1));
    if (k2 > 0) { const xe = lerp(XD, X1, k2); drawC(f2, C.paper, 6, xe); drawC(f3, C.acc, 8, xe);
      ctx.globalAlpha = clamp(k2 * 2); text(b.top, xe - 10, f2(xe) - 30, F.b8(44), C.paper, 'right', 2); text(b.bot, xe - 10, f3(xe) + 58, F.b8(44), C.acc, 'right', 2); ctx.globalAlpha = 1; }
    else if (k1 > 0) text(b.both || '', X0 + 20, f1(X0) - 40, F.b8(40), C.paper, 'left', 2);
  },
};

// stacked bar: segs [label, width, col, anchor, {to, label2, at2}]
K.stack = {
  prep(b) { b.segs.forEach((s, i) => { s.T = Math.max(b.t0 + .3 + i * .3, anchor(b, s[3], i)); ev(s.T, 'bar'); if (s[4]) { s[4].T = anchor(b, s[4].at); ev(s[4].T, 'swipe'); } }); if (b.tot) { b.tot.T = anchor(b, b.tot.at, 5); ev(b.tot.T, 'ding'); } },
  draw(b, t) {
    const x = 150; kicker(b.kick, x + 4, 200, rv(t, b.t0 + .05));
    pushUp(rv(t, b.t0 + .1, .35), 286, 66, () => text(b.title, x, 286, F.b8(60), C.white, 'left', 2));
    let cx = x; const y = 440, h = 150;
    b.segs.forEach((s, i) => {
      const k = eio(seg(t, s.T, s.T + .5)); let w = s[1] * k;
      if (s[4]) w = lerp(w, s[4].to, eio(seg(t, s[4].T, s[4].T + 1.2)));
      if (w <= 0) return;
      ctx.fillStyle = s[2] === 'acc' ? C.acc : s[2] === 'grey' ? C.grey2 : C.paper; ctx.fillRect(cx, y, w, h);
      ctx.fillStyle = C.ink; ctx.fillRect(cx + w - 4, y, 4, h);
      const lab = s[4] && t > s[4].T + .6 ? s[4].label2 : s[0];
      ctx.save(); ctx.globalAlpha = clamp(k * 2); const ls = wrap(lab, F.b8(38), Math.max(260, w - 20));
      ls.forEach((L, j) => text(L, cx + 4, y + h + 60 + j * 44, F.b8(38), s[2] === 'acc' ? C.acc : C.white, 'left', 2)); ctx.restore();
      cx += w;
    });
    if (b.gap) { const g = rv(t, b.gap.T ??= anchor(b, b.gap.at)); if (g > 0) { ctx.save(); ctx.setLineDash([14, 10]); ctx.strokeStyle = C.acc; ctx.lineWidth = 4; ctx.strokeRect(cx, y, (b.gap.w - (cx - x)) * g, h); ctx.restore(); ctx.globalAlpha = g; text(b.gap.txt, cx + 20, y - 24, F.b8(40), C.acc, 'left', 2); ctx.globalAlpha = 1; } }
    if (b.tot) { const k = rv(t, b.tot.T); ctx.save(); ctx.globalAlpha = k; ctx.strokeStyle = C.gold; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y - 40); ctx.lineTo(x, y - 60); ctx.lineTo(cx, y - 60); ctx.lineTo(cx, y - 40); ctx.stroke(); text(b.tot.txt, (x + cx) / 2, y - 80, F.b8(44), C.gold, 'center', 2); ctx.restore(); }
  },
};

// document card flying in: org, title, rows [k, v, anchor]; optional stamp
K.doc = {
  prep(b) { b.T = b.t0 + .1; ev(b.T, 'paper'); (b.rows || []).forEach((r, i) => { r.T = Math.max(b.t0 + .7 + i * .25, anchor(b, r[2], i)); ev(r.T, 'mark'); }); },
  draw(b, t) {
    const k = seg(t, b.T, b.T + .55), e = eo(k);
    const DWd = b.w || 980, DH = b.h || 640;
    const cx = lerp(2300, b.cx || 900, e), cy = lerp(700, 450, e) - Math.sin(e * Math.PI) * 60, rot = lerp(.35, b.rot ?? -.025, e);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot + Math.sin((t - b.t0) * .4) * .004); ctx.translate(-DWd / 2, -DH / 2);
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(18, 24, DWd, DH);
    ctx.fillStyle = C.paper; ctx.fillRect(0, 0, DWd, DH);
    ctx.fillStyle = C.ink; ctx.fillRect(0, 0, DWd, 120);
    ctx.fillStyle = C.acc; ctx.fillRect(0, 120, DWd, 8);
    text(b.org, 40, 52, F.mono(22), C.gold, 'left', 3);
    const ts = fitSize([b.title], F.b8, 56, DWd - 80, 2); text(b.title, 40, 104, F.b8(ts), C.paper, 'left', 2);
    (b.rows || []).forEach((r, i) => {
      const y = 200 + i * (b.rh || 96), rk = rv(t, r.T, .25);
      ctx.fillStyle = '#D9D0BA'; ctx.fillRect(40, y + 28, DWd - 80, 2);
      if (rk <= 0) { ctx.fillStyle = '#D9D0BA'; ctx.fillRect(40, y - 14, 300, 14); return; }
      if (r[3]) { ctx.fillStyle = 'rgba(216,67,42,.22)'; ctx.fillRect(34, y - 48, (DWd - 68) * eio(seg(t, r.T + .2, r.T + .6)), 66); }
      ctx.save(); ctx.globalAlpha = rk;
      if (r[0]) { text(r[0], 40, y, F.mono(24), '#6B6252', 'left', 2); text(r[1], DWd - 40, y + 4, F.b8(48), C.ink, 'right', 1); }
      else text(r[1], 40, y + 4, F.b8(46), C.ink, 'left', 1);
      ctx.restore();
    });
    if (b.foot) text(b.foot, 40, DH - 34, F.mono(18), '#6B6252', 'left', 2);
    ctx.restore();
  },
};

// pull line: big statement with the red asterisk as the mark, underline on a phrase
K.pull = {
  prep(b) { b.lines.forEach((L, i) => { b['T' + i] = Math.max(b.t0 + .2 + i * .18, anchor(b, b.at?.[i], i)); }); ev(b.t0 + .05, 'quote'); if (b.ul) { b.ul.T = anchor(b, b.ul.at); ev(b.ul.T, 'mark'); } },
  draw(b, t) {
    const x = 330, n = b.lines.length, size = fitSize(b.lines, F.b8, n > 2 ? 120 : 150, 1440, 1), lh = size * 1.02, y0 = n > 2 ? 360 : 420;
    const qk = seg(t, b.t0 + .05, b.t0 + .35);
    if (qk > 0) { const s = back(qk, 2.2), ah = 190, aw = ah * IM.ast.width / IM.ast.height; ctx.save(); ctx.translate(210, y0 - size * .55); ctx.rotate((1 - eo(qk)) * -1.5 + Math.sin((t - b.t0) * .6) * .05); ctx.scale(s, s); ctx.drawImage(IM.ast, -aw / 2, -ah / 2, aw, ah); ctx.restore(); }
    kicker(b.kick, x + 4, y0 - size - 30, rv(t, b.t0 + .1));
    b.lines.forEach((L, i) => {
      const y = y0 + i * lh;
      if (b.ul && b.ul.i === i) { const u = eio(seg(t, b.ul.T, b.ul.T + .4)); if (u > 0) { const pre = L.indexOf(b.ul.w), px = x + tw(L.slice(0, pre), F.b8(size), 1), pw = tw(b.ul.w, F.b8(size), 1); ctx.fillStyle = C.acc; ctx.fillRect(px, y + 16, pw * u, 14); } }
      pushUp(seg(t, b['T' + i], b['T' + i] + .32), y, size, () => text(L, x, y, F.b8(size), b.acc === i ? C.acc : C.white, 'left', 1));
    });
    if (b.who) { const k = rv(t, b['T' + (n - 1)] + .3); ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = C.gold; ctx.fillRect(x, y0 + (n - 1) * lh + 60, 60 * k, 4); text(b.who, x, y0 + (n - 1) * lh + 112, F.b8(34), C.paper, 'left', 2); ctx.restore(); }
  },
};

// checklist: title + items [text, anchor, mark?]
K.list = {
  prep(b) { b.items.forEach((it, i) => { it.T = Math.max(b.t0 + .35 + i * .2, anchor(b, it[1], i)); ev(it.T, 'row'); ev(it.T + .12, (it[2] || b.mark) === 'x' ? 'tick_x' : 'tick_ok'); }); if (b.cap) { b.cap.T = anchor(b, b.cap.at, 9); ev(b.cap.T, 'stamp_l'); } },
  draw(b, t) {
    const x = 150, n = b.items.length; kicker(b.kick, x + 4, 200, rv(t, b.t0 + .05));
    const ts = fitSize([b.title], F.b8, 84, 1600, 2);
    pushUp(rv(t, b.t0 + .1, .35), 300, ts, () => text(b.title, x, 300, F.b8(ts), C.white, 'left', 2));
    const cols = n > 5 ? 2 : 1, per = Math.ceil(n / cols), gap = per > 4 ? 84 : 100, fs = cols > 1 ? 46 : per > 4 ? 50 : 58;
    b.items.forEach((it, i) => {
      const c = Math.floor(i / per), r = i % per, xx = x + c * 860, y = 400 + r * gap, k = seg(t, it.T, it.T + .3);
      if (k <= 0) { ctx.fillStyle = C.ink3; ctx.fillRect(xx, y - 30, 52, 52); return; }
      ctx.save(); ctx.translate((1 - eo(k)) * 60, 0); ctx.globalAlpha = clamp(k * 3);
      ctx.fillStyle = 'rgba(27,30,35,.9)'; ctx.fillRect(xx + 70, y - 44, Math.min(cols > 1 ? 780 : 1500, tw(it[0], F.b8(fs), 2) + 50), gap - 14);
      const mk = it[2] || b.mark; text(it[0], xx + 92, y + fs * .34, F.b8(fs), mk === 'x' ? C.grey : C.white, 'left', 2);
      if (mk === 'x') { const sx = eio(seg(t, it.T + .2, it.T + .5)); ctx.fillStyle = C.acc; ctx.fillRect(xx + 86, y - 2, (tw(it[0], F.b8(fs), 2) + 14) * sx, 7); }
      ctx.restore();
      markBox(mk || 'tick', xx + 26, y - 4, seg(t, it.T + .08, it.T + .3));
    });
    if (b.cap) { const k = seg(t, b.cap.T, b.cap.T + .25); if (k > 0) badge(b.cap.txt, b.cap.x || 1340, b.cap.y || 240, k, 40, C.acc, C.white); }
  },
};

// tiles: up to 6 boxes with icon + label popping on words; cap line
K.tiles = {
  prep(b) { b.items.forEach((it, i) => { it.T = Math.max(b.t0 + .35 + i * .25, anchor(b, it[2], i)); ev(it.T, 'pop'); }); if (b.cap) { b.cap.T = anchor(b, b.cap.at, 9); ev(b.cap.T, 'stamp_l'); } },
  draw(b, t) {
    const x = 150, n = b.items.length; kicker(b.kick, x + 4, 200, rv(t, b.t0 + .05));
    pushUp(rv(t, b.t0 + .1, .35), 296, 76, () => text(b.title, x, 296, F.b8(72), C.white, 'left', 2));
    const cols = n <= 3 ? n : n === 4 ? 4 : 3, rows = Math.ceil(n / cols), tw0 = cols === 4 ? 380 : cols === 3 ? 500 : 640, th = rows > 1 ? 210 : 360, gapx = 28;
    const X0 = (W - (cols * tw0 + (cols - 1) * gapx)) / 2;
    b.items.forEach((it, i) => {
      const c = i % cols, r = Math.floor(i / cols), xx = X0 + c * (tw0 + gapx), y = 350 + r * (th + 24), k = seg(t, it.T, it.T + .35);
      ctx.fillStyle = 'rgba(34,38,44,.5)'; ctx.fillRect(xx, y, tw0, th);
      if (k <= 0) return;
      const s = back(k, 1.8); ctx.save(); ctx.translate(xx + tw0 / 2, y + th / 2); ctx.scale(s, s); ctx.translate(-tw0 / 2, -th / 2);
      ctx.fillStyle = C.ink2; ctx.fillRect(0, 0, tw0, th); ctx.fillStyle = it[3] ? C.acc : C.gold; ctx.fillRect(0, 0, tw0, 6);
      if (rows > 1) { icon(it[1], 80, th / 2, .55); const ls = wrap(it[0], F.b8(40), tw0 - 180); ls.forEach((L, j) => text(L, 160, th / 2 + 14 - (ls.length - 1) * 22 + j * 44, F.b8(40), C.white, 'left', 1)); }
      else { icon(it[1], tw0 / 2, th * .42, .8); const ls = wrap(it[0], F.b8(40), tw0 - 40); ls.forEach((L, j) => text(L, tw0 / 2, th - 50 - (ls.length - 1) * 44 + j * 44, F.b8(40), C.white, 'center', 1)); }
      ctx.restore();
    });
    if (b.cap) { const k = rv(t, b.cap.T); ctx.save(); ctx.globalAlpha = k; const y = 350 + rows * (th + 24) + 70; ctx.fillStyle = C.acc; ctx.fillRect(X0, y - 50, 10, 60); text(b.cap.txt, X0 + 30, y, F.b8(50), C.paper, 'left', 2); ctx.restore(); }
  },
};

// split: two panels, each {tab, big, items:[[text, at]], at}; verdict on one side
K.split = {
  prep(b) { [b.L, b.R].forEach((P, j) => { P.T = Math.max(b.t0 + .2 + j * .4, anchor(b, P.at, j * 2)); ev(P.T, 'card'); (P.items || []).forEach((it, i) => { it.T = Math.max(P.T + .3, anchor(b, it[1], i + 2)); ev(it.T, 'row'); }); if (P.mark) { P.mark.T = anchor(b, P.mark.at, 6); ev(P.mark.T, P.mark.type === 'x' ? 'tick_x' : 'tick_ok'); } }); },
  draw(b, t) {
    kicker(b.kick, 154, 170, rv(t, b.t0 + .05));
    [b.L, b.R].forEach((P, j) => {
      const x = j ? 990 : 130, w = 800, y = 220, h = 580, k = seg(t, P.T, P.T + .4);
      ctx.fillStyle = 'rgba(34,38,44,.45)'; ctx.fillRect(x, y, w, h);
      if (k <= 0) return;
      ctx.save(); ctx.translate(0, (1 - eo(k)) * 50); ctx.globalAlpha = clamp(k * 2);
      ctx.fillStyle = C.ink2; ctx.fillRect(x, y, w, h); const hot = P.hot; ctx.fillStyle = hot ? C.acc : C.grey2; ctx.fillRect(x, y, w, 8);
      const tabW = tw(P.tab, F.b8(32), 3) + 40; ctx.fillStyle = hot ? C.acc : C.ink4; ctx.fillRect(x, y - 50, tabW, 50); text(P.tab, x + 20, y - 14, F.b8(32), C.white, 'left', 3);
      const fs = fitSize(wrap(P.big, F.b8(84), w - 80), F.b8, 84, w - 80, 1); const ls = wrap(P.big, F.b8(fs), w - 80);
      ls.forEach((L, i) => text(L, x + 40, y + 110 + i * fs, F.b8(fs), hot ? C.acc : C.white, 'left', 1));
      (P.items || []).forEach((it, i) => { const ik = rv(t, it.T, .25); if (ik <= 0) return; ctx.save(); ctx.globalAlpha *= ik; const yy = y + 130 + ls.length * fs + i * 62; markBox('arrow', x + 56, yy - 12, 1); text(it[0], x + 86, yy, F.b6(40), C.grey, 'left', 2); ctx.restore(); });
      ctx.restore();
      if (P.mark) markBox(P.mark.type, x + w - 60, y + 70, seg(t, P.mark.T, P.mark.T + .3));
    });
    if (!b.noVs) { const vk = seg(t, b.R.T - .1, b.R.T + .2); if (vk > 0) { ctx.save(); ctx.translate(960, 510); ctx.scale(back(vk, 2), back(vk, 2)); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = C.gold; ctx.lineWidth = 3; ctx.stroke(); text(b.vs || 'VS', 0, 13, F.b8(36), C.gold, 'center', 1); ctx.restore(); } }
  },
};

// icon grid: groups [{icon, n, at, col}] + counter label
K.grid = {
  prep(b) { b.groups.forEach((g, i) => { g.T = Math.max(b.t0 + .3, anchor(b, g.at, i)); for (let j = 0; j < Math.min(g.n, 12); j++) ev(g.T + j * (g.dur || 1.2) / Math.min(g.n, 12), 'tick'); }); if (b.big) { b.big.T = anchor(b, b.big.at, 4); ev(b.big.T, 'hit_s'); } },
  draw(b, t) {
    const x = 150; kicker(b.kick, x + 4, 200, rv(t, b.t0 + .05));
    pushUp(rv(t, b.t0 + .1, .35), 286, 66, () => text(b.title, x, 286, F.b8(60), C.white, 'left', 2));
    b.groups.forEach(g => {
      const cols = g.cols || 15, sz = g.sz || 70;
      for (let j = 0; j < g.n; j++) {
        const tj = g.T + j * (g.dur || 1.2) / g.n, k = seg(t, tj, tj + .2); if (k <= 0) continue;
        const cx = (g.x || 190) + (j % cols) * sz, cy = (g.y || 400) + Math.floor(j / cols) * sz * 1.25, s = back(k, 2) * sz / 200;
        if (g.icon === 'person') person(cx, cy + 24 * s, s * 1.6, g.col || C.acc); else icon(g.icon, cx, cy, s, g.col || C.paper, C.acc);
      }
    });
    if (b.big) { const k = rv(t, b.big.T); ctx.save(); ctx.globalAlpha = k; text(b.big.txt, b.big.x || 1780, b.big.y || 540, F.b8(b.big.size || 200), C.acc, 'right', 1); text(b.big.sub, b.big.x || 1780, (b.big.y || 540) + 70, F.b8(44), C.paper, 'right', 2); ctx.restore(); }
    if (b.key) { ctx.save(); ctx.globalAlpha = rv(t, b.t0 + .5); person(170, 800, .32, C.acc); text(b.key, 200, 808, F.mono(22), C.grey, 'left', 2); ctx.restore(); }
  },
};

// arrows from causes to effects: rows [left, right, anchor]
K.conv = {
  prep(b) { b.rows.forEach((r, i) => { r.T = Math.max(b.t0 + .35 + i * .3, anchor(b, r[2], i)); ev(r.T, 'row'); ev(r.T + .35, 'swipe'); }); },
  draw(b, t) {
    const x = 150, n = b.rows.length; kicker(b.kick, x + 4, 200, rv(t, b.t0 + .05));
    const ts = fitSize([b.title], F.b8, 72, 1620, 2);
    pushUp(rv(t, b.t0 + .1, .35), 296, ts, () => text(b.title, x, 296, F.b8(ts), C.white, 'left', 2));
    const gap = n > 3 ? 112 : 136;
    b.rows.forEach((r, i) => {
      const y = 400 + i * gap, k = seg(t, r.T, r.T + .3), k2 = eio(seg(t, r.T + .25, r.T + .6));
      ctx.fillStyle = 'rgba(34,38,44,.5)'; ctx.fillRect(x, y - 46, 1620, gap - 22);
      if (k <= 0) return;
      ctx.save(); ctx.globalAlpha = clamp(k * 3); ctx.fillStyle = C.ink2; ctx.fillRect(x, y - 46, 700, gap - 22); ctx.fillStyle = C.grey2; ctx.fillRect(x, y - 46, 8, gap - 22);
      text(r[0], x + 30, y + 18, F.b8(46), C.white, 'left', 2); ctx.restore();
      if (k2 > 0) {
        ctx.strokeStyle = C.acc; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + 720, y - 6); ctx.lineTo(x + 720 + 140 * k2, y - 6); ctx.stroke();
        ctx.fillStyle = C.acc; ctx.beginPath(); ctx.moveTo(x + 720 + 140 * k2 + 18, y - 6); ctx.lineTo(x + 720 + 140 * k2, y - 20); ctx.lineTo(x + 720 + 140 * k2, y + 8); ctx.fill();
        ctx.save(); ctx.beginPath(); ctx.rect(x + 900, y - 50, 800, gap); ctx.clip(); text(r[1], x + 900 + (1 - k2) * -120, y + 18, F.b8(46), r[3] ? C.acc : C.paper, 'left', 2); ctx.restore();
      }
    });
  },
};

// one source fanning out to several destinations
K.flow = {
  prep(b) { b.from.T = b.t0 + .3; b.outs.forEach((o, i) => { o.T = Math.max(b.t0 + .6 + i * .3, anchor(b, o[1], i)); ev(o.T, 'swipe'); }); if (b.cap) { b.cap.T = anchor(b, b.cap.at, 8); ev(b.cap.T, 'stamp_l'); } },
  draw(b, t) {
    const x = 150; kicker(b.kick, x + 4, 200, rv(t, b.t0 + .05));
    pushUp(rv(t, b.t0 + .1, .35), 286, 66, () => text(b.title, x, 286, F.b8(60), C.white, 'left', 2));
    const sk = rv(t, b.from.T), sx = 150, sy = 560;
    ctx.save(); ctx.globalAlpha = sk; ctx.fillStyle = C.paper; ctx.fillRect(sx, sy - 90, 460, 180); icon('coin', sx + 90, sy, .6); const ls = wrap(b.from.txt, F.b8(40), 260); ls.forEach((L, j) => text(L, sx + 170, sy - 10 + j * 44 - (ls.length - 1) * 16, F.b8(40), C.ink, 'left', 1)); ctx.restore();
    const n = b.outs.length;
    b.outs.forEach((o, i) => {
      const k = eio(seg(t, o.T, o.T + .6)); if (k <= 0) return;
      const ty = 390 + i * (380 / Math.max(1, n - 1)), x0 = sx + 460, x1 = 1180;
      ctx.strokeStyle = o[2] ? C.acc : C.gold; ctx.lineWidth = o[2] ? 10 : 6; ctx.beginPath();
      for (let s = 0; s <= 1.0001; s += .05) { const u = s * k, xx = lerp(x0, x1, u), yy = lerp(sy, ty, eio(u)); s ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); } ctx.stroke();
      if (k > .9) { ctx.save(); ctx.globalAlpha = seg(k, .9, 1); ctx.fillStyle = o[2] ? C.acc : C.ink2; ctx.fillRect(x1 + 10, ty - 40, 560, 80); text(o[0], x1 + 34, ty + 15, F.b8(42), o[2] ? C.white : C.paper, 'left', 2); ctx.restore(); }
    });
    if (b.cap) { const k = rv(t, b.cap.T); ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = C.acc; ctx.fillRect(150, 770, 10, 50); text(b.cap.txt, 180, 810, F.b8(46), C.paper, 'left', 2); ctx.restore(); }
  },
};

// two spec cards side by side
K.vs = {
  prep(b) { b.cards.forEach((c, i) => { c.T = Math.max(b.t0 + .2 + i * .5, anchor(b, c.at, i * 3)); ev(c.T, 'card'); c.rows.forEach((r, j) => { r.T = Math.max(c.T + .3 + j * .2, anchor(b, r[2], i * 3 + j + 1)); ev(r.T, 'flap'); }); }); },
  draw(b, t) {
    kicker(b.kick, 154, 170, rv(t, b.t0 + .05));
    b.cards.forEach((c, i) => {
      const x = i ? 990 : 130, y = 220, w = 800, h = 580, k = seg(t, c.T, c.T + .45);
      ctx.fillStyle = 'rgba(34,38,44,.45)'; ctx.fillRect(x, y, w, h); if (k <= 0) return;
      ctx.save(); ctx.translate((1 - eo(k)) * (i ? 300 : -300), 0); ctx.globalAlpha = clamp(k * 2);
      panel(x, y, w, h, 1, i ? C.acc : C.gold);
      if (c.flag) c.flag(x + w - 170, y + 50);
      text(c.kick, x + 40, y + 66, F.mono(22), C.gold, 'left', 3);
      text(c.title, x + 40, y + 136, F.b8(60), C.white, 'left', 1);
      c.rows.forEach((r, j) => {
        const rk = rv(t, r.T, .25), yy = y + 250 + j * 150; ctx.save(); ctx.globalAlpha *= rk;
        text(r[0], x + 40, yy - 40, F.mono(22), C.grey2, 'left', 2);
        const fs = fitSize([r[1]], F.b8, r[3] ? 104 : 80, w - 80, 1); text(r[1], x + 40, yy + 52, F.b8(fs), r[3] ? C.acc : C.paper, 'left', 1); ctx.restore();
      });
      ctx.restore();
    });
  },
};

// horizontal timeline with markers [label, sub, anchor, x 0..1]
K.timeline = {
  prep(b) { b.A = b.t0 + .3; ev(b.A, 'draw', { dur: 1 }); b.pts.forEach((p, i) => { p.T = Math.max(b.t0 + .5 + i * .3, anchor(b, p[2], i)); ev(p.T, 'pop'); }); },
  draw(b, t) {
    const x = 150; kicker(b.kick, x + 4, 200, rv(t, b.t0 + .05));
    pushUp(rv(t, b.t0 + .1, .35), 286, 66, () => text(b.title, x, 286, F.b8(60), C.white, 'left', 2));
    const X0 = 200, X1 = 1720, Y = 560, k = eio(seg(t, b.A, b.A + 1.2));
    ctx.fillStyle = C.line; ctx.fillRect(X0, Y - 3, (X1 - X0) * k, 6);
    ctx.fillStyle = C.gold; ctx.beginPath(); ctx.moveTo(X0 + (X1 - X0) * k + 24, Y); ctx.lineTo(X0 + (X1 - X0) * k, Y - 14); ctx.lineTo(X0 + (X1 - X0) * k, Y + 14); ctx.fill();
    b.pts.forEach((p, i) => {
      const pk = seg(t, p.T, p.T + .3); if (pk <= 0) return; const px = lerp(X0, X1, p[3]), up = i % 2 === 0;
      ctx.save(); ctx.translate(px, Y); ctx.scale(back(pk, 2), back(pk, 2)); ctx.fillStyle = p[4] ? C.acc : C.paper; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.restore();
      ctx.save(); ctx.globalAlpha = clamp(pk * 2); ctx.fillStyle = p[4] ? C.acc : C.grey2; ctx.fillRect(px - 2, up ? Y - 120 : Y + 20, 4, 100);
      const al = p[3] > .8 ? 'right' : p[3] < .15 ? 'left' : 'center', tx = al === 'right' ? px + 10 : al === 'left' ? px - 10 : px;
      text(p[0], tx, up ? Y - 180 : Y + 180, F.b8(50), p[4] ? C.acc : C.white, al, 2); text(p[1], tx, up ? Y - 136 : Y + 222, F.b6(32), C.grey, al, 2); ctx.restore();
    });
  },
};

// receipt printing lines [item, note, anchor]
K.receipt = {
  prep(b) { b.items.forEach((it, i) => { it.T = Math.max(b.t0 + .5 + i * .4, anchor(b, it[2], i)); ev(it.T, 'print'); }); if (b.tot) { b.tot.T = anchor(b, b.tot.at, 9); ev(b.tot.T, 'stamp'); } },
  draw(b, t) {
    kicker(b.kick, 154, 200, rv(t, b.t0 + .05));
    pushUp(rv(t, b.t0 + .1, .35), 296, 76, () => text(b.title, 150, 296, F.b8(72), C.white, 'left', 2));
    const n = b.items.filter(it => t >= it.T).length, RW = 760, x = 1000;
    const hgt = 230 + n * 120 + (b.tot && t > b.tot.T ? 130 : 0), ytop = 860 - hgt;
    ctx.save(); ctx.translate(x, 0); ctx.rotate(.015);
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(16, ytop + 20, RW, hgt);
    ctx.fillStyle = C.paper; ctx.beginPath(); ctx.moveTo(0, ytop); for (let i = 0; i <= 38; i++) ctx.lineTo(i * RW / 38, ytop + (i % 2 ? 12 : 0)); ctx.lineTo(RW, 900); ctx.lineTo(0, 900); ctx.fill();
    text(b.head || 'HOUSEHOLD · MONTHLY', RW / 2, ytop + 70, F.mono(26), '#6B6252', 'center', 3);
    ctx.fillStyle = '#6B6252'; ctx.setLineDash([8, 8]); ctx.fillRect(30, ytop + 100, RW - 60, 2); ctx.setLineDash([]);
    b.items.forEach((it, i) => { if (t < it.T) return; const y = ytop + 170 + i * 120, k = rv(t, it.T, .2); ctx.save(); ctx.globalAlpha = k; text(it[0], 40, y, F.b8(52), C.ink, 'left', 2); text(it[1], 40, y + 40, F.mono(22), C.accD, 'left', 1); ctx.restore(); });
    if (b.tot && t > b.tot.T) { const y = ytop + 170 + n * 120; ctx.fillStyle = C.ink; ctx.fillRect(30, y - 30, RW - 60, 4); text('TOTAL', 40, y + 50, F.b8(60), C.ink, 'left', 3); text(b.tot.txt, RW - 40, y + 50, F.b8(60), C.acc, 'right', 2); }
    ctx.restore();
  },
};

// classified ad card built field by field
K.listing = {
  prep(b) { b.T = b.t0 + .1; ev(b.T, 'paper'); b.rows.forEach((r, i) => { r.T = Math.max(b.t0 + .6 + i * .3, anchor(b, r[1], i)); ev(r.T, r[2] ? 'stamp_l' : 'type'); }); },
  draw(b, t) {
    const k = eo(seg(t, b.T, b.T + .5)), x = 560, y = 170, w = 820, h = 620;
    ctx.save(); ctx.translate(lerp(-900, 0, k), 0); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(-.02); ctx.translate(-x - w / 2, -y - h / 2);
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(x + 16, y + 20, w, h); ctx.fillStyle = C.paper; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = C.ink; ctx.fillRect(x, y, w, 100); text('ROOM FOR RENT', x + 40, y + 70, F.b8(62), C.paper, 'left', 3);
    text(b.where || 'GREATER TORONTO AREA', x + w - 40, y + 64, F.mono(20), C.gold, 'right', 2);
    b.rows.forEach((r, i) => {
      if (t < r.T) return; const yy = y + 190 + i * 100, n = Math.floor(seg(t, r.T, r.T + .5) * r[0].length);
      if (r[2]) { const hk = eio(seg(t, r.T + .4, r.T + .8)); ctx.fillStyle = 'rgba(216,67,42,.9)'; ctx.fillRect(x + 30, yy - 54, (tw(r[0], F.b8(54), 1) + 30) * hk, 72); }
      text(r[0].slice(0, r[2] ? r[0].length : n), x + 44, yy, F.b8(54), r[2] && t > r.T + .6 ? C.white : C.ink, 'left', 1);
    });
    ctx.restore();
  },
};

// search box typing a query, then a result count
K.search = {
  prep(b) { b.T = Math.max(b.t0 + .3, anchor(b, b.at)); ev(b.T, 'type'); b.res.T = anchor(b, b.res.at, 4); ev(b.res.T, 'roll'); ev(b.res.T + .6, 'hit_s'); if (b.cap) { b.cap.T = anchor(b, b.cap.at, 6); ev(b.cap.T, 'stamp_l'); } },
  draw(b, t) {
    kicker(b.kick, 154, 200, rv(t, b.t0 + .05));
    const x = 150, y = 280, w = 1300, bk = rv(t, b.t0 + .15);
    ctx.save(); ctx.globalAlpha = bk; ctx.fillStyle = C.paper; ctx.fillRect(x, y, w, 120); ctx.fillStyle = C.acc; ctx.fillRect(x + w, y, 220, 120); text('SEARCH', x + w + 110, y + 78, F.b8(44), C.white, 'center', 3);
    const n = Math.floor(seg(t, b.T, b.T + .8) * b.q.length); const s = b.q.slice(0, n); const ww = text(s, x + 40, y + 84, F.b8(68), C.ink, 'left', 1);
    if (Math.floor(t * 3) % 2 === 0 || n < b.q.length) { ctx.fillStyle = C.ink; ctx.fillRect(x + 48 + ww, y + 24, 6, 72); }
    ctx.fillStyle = C.ink3; ctx.fillRect(x, y + 150, tw(b.cat, F.mono(24), 2) + 40, 52); text(b.cat, x + 20, y + 186, F.mono(24), C.gold, 'left', 2);
    ctx.restore();
    const rk = eio(seg(t, b.res.T, b.res.T + .6)); if (rk > 0) { text(b.res.pre + Math.round(b.res.v * rk) + b.res.suf, x, 700, F.b8(230), C.acc, 'left', 2); text(b.res.lab, x + 10, 770, F.b8(48), C.white, 'left', 2); }
    if (b.cap) { const k = rv(t, b.cap.T); ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = C.ink2; ctx.fillRect(1040, 560, 720, 150); ctx.fillStyle = C.gold; ctx.fillRect(1040, 560, 8, 150); wrap(b.cap.txt, F.b8(40), 640).forEach((L, j) => text(L, 1080, 620 + j * 46, F.b8(40), C.paper, 'left', 2)); ctx.restore(); }
  },
};

// —— maps ——
let GEO = null; const MP = {};
function buildMaps() { for (const v of ['natl', 'world', 'can']) { const g = GEO[v]; MP[v] = { cs: g.countries.map(c => ({ name: c.name, p: new Path2D(c.d) })), ab: g.ab ? new Path2D(g.ab) : null, grat: new Path2D(g.grat), pts: g.pts }; } }
// schematic Lake Ontario / Highway 407 frame (screen coords)
const LAKE = [[430, 600], [560, 560], [700, 520], [860, 470], [1050, 452], [1300, 440], [1600, 430], [1960, 420], [1960, 760], [1600, 790], [1300, 800], [1000, 790], [760, 760], [560, 700], [430, 640]];
const HWY = [[200, 470], [330, 400], [520, 330], [720, 300], [940, 290], [1180, 300], [1420, 300], [1640, 280], [1800, 250]];
const PTS407 = { toronto: [900, 455], niagara: [650, 820], burlington: [330, 545] };
function polyPath(P) { const p = new Path2D(); P.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); return p; }
function polyLen(P, k) { const segs = []; let L = 0; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); segs.push(d); L += d; } let r = L * k; const out = [P[0]]; for (let i = 1; i < P.length; i++) { if (r >= segs[i - 1]) { out.push(P[i]); r -= segs[i - 1]; } else { const f = r / segs[i - 1]; out.push([lerp(P[i - 1][0], P[i][0], f), lerp(P[i - 1][1], P[i][1], f)]); break; } } return out; }
function pin(x, y, label, k, hot = true, side = 'r') {
  if (k <= 0) return; const rb = clamp(k * 1.6);
  if (rb < 1) { ctx.strokeStyle = `rgba(216,67,42,${1 - rb})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, 14 + rb * 120, 0, Math.PI * 2); ctx.stroke(); }
  ctx.fillStyle = C.ink; ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = hot ? C.acc : C.paper; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill();
  if (!label) return; ctx.save(); ctx.globalAlpha = clamp(k * 2);
  const lw = tw(label, F.b8(34), 2) + 44, lx = side === 'l' ? x - lw - 26 : x + 26, ly = y - 26;
  ctx.fillStyle = 'rgba(18,20,23,.92)'; ctx.fillRect(lx, ly, lw, 52); ctx.fillStyle = hot ? C.acc : C.gold; ctx.fillRect(lx, ly, 6, 52); text(label, lx + 22, ly + 38, F.b8(34), C.white, 'left', 2); ctx.restore();
}
function arc(a, b2, k, col = C.acc, lift = .3, w = 5) {
  if (k <= 0) return null; const mx = (a[0] + b2[0]) / 2, my = (a[1] + b2[1]) / 2 - Math.hypot(b2[0] - a[0], b2[1] - a[1]) * lift;
  ctx.strokeStyle = col; ctx.lineWidth = w; ctx.setLineDash([16, 10]); ctx.lineDashOffset = -k * 60; ctx.beginPath();
  let p = a; ctx.moveTo(...a); for (let s = .02; s <= k + 1e-6; s += .02) { const u = s; p = [(1 - u) * (1 - u) * a[0] + 2 * (1 - u) * u * mx + u * u * b2[0], (1 - u) * (1 - u) * a[1] + 2 * (1 - u) * u * my + u * u * b2[1]]; ctx.lineTo(...p); } ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(p[0], p[1], 9, 0, Math.PI * 2); ctx.fill(); return p;
}
K.map = {
  prep(b) {
    (b.pins || []).forEach((p, i) => { p.T = Math.max(b.t0 + .3 + i * .3, anchor(b, p[2], i)); ev(p.T, 'pulse'); });
    (b.arcs || []).forEach((a, i) => { a.T = Math.max(b.t0 + .4, anchor(b, a[2], i + 2)); ev(a.T, 'zoom'); });
    (b.hi || []).forEach((h, i) => { h.T = Math.max(b.t0 + .1, anchor(b, h[1], i)); ev(h.T, 'tick'); });
    if (b.road) { b.road.T = Math.max(b.t0 + .3, anchor(b, b.road.at)); ev(b.road.T, 'draw', { dur: 1.4 }); }
    if (b.car) b.car.T = anchor(b, b.car.at);
    if (b.cap) { b.cap.T = anchor(b, b.cap.at, 6); ev(b.cap.T, 'card'); }
    if (b.fan) { b.fan.T = anchor(b, b.fan.at); ev(b.fan.T, 'zoom'); }
  },
  draw(b, t) {
    ctx.fillStyle = '#0D0F12'; ctx.fillRect(0, 0, W, H);
    const z = lerp(b.z0 || 1, b.z1 || 1.06, eio(seg(t, b.t0, b.t1))), fx = b.fx || 960, fy = b.fy || 480;
    ctx.save(); ctx.translate(fx, fy); ctx.scale(z, z); ctx.translate(-fx, -fy);
    if (b.v === '407') draw407(b, t);
    else {
      const M = MP[b.v];
      ctx.strokeStyle = 'rgba(241,235,221,.05)'; ctx.lineWidth = 1; ctx.stroke(M.grat);
      for (const c of M.cs) {
        const h = (b.hi || []).find(x => x[0] === c.name); let fill = C.ink3;
        if (h) { const k = seg(t, h.T, h.T + .3); fill = k > 0 ? (h[2] ? '#6B2A1E' : '#3A3422') : fill; if (k > 0 && k < 1) fill = '#C9583F'; }
        ctx.fillStyle = fill; ctx.fill(c.p); ctx.strokeStyle = 'rgba(150,156,166,.45)'; ctx.lineWidth = 1.2 / z; ctx.stroke(c.p);
      }
      if (b.ab && M.ab) { const k = seg(t, b.abT ??= anchor(b, b.ab), (b.abT) + .3); if (k > 0) { ctx.fillStyle = k < 1 ? '#E8634A' : C.acc; ctx.fill(M.ab); ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.stroke(M.ab); } }
      if (b.fan) { const k = eio(seg(t, b.fan.T, b.fan.T + 1.6)); const s = M.pts[b.fan.from]; b.fan.to.forEach((key, i) => arc(s, M.pts[key], clamp(k * 1.4 - i * .1), 'rgba(216,67,42,.8)', .25, 3)); }
      (b.arcs || []).forEach(a => { const s = M.pts[a[0]], e = M.pts[a[1]]; const p = arc(s, e, eio(seg(t, a.T, a.T + 1.2)), C.acc, a[4] ?? .3); if (p && a[3] && t > a.T + 1.2) pin(e[0], e[1], a[3], seg(t, a.T + 1.2, a.T + 1.5), true, a[5] || 'r'); });
      (b.pins || []).forEach(p => { const q = M.pts[p[1]]; if (q) pin(q[0], q[1], p[0], seg(t, p.T, p.T + .4), !p[3], p[4] || 'r'); });
    }
    ctx.restore();
    // legend / title block
    const tx = b.tr ? 1820 - Math.max(tw(b.title || '', F.b8(76), 2), tw(b.kick || '', F.mono(24), 4) + 30) : 150, ty = b.tr ? 230 : 160;
    kicker(b.kick, tx, ty, rv(t, b.t0 + .05));
    if (b.title) { const k = rv(t, b.t0 + .15); pushUp(k, ty + 90, 80, () => { ctx.fillStyle = 'rgba(13,15,18,.75)'; ctx.fillRect(tx - 10, ty + 20, tw(b.title, F.b8(76), 2) + 30, 90); text(b.title, tx, ty + 90, F.b8(76), C.white, 'left', 2); }); }
    if (b.cap) { const k = rv(t, b.cap.T); if (k > 0) { ctx.save(); ctx.globalAlpha = k; const ls = wrap(b.cap.txt, F.b8(42), 820); const cy = b.cap.y || 690, cx = b.cap.x || 150; ctx.fillStyle = 'rgba(27,30,35,.95)'; ctx.fillRect(cx, cy - 60, 880, 30 + ls.length * 50); ctx.fillStyle = C.acc; ctx.fillRect(cx, cy - 60, 880, 5); ls.forEach((L, j) => text(L, cx + 30, cy + j * 50, F.b8(42), C.paper, 'left', 2)); ctx.restore(); } }
  },
};
function draw407(b, t) {
  ctx.fillStyle = '#14171B'; ctx.fillRect(-200, -200, W + 400, H + 400);
  ctx.strokeStyle = 'rgba(241,235,221,.04)'; ctx.lineWidth = 1; for (let x = 0; x < W; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } for (let y = 0; y < H; y += 80) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  // city fabric: faint street grid north of the lake
  ctx.strokeStyle = 'rgba(241,235,221,.07)'; ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) { const x = 380 + i * 50; ctx.beginPath(); ctx.moveTo(x, 200); ctx.lineTo(x - 30, 520); ctx.stroke(); }
  for (let j = 0; j < 7; j++) { const y = 220 + j * 44; ctx.beginPath(); ctx.moveTo(300, y + 20); ctx.lineTo(1800, y - 30); ctx.stroke(); }
  ctx.fillStyle = C.sea; ctx.fill(polyPath(LAKE)); ctx.strokeStyle = C.sea2; ctx.lineWidth = 4; ctx.stroke(polyPath(LAKE));
  text('LAKE ONTARIO', 1250, 640, F.b6i(40), 'rgba(201,204,210,.4)', 'center', 8);
  // public highways (grey)
  ctx.strokeStyle = '#4A505A'; ctx.lineWidth = 10; ctx.lineJoin = 'round'; ctx.beginPath(); [[330, 545], [600, 500], [880, 470], [1200, 440], [1500, 420], [1800, 400]].forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  ctx.beginPath(); [[880, 470], [860, 330], [840, 150]].forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
  // Highway 407
  const rk = b.road ? eio(seg(t, b.road.T, b.road.T + 1.4)) : 1;
  if (rk > 0) {
    const P = polyLen(HWY, rk);
    ctx.strokeStyle = 'rgba(216,67,42,.25)'; ctx.lineWidth = 34; ctx.beginPath(); P.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke();
    ctx.strokeStyle = C.acc; ctx.lineWidth = 14; ctx.stroke();
    if (rk >= 1 && b.gantries) { HWY.slice(1, -1).forEach(([x, y], i) => { const r0 = b.road ? b.road.T : b.t0 - 3; const gk = seg(t, r0 + 1.4 + i * .08, r0 + 1.6 + i * .08); if (gk <= 0) return; ctx.fillStyle = C.gold; ctx.fillRect(x - 3, y - 26 * gk, 6, 52 * gk); }); }
    if (rk >= 1) { ctx.save(); ctx.translate(1080, 205); ctx.scale(.42, .42); ICON.shield(C.paper, C.acc); ctx.restore(); }
  }
  if (b.car) { const k = ((t - b.car.T) * .07) % 1; if (t > b.car.T) { const P = polyLen(HWY, k); const p = P[P.length - 1], q = P[Math.max(0, P.length - 2)]; ctx.save(); ctx.translate(p[0], p[1] - 22); ctx.scale(.32, .32); ICON.car(C.grey, C.paper); ctx.restore(); } }
  (b.pins || []).forEach(p => { const q = PTS407[p[1]]; if (q) pin(q[0], q[1], p[0], seg(t, p.T, p.T + .4), !p[3], p[4] || 'r'); });
}

// ============ wrapper: strap, tag, source, bug ============
function strap(t, B) {
  if (!B || !B.strap) return;
  const S = B.strap, x0 = 96, ty = 856, by = 904, bh = 104, bw = 1250;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fillRect(x0 + 8, by + 8, bw, bh);
  ctx.fillStyle = C.paper; ctx.fillRect(x0, by, bw, bh);
  ctx.fillStyle = C.acc; ctx.fillRect(x0, by, 14, bh);
  ctx.fillStyle = C.ink; ctx.fillRect(x0 + bw, by, 120, bh); ctx.fillStyle = C.acc; ctx.fillRect(x0 + bw, by, 120, 6);
  const ah = 70, aw = ah * IM.ast.width / IM.ast.height; ctx.drawImage(IM.ast, x0 + bw + 60 - aw / 2, by + 56 - ah / 2, aw, ah);
  ctx.save(); ctx.beginPath(); ctx.rect(x0 + 14, by, bw - 14, bh); ctx.clip();
  const fs = Math.min(54, fitSize([S.h], F.b8, 54, bw - 80, 1)); text(S.h, x0 + 44, by + 60, F.b8(fs), C.ink, 'left', 1);
  text(S.s, x0 + 46, by + 92, F.b6(24), '#8A3A22', 'left', 2);
  ctx.restore();
  const tabW = 40 + tw(S.tab, F.b8(30), 3);
  ctx.fillStyle = C.acc; ctx.fillRect(x0, ty, tabW, by - ty);
  text(S.tab, x0 + 20, ty + 37, F.b8(30), C.white, 'left', 3);
  ctx.restore();
}
function cornerTag(B) {
  if (!B || !B.tag) return; const s = B.tag === 'S' ? 'SCHEMATIC' : B.tag === 'I' ? 'ILLUSTRATION' : B.tag;
  const x = 96, y = 56, h = 44, w = tw(s, F.mono(18), 2) + 50;
  ctx.fillStyle = 'rgba(18,20,23,.82)'; ctx.fillRect(x, y, w, h); ctx.fillStyle = C.gold; ctx.fillRect(x, y, 8, h);
  text(s, x + 26, y + 29, F.mono(18), C.gold, 'left', 2);
}
function credit(B) { if (!B || !B.src) return; ctx.save(); ctx.globalAlpha = .8; text('SOURCE', 1836, 948, F.mono(13), C.gold, 'right', 2); const ls = wrap(B.src, F.mono(15), 350); ls.forEach((L, i) => text(L, 1836, 974 + i * 22, F.mono(15), C.paper, 'right', .5)); ctx.restore(); }
function bug(t) {
  if (t < 1.45 || t > META.endT) return;
  ctx.save(); ctx.globalAlpha = .95; plate(1752, 86, .3, -1, 1);
  wordmark(1530, 88, 30, .95); ctx.restore();
}

// ============ timeline assembly ============
const BT = [];   // resolved beats with t0/t1
function prepBeats() {
  BEATS.forEach((b, i) => {
    const L = LINES[b.id]; if (!L) { console.warn('beat line missing', b.id); return; }
    b.t0 = b.on !== undefined ? anchor({ id: b.id, t0: L.t0 }, b.on) - .25 : L.t0 - .25;
    b.ch = L.ch; BT.push(b);
  });
  BT.sort((a, b) => a.t0 - b.t0);
  BT.forEach((b, i) => {
    const nx = BT[i + 1]; const chEnd = CHAPTERS.find(c => c.ch === b.ch).end;
    b.t1 = nx && nx.ch === b.ch ? nx.t0 : chEnd;
    b.first = i === 0 || BT[i - 1].ch !== b.ch;
    // strap: inherited
    const chap = CHAPTERS.find(c => c.ch === b.ch);
    if (b.str) b._sh = b.str; else b._sh = (b.first ? chap.strap : BT[i - 1]._sh);
    b.strap = { tab: chap.tab, h: b._sh, s: chap.sub };
    if (b.stamp) { b.stamp.T = anchor(b, b.stamp.at, 8); ev(b.stamp.T, 'stamp'); }
    K[b.k].prep(b);
    if (b.first) { ev(b.t0 - .3, 'whoosh'); ev(b.t0, 'hit'); } else ev(b.t0, 'cut');
  });
}
function drawBeat(b, t) {
  const bg = b.bg || ({ doc: 'desk', listing: 'desk', receipt: 'desk', search: 'grid', chart: 'grid', bars: 'grid', flap: 'grid', diverge: 'grid', stack: 'grid', grid: 'grid', timeline: 'grid', vs: 'grid' })[b.k] || 'studio';
  if (b.k !== 'map') { if (bg === 'desk') deskBg(t); else if (bg === 'grid') gridBg(t); else studioBg(t, b.ch % 2); }
  const z = b.k === 'map' ? 1 : lerp(1.0, 1.03, eio(seg(t, b.t0, b.t1)));
  ctx.save(); ctx.translate(960, 470); ctx.scale(z, z); ctx.translate(-960, -470);
  K[b.k].draw(b, t); stamp(b.stamp, t, b);
  ctx.restore();
  cornerTag(b); credit(b); strap(t, b);
}

// part rundown (open, bumpers, close)
function rundown(t, mode, lit, t0) {
  studioBg(t); const u = t - t0;
  ctx.save(); ctx.translate(0, 70);
  const zs = lerp(1.0, 1.03, seg(u, 0, 5)); ctx.translate(960, 420); ctx.scale(zs, zs); ctx.translate(-960, -420);
  const open = mode === 'open', m = (a, b) => open ? eo(seg(u, a, b)) : 1;
  const x = 120, ta = m(.1, .35);
  const tab = open ? 'SPECIAL REPORT' : mode === 'close' ? 'REPORT COMPLETE' : 'NEXT · PART ' + (lit + 1) + ' OF 4';
  const tabW = 40 + tw(tab, F.b8(30), 3);
  ctx.fillStyle = C.acc; ctx.fillRect(x, 150, tabW * ta, 50); if (ta > .9) text(tab, x + 20, 188, F.b8(30), C.white, 'left', 3);
  const r = (y, h, k, fn) => { if (k <= 0) return; ctx.save(); ctx.beginPath(); ctx.rect(0, y - h, 780, h + 24); ctx.clip(); ctx.translate(0, (1 - k) * (h + 24)); fn(); ctx.restore(); };
  r(380, 175, m(.5, .8), () => text('CANADA', x - 6, 380, F.b8(178), C.white, 'left', 2));
  r(472, 90, m(.7, 1.0), () => text('GOT BIGGER.', x, 472, F.b8(84), C.acc, 'left', 3));
  r(556, 76, m(.85, 1.15), () => text("YOU DIDN'T", x, 556, F.b8(72), C.white, 'left', 3));
  r(632, 76, m(.95, 1.25), () => text('GET RICHER.', x, 632, F.b8(72), C.white, 'left', 3));
  ctx.globalAlpha = m(1.1, 1.4); text('A SPECIAL REPORT IN FOUR PARTS', x, 690, F.mono(22), C.gold, 'left', 3); ctx.globalAlpha = 1;
  const X0 = 800, RW = 1024, RH = 120;
  PARTS.forEach((P, i) => {
    const a = open ? 1.4 + i * .4 : 0, y = 110 + i * 140;
    const k = open ? seg(u, a, a + .3) : 1; if (k <= 0) return;
    const sy = open ? back(k, 2.0) : 1, dim = (mode === 'bump' && i !== lit) ? .45 : 1;
    ctx.save(); ctx.translate(0, y); ctx.scale(1, Math.max(.02, sy)); ctx.translate(0, -y); ctx.globalAlpha = dim;
    ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(X0 + 10, y + 10, RW, RH);
    ctx.fillStyle = C.ink2; ctx.fillRect(X0, y, RW, RH);
    ctx.fillStyle = (mode === 'bump' && i === lit) || open || mode === 'close' ? C.acc : C.ink4; ctx.fillRect(X0, y, 140, RH);
    text(String(i + 1).padStart(2, '0'), X0 + 70, y + 90, F.b8(84), C.white, 'center', 0);
    text(P.title, X0 + 176, y + 62, F.b8(52), C.white, 'left', 2);
    text(P.hook, X0 + 178, y + 100, F.b6(26), C.gold, 'left', 2);
    const sw = open ? seg(u, a + .05, a + .45) : 0;
    if (sw > 0 && sw < 1) { const gx = X0 + 140 + (RW - 140) * eio(sw); const g = ctx.createLinearGradient(gx - 160, 0, gx, 0); g.addColorStop(0, 'rgba(216,67,42,0)'); g.addColorStop(1, 'rgba(216,67,42,.3)'); ctx.fillStyle = g; ctx.fillRect(Math.max(X0 + 140, gx - 160), y, Math.min(160, gx - X0 - 140), RH); }
    ctx.restore();
    const done = mode === 'close' || (mode === 'bump' && i < lit);
    if (done) { const ck = mode === 'close' ? seg(u, .3 + i * .4, .52 + i * .4) : seg(u, .1, .3); markBox('tick', X0 + RW - 64, y + 60, ck); }
    if (mode === 'bump' && i === lit) { const hl = seg(u, .2, .45); ctx.strokeStyle = C.acc; ctx.lineWidth = 5; ctx.globalAlpha = .6 + .4 * Math.cos((u - .2) * Math.PI * 4); ctx.strokeRect(X0 - 4, y - 4, (RW + 8) * eo(hl), RH + 8); ctx.globalAlpha = 1; }
  });
  if (open) { const hl = seg(u, 3.4, 3.65); if (hl > 0) { ctx.strokeStyle = C.acc; ctx.lineWidth = 5; ctx.globalAlpha = .6 + .4 * Math.cos((u - 3.4) * Math.PI * 4); ctx.strokeRect(X0 - 4, 106, (RW + 8) * eo(hl), RH + 8); ctx.globalAlpha = 1; } }
  ctx.restore();
}
function shotSting(t) {
  studioBg(t);
  [[.04, .3, 22, -60], [.1, .36, 8, 40]].forEach(([a, b, h, dy]) => { const k = seg(t, a, b); if (k <= 0 || k >= 1) return; ctx.save(); ctx.translate(960, 470 + dy); ctx.rotate(-.14); const x = lerp(-1900, 1900, eio(k)); ctx.fillStyle = C.acc; ctx.fillRect(x - 700, -h / 2, 1400, h); ctx.restore(); });
}
function stingLogo(t) {
  if (t > 1.5) return;
  const k = seg(t, .16, .42), fly = eio(seg(t, 1.12, 1.45));
  const shake = t > .42 && t < .7 ? Math.sin(t * 90) * 14 * (1 - seg(t, .42, .7)) : 0;
  const cx = lerp(960, 1752, fly) + shake, cy = lerp(450, 86, fly), s = lerp(back(k, 2.2), .3, fly);
  if (k > 0) { ctx.save(); ctx.translate(cx, cy); ctx.rotate((1 - eo(k)) * -.12 * (1 - fly)); ctx.translate(-cx, -cy); plate(cx, cy, s, seg(t, .85, 1.12) || -1, seg(t, .3, .7)); ctx.restore(); }
  const r = seg(t, .42, .8); if (r > 0 && r < 1) { ctx.strokeStyle = `rgba(216,67,42,${1 - r})`; ctx.lineWidth = 6 * (1 - r) + 1; ctx.beginPath(); ctx.ellipse(960, 450, 300 + r * 700, 120 + r * 300, 0, 0, Math.PI * 2); ctx.stroke(); }
  const wa = seg(t, .5, .8), wo = 1 - seg(t, 1.05, 1.18);
  if (wa > 0 && wo > 0) { ctx.save(); ctx.globalAlpha = wo; ctx.beginPath(); ctx.rect(960 - 560 * eo(wa), 580, 1120 * eo(wa), 160); ctx.clip(); wordmark(960, 640, 70); text('SPECIAL REPORT · CANADA', 960, 720, F.mono(22), C.gold, 'center', 3); ctx.restore(); }
}
function shotEnd(t, t0) {
  const u = t - t0;
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1A1D22'); g.addColorStop(1, '#0E1013'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); dots(t, .04);
  ctx.fillStyle = C.acc; ctx.beginPath(); ctx.moveTo(1260, 0); ctx.lineTo(1290, 0); ctx.lineTo(1150, 790); ctx.lineTo(1120, 790); ctx.fill();
  ctx.fillStyle = C.gold; ctx.beginPath(); ctx.moveTo(1300, 0); ctx.lineTo(1306, 0); ctx.lineTo(1166, 790); ctx.lineTo(1160, 790); ctx.fill();
  const m = (a, b) => eo(seg(u, a, b)), x = 150;
  const r = (y, h, k, fn) => { if (k <= 0) return; ctx.save(); ctx.beginPath(); ctx.rect(0, y - h, 1120, h + 30); ctx.clip(); ctx.translate(0, (1 - k) * (h + 30)); fn(); ctx.restore(); };
  ctx.globalAlpha = m(.1, .3); text('A SPECIAL REPORT IN FOUR PARTS', x, 200, F.mono(24), C.gold, 'left', 3); ctx.globalAlpha = 1;
  r(330, 120, m(.12, .42), () => text('CANADA GOT BIGGER.', x - 4, 330, F.b8(116), C.white, 'left', 2));
  r(440, 110, m(.25, .55), () => text("YOU DIDN'T GET RICHER.", x, 440, F.b8(104), C.acc, 'left', 2));
  const lk = eio(seg(u, .4, .7)); ctx.fillStyle = C.acc; ctx.fillRect(x, 486, 900 * lk, 3);
  ctx.globalAlpha = m(.55, .8); text('THE HIGHWAY · THE MISSING GROWTH · THE SURGE · THE BILL', x, 548, F.b6(32), C.paper, 'left', 2); ctx.globalAlpha = 1;
  const sm = m(.8, 1.1); ctx.globalAlpha = sm; ctx.fillStyle = C.line; ctx.fillRect(x, 816, 1620, 1);
  ['DATA: STATISTICS CANADA · CMHC · CIHI · BANK OF CANADA · WORLD BANK · RESERVE BANK OF INDIA · NBIM · GOVERNMENT OF ALBERTA · ONTARIO',
   'BOOK: LINDA McQUAIG, THE SPORT AND PREY OF CAPITALISTS (2019) · MAP DATA: NATURAL EARTH (PUBLIC DOMAIN)',
   'FONTS: BARLOW CONDENSED, IBM PLEX MONO, IM FELL (OFL) · MUSIC SAMPLES: VSCO 2 CE, VCSL (CC0)',
   'ILLUSTRATIONS AND SCHEMATICS ARE LABELLED ON SCREEN. ALL GRAPHICS DRAWN IN CODE.'].forEach((s, i) => text(s, x, 860 + i * 34, F.mono(18), C.grey, 'left', 1));
  ctx.globalAlpha = 1;
  const la = m(.3, .6); ctx.globalAlpha = la; plate(1590, 330, .72, seg(u, 1.0, 1.45) || -1, seg(u, .3, .9)); ctx.globalAlpha = 1;
  wordmark(1590, 520, 64, m(.6, .9));
}

function wipeBand(bx) { ctx.fillStyle = C.acc; ctx.fillRect(bx - 84, 0, 84, H); ctx.fillStyle = C.ink; ctx.fillRect(bx, 0, 5, H); ctx.fillStyle = C.gold; ctx.fillRect(bx + 5, 0, 14, H); }
function wipe(t, a, b, oldFn, newFn) {
  const bx = lerp(-140, W + 140, eio(seg(t, a, b)));
  newFn(t);
  ctx.save(); ctx.beginPath(); ctx.rect(bx, 0, W, H); ctx.clip(); oldFn(t); ctx.restore();
  wipeBand(bx);
}
// scene list: [start, end, fn] built after prep
const SC = [];
function buildScenes() {
  SC.push([0, 1.5, t => shotSting(t)]);
  SC.push([1.5, META.openEnd, t => rundown(t, 'open', 0, 1.2)]);
  PARTS.forEach((P, i) => { if (i) SC.push([P.bumpT, P.bumpT + META.bump, t => rundown(t, 'bump', i, P.bumpT)]); });
  BT.forEach(b => SC.push([b.t0, b.t1, t => drawBeat(b, t)]));
  SC.push([META.closeT, META.endT, t => rundown(t, 'close', 0, META.closeT)]);
  SC.push([META.endT, META.dur + 1, t => shotEnd(t, META.endT)]);
  SC.sort((a, b) => a[0] - b[0]);
  // fill any gap (chapter tails) by stretching the previous scene
  for (let i = 0; i < SC.length - 1; i++) if (SC[i][1] < SC[i + 1][0]) SC[i][1] = SC[i + 1][0];
  // events for wrappers
  [.04].forEach(t => ev(t, 'swish')); ev(.4, 'sting'); ev(.9, 'glint'); ev(1.2, 'whoosh');
  PARTS.forEach((P, i) => ev(1.2 + 1.4 + i * .4, 'rowg', { i }));
  PARTS.forEach((P, i) => { if (i) { ev(P.bumpT - .3, 'whoosh'); ev(P.bumpT, 'hit'); ev(P.bumpT + .1, 'tick_ok'); ev(P.bumpT + .25, 'rowg', { i }); } });
  ev(META.closeT - .3, 'whoosh'); PARTS.forEach((P, i) => ev(META.closeT + .3 + i * .4, 'tick_ok'));
  ev(META.endT - .25, 'whoosh'); ev(META.endT, 'end');
}
function sceneAt(t) { let lo = 0, hi = SC.length - 1, ix = 0; while (lo <= hi) { const m = (lo + hi) >> 1; if (SC[m][0] <= t) { ix = m; lo = m + 1; } else hi = m - 1; } return ix; }
function render(t) {
  TX = []; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.filter = 'none'; ctx.lineDashOffset = 0;
  const i = sceneAt(t), S = SC[i];
  // band wipe into chapter openers, bumpers, close; slanted wipe to end card
  const nxt = SC[i + 1];
  if (nxt && t >= nxt[0] - .3 && nxt.major) wipe(t, nxt[0] - .3, nxt[0], S[2], nxt[2]);
  else if (t < 1.5) { if (t >= 1.2) wipe(t, 1.2, 1.5, shotSting, SC[1][2]); else shotSting(t); stingLogo(t); }
  else if (t >= META.endT - .25 && t < META.endT + .25) {
    const E = SC[SC.length - 1], prev = SC[SC.length - 2]; prev[2](t); const k = eio(seg(t, META.endT - .25, META.endT + .25)); const x = W - k * (W + 340);
    ctx.save(); ctx.beginPath(); ctx.moveTo(x + 340, 0); ctx.lineTo(W + 340, 0); ctx.lineTo(W + 340, H); ctx.lineTo(x, H); ctx.closePath(); ctx.clip(); E[2](t); ctx.restore();
    ctx.fillStyle = C.acc; ctx.beginPath(); ctx.moveTo(x + 340, 0); ctx.lineTo(x + 380, 0); ctx.lineTo(x + 40, H); ctx.lineTo(x, H); ctx.fill();
  }
  else S[2](t);
  if (t > 1.5) bug(t);
  if (t > META.dur - .8) { ctx.fillStyle = `rgba(0,0,0,${seg(t, META.dur - .8, META.dur)})`; ctx.fillRect(0, 0, W, H); }
}


// —— thumbnail (?thumb=1) ——
function drawThumb() {
  ctx.fillStyle = C.ink; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,.045)'; ctx.lineWidth = 2;
  for (let x = 0; x <= W; x += 80) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += 80) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  // red slab on the right, slanted
  ctx.fillStyle = C.acc; ctx.beginPath(); ctx.moveTo(1180, 0); ctx.lineTo(W, 0); ctx.lineTo(W, H); ctx.lineTo(1000, H); ctx.fill();
  ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(1150, 0); ctx.lineTo(1180, 0); ctx.lineTo(1000, H); ctx.lineTo(970, H); ctx.fill();
  ctx.fillStyle = C.gold; ctx.beginPath(); ctx.moveTo(1128, 0); ctx.lineTo(1150, 0); ctx.lineTo(970, H); ctx.lineTo(948, H); ctx.fill();
  // kicker
  ctx.fillStyle = C.acc; ctx.fillRect(70, 70, 420, 76);
  text('SPECIAL REPORT', 92, 130, F.b8(58), C.white, 'left', 3);
  // the number
  text('+$400', 50, 560, F.b8(400), C.paper, 'left', -6);
  ctx.fillStyle = C.gold; ctx.fillRect(70, 610, 820, 8);
  text('6 YEARS OF "GROWTH"', 70, 720, F.b8(104), C.gold, 'left', 1);
  text('PER CANADIAN, AFTER INFLATION', 74, 790, F.mono(42), C.grey, 'left', 0);
  // headline on the slab
  const L = ['CANADA', 'GOT', 'BIGGER.'];
  L.forEach((l, i) => text(l, 1820, 220 + i * 150, F.b8(170), C.white, 'right', 2));
  ctx.fillStyle = C.ink; ctx.fillRect(1120, 690, 760, 220);
  text("YOU DIDN'T", 1840, 790, F.b8(110), C.paper, 'right', 1);
  text('GET RICHER.', 1840, 890, F.b8(110), C.gold, 'right', 1);
  // brand
  plate(330, 950, .62, -1, 1);
}

const THUMB = new URLSearchParams(location.search).get('thumb');
window.EV = EV; window.render = THUMB ? (() => drawThumb()) : render; window.TEXTS = t => { render(t); return TX; };
(async () => {
  const [e, ast, brand, geo] = await Promise.all([loadImg('img/logo_e.png'), loadImg('img/logo_ast.png'), loadImg('img/t_brand.png'), fetch('geo.json').then(r => r.json())]);
  IM.e = e; IM.ast = ast; IM.brand = brand; GEO = geo; buildMaps();
  await Promise.all([F.b8(40), F.b6(40), F.b6i(40), F.mono(40), F.fell(40)].map(f => document.fonts.load(f, 'Aa0')));
  prepBeats(); buildScenes();
  // mark major transitions (first beat of a chapter, bumpers, close)
  for (const s of SC) { const b = BT.find(x => x.t0 === s[0]); if ((b && b.first) || PARTS.some(P => P.bumpT === s[0]) || s[0] === META.closeT) s.major = true; }
  EV.sort((a, b) => a.t - b.t);
  window.DUR = META.dur; render(0); window.READY = true;
})();
