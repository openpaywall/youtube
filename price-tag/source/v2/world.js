// v2 story world: a code-drawn supermarket the camera keeps moving through, and the story's recurring objects acting in it.
// Scene signature as in scenes.js: (u, P, S) — u seconds into the shot, P params, S = {dur, wt(i)}.
import { W, H, C, F, ctx, setCtx, clamp, seg, lerp, eo, eio, back, hash, text, tw, fit, wrap, rect, rrect, line, illTag, stamp, eyebrow,
  capLine, cerealBox, priceTag, esl, phone, receipt, counter } from './engine.js';

// times: seconds, 'wN' (word N of the shot's line) or '@lineId' / '@lineId+0.4' (start of another line), all relative to the shot start
export const T = (S, v) => { if (typeof v !== 'string') return v || 0; if (v[0] === 'w') return S.wt(+v.slice(1)); if (v[0] === '@') { const [id, off] = v.slice(1).split('+'); return S.lt(id) + (+off || 0); } return 0; };
export const at = (P, S, k, def = 0) => { const v = P[k]; return v == null ? def : T(S, v); };
const mix = (a, b, k) => { const pa = [1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.slice(i, i + 2), 16)); return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], k))).join(',')})`; };

// ———————————————— THE AISLE (one-point perspective, camera moves along z) ————————————————
// world units: aisle half-width 640, floor y=+520, top of shelving y=-560; shelf levels below
const LEV = [470, 250, 30, -190, -410];   // shelf edge heights (bottom of each product row)
const ROWH = [200, 200, 200, 200, 150];
const AX = 640, FOC = 820;
const PAL = ['#2b2b2b', '#333333', '#262626', '#3a3a38', '#2f2f2e', '#E6E3DA', '#d0cdc4', '#444444'];
let AC = null, ACX = null;   // low-res offscreen canvas for background aisles
function proj(X, Y, z, cam) { const s = FOC / Math.max(1, z - cam.z); return [cam.cx + (X - cam.x) * s, cam.cy + (Y - cam.y) * s, s]; }
function quad(a, b, c, d, fill) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
// o: {z: camera z, x: camera x offset, y, cx, cy (vanishing point), labels: fn(side, lev, i) → {txt, red, flip}, paper: true = paper tags, fog}
export function aisle(o = {}) {
  const cam = { z: o.z || 0, x: o.x || 0, y: o.y || 0, cx: o.cx ?? W / 2, cy: o.cy ?? H * .46 };
  const fog = o.fog ?? 5200;
  // ceiling + floor
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b0b0b'); g.addColorStop(.46, '#050505'); g.addColorStop(1, '#141414'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const step = 140, z0 = Math.floor(cam.z / step) * step + step, zN = cam.z + fog;
  const dk = z => clamp((z - cam.z) / fog);
  // ceiling light strips + floor reflections (far to near)
  for (let z = Math.floor(zN / 520) * 520; z > cam.z + 60; z -= 520) {
    const a = proj(-120, -760, z, cam), b = proj(120, -760, z, cam), c = proj(120, -760, z + 220, cam), d = proj(-120, -760, z + 220, cam);
    quad(a, b, c, d, mix('#e8e6df', '#0b0b0b', Math.pow(dk(z), .6)));
    const fa = proj(-160, 520, z, cam), fb = proj(160, 520, z, cam), fc = proj(160, 520, z + 260, cam), fd = proj(-160, 520, z + 260, cam);
    ctx.globalAlpha = .12 * (1 - dk(z)); quad(fa, fb, fc, fd, '#f1efe8'); ctx.globalAlpha = 1;
  }
  // shelving, both sides, far to near
  for (let z = Math.floor(zN / step) * step; z >= z0 - step; z -= step) {
    const d = dk(z); if (d >= 1) continue;
    for (const side of [-1, 1]) {
      const X = side * AX, ib = Math.floor(z / step);
      // back panel strip
      const p0 = proj(X * 1.18, -560, z, cam), p1 = proj(X * 1.18, -560, z + step, cam), p2 = proj(X * 1.18, 520, z + step, cam), p3 = proj(X * 1.18, 520, z, cam);
      quad(p0, p1, p2, p3, mix('#121212', '#050505', d));
      LEV.forEach((ly, li) => {
        // products: 2 per slot, facing the aisle
        for (let k = 0; k < 2; k++) {
          const h = hash(ib * 7.3 + li * 3.1 + k * 1.7 + side * 11), za = z + k * step / 2 + 4, zb = za + step / 2 - 8;
          const ph = ROWH[li] * (.55 + h * .4), col = PAL[Math.floor(hash(ib * 1.3 + li * 5.7 + k + side * 3) * PAL.length)];
          const a = proj(X * (1.02 + .06 * h), ly - ph, za, cam), b = proj(X * (1.02 + .06 * h), ly - ph, zb, cam), c = proj(X * (1.02 + .06 * h), ly, zb, cam), e = proj(X * (1.02 + .06 * h), ly, za, cam);
          quad(a, b, c, e, mix(col, '#050505', Math.pow(d, .8)));
          if (hash(ib * 2.9 + li * 1.1 + k + side) < .12) { const r = proj(X * (1.02 + .06 * h), ly - ph + 18, zb, cam); quad(a, b, [b[0], r[1]], [a[0], r[1] + (a[1] - b[1])], mix('#FF0808', '#050505', Math.pow(d, .7))); }
        }
        // shelf edge rail
        const r0 = proj(X * .98, ly, z, cam), r1 = proj(X * .98, ly, z + step, cam), r2 = proj(X * .98, ly + 26, z + step, cam), r3 = proj(X * .98, ly + 26, z, cam);
        quad(r0, r1, r2, r3, mix('#262626', '#050505', d));
        // label on the rail
        const lab = o.labels ? o.labels(side, li, ib) : null;
        const t0 = proj(X * .975, ly + 2, z + 30, cam), t1 = proj(X * .975, ly + 2, z + 110, cam), t2 = proj(X * .975, ly + 24, z + 110, cam), t3 = proj(X * .975, ly + 24, z + 30, cam);
        const base = o.paper ? '#e9e4d6' : '#d6d4cc';
        let lc = lab && lab.red ? '#FF0808' : (lab && lab.flip ? '#111111' : base);
        quad(t0, t1, t2, t3, mix(lc, '#050505', Math.pow(d, .7)));
        if (lab && lab.txt && d < .25) { const s = proj(X * .975, ly + 20, z + 70, cam); const fs = Math.max(6, Math.abs(t1[0] - t0[0]) * .32);
          if (fs > 9) { ctx.save(); ctx.translate(s[0], s[1]); text(lab.txt, 0, 0, F.h(fs), lab.red ? C.ow : '#111', 'center'); ctx.restore(); } }
      });
    }
  }
  // depth haze
  const hz = ctx.createRadialGradient(cam.cx, cam.cy, 10, cam.cx, cam.cy, 520); hz.addColorStop(0, 'rgba(5,5,5,.9)'); hz.addColorStop(1, 'rgba(5,5,5,0)'); ctx.fillStyle = hz; ctx.fillRect(0, 0, W, H);
}
// aisle as a soft, dim backdrop (rendered at quarter area, scaled up)
export function aisleBg(u, o = {}) {
  if (!AC) { AC = document.createElement('canvas'); AC.width = 960; AC.height = 540; ACX = AC.getContext('2d'); }
  const main = ctx; setCtx(ACX); ACX.setTransform(.5, 0, 0, .5, 0, 0);
  aisle({ z: (o.z0 || 0) + u * (o.speed ?? 120), x: o.x || 0, cx: o.cx, cy: o.cy, labels: o.labels });
  setCtx(main); ctx.drawImage(AC, 0, 0, W, H); rect(0, 0, W, H, `rgba(9,9,9,${o.dim ?? .55})`);
}

// ———————————————— PHONES ————————————————
// a generic grocery-app product page on a phone screen
export function appPage(w, h, o = {}) {
  rect(0, 0, w, h, '#f1efe8');
  rect(0, 0, w, h * .09, '#222'); text(o.store || 'GROCERY APP', w * .08, h * .06, F.m6(w * .055), C.ow, 'left', 1);
  ctx.save(); ctx.translate(w * .27, h * .14); cerealBox(0, 0, w * .46, h * .38); ctx.restore();
  text('Corn Flakes · 18 oz', w * .08, h * .62, F.b6(w * .07), C.bk);
  const pr = o.price || '$—.——'; text(pr, w * .08, h * .74, F.h(w * .17), o.red ? C.rd : C.bk);
  rrect(w * .08, h * .8, w * .84, h * .09, h * .02); ctx.fillStyle = o.btn ? C.rd : '#222'; ctx.fill(); text(o.btnT || 'ADD TO CART', w / 2, h * .86, F.h(w * .07), C.ow, 'center', 1);
  if (o.badge) { rect(0, h * .92, w, h * .08, '#ddd'); text(o.badge, w / 2, h * .975, F.m6(w * .05), C.bk, 'center', 1); }
}
// slot-machine price roll that lands on `final` at time `land`
export function rollPrice(u, land, final) {
  if (u >= land) return final; const d = '0123456789';
  return '$' + d[Math.floor(hash(Math.floor(u * 24) + 1) * 10)] + '.' + d[Math.floor(hash(Math.floor(u * 24) + 5) * 10)] + d[Math.floor(hash(Math.floor(u * 24) + 9) * 10)];
}
// HOOK: three phones, same page, prices land one after another
export function phones3(u, P, S) {
  aisleBg(u, { speed: 60, dim: .62 });
  const lands = (P.lands || [0, 0, 0]).map(v => T(S, v)), pr = ['$2.99', '$3.49', '$3.69'];
  const zoom = lerp(P.z?.[0] ?? 1, P.z?.[1] ?? 1.05, eio(clamp(u / Math.max(1, S.dur))));
  ctx.save(); ctx.translate(W / 2, H / 2 + 40); ctx.scale(zoom, zoom); ctx.translate(-W / 2, -H / 2 - 40);
  const pw = 380, ph = 760, xs = [W / 2 - 560, W / 2, W / 2 + 560];
  xs.forEach((cx, i) => {
    const enter = eo(clamp((u - (P.enter ? i * .12 : -1)) / .35)); const y = 170 + (1 - enter) * 700; const lit = P.hl === i || (P.allRed && u >= lands[i]);
    const dim = P.hl != null && P.hl !== i;
    ctx.save(); ctx.translate(0, Math.sin(u * 1.3 + i) * 6);
    phone(cx - pw / 2, y, pw, ph, (w, h) => { appPage(w, h, { price: P.show === false ? '$—.——' : rollPrice(u, lands[i], pr[i]), red: lit, badge: P.badges ? P.badges[i] : null }); if (dim) rect(0, 0, w, h, 'rgba(9,9,9,.6)'); });
    ctx.restore();
    const ca = P.cap ? T(S, P.capA) : 1e9; if (P.who && u < ca + .1) { ctx.save(); ctx.globalAlpha = 1 - clamp((u - ca) / .1); text(P.who[i], cx, y + ph + 60, F.m6(26), dim ? C.gy : C.ow, 'center', 3); ctx.restore(); }
    // land flash
    const lf = u - lands[i]; if (lf > 0 && lf < .3 && P.show !== false) { ctx.save(); ctx.globalAlpha = 1 - lf / .3; rect(cx - pw / 2 - 20, y - 20, pw + 40, ph + 40, 'rgba(255,8,8,.35)'); ctx.restore(); }
  });
  ctx.restore();
  if (P.cap) { const a = T(S, P.capA); if (u >= a) { const k = eo((u - a) / .2); ctx.save(); ctx.globalAlpha = k; capLine(P.cap, W / 2, 1010, 70, 'center'); ctx.restore(); } }
}

// ———————————————— THE AISLE AS A SHOT ————————————————
// P.mode: 'push' (dolly), 'paper' (paper tags), 'swap' (paper→electronic wave at P.sa), 'wave' (prices ripple), 'diff' (neighbouring labels differ), 'q' (one label '?')
export function walk(u, P, S) {
  const z = (P.z0 || 0) + u * (P.speed ?? 260);
  const sa = T(S, P.sa ?? 0), wave = P.mode === 'wave' || P.mode === 'swap';
  const labels = (side, li, ib) => {
    const zz = ib * 140, dist = zz - z;
    if (P.mode === 'paper') return { txt: '$' + (2 + Math.floor(hash(ib + li * 9 + side) * 7)) + '.99' };
    let red = false, flip = false;
    if (wave) { const front = (u - sa) * 2200; if (P.mode === 'swap' && dist > front) return { txt: '$' + (2 + Math.floor(hash(ib + li * 9 + side) * 7)) + '.99', paper: true }; const ph = (u - sa) * 2200 - dist; flip = ph > 0 && ph < 260; red = P.mode === 'wave' && ph > 0 && ph < 520 && hash(ib + li + side * 3) < .3; }
    const base = 2 + Math.floor(hash(ib + li * 9 + side) * 7) + (wave && (u - sa) * 2200 - dist > 260 && P.mode === 'wave' ? 1 : 0);
    return { txt: '$' + base + '.' + (P.mode === 'wave' && (u - sa) * 2200 - dist > 260 ? '49' : '99'), red, flip };
  };
  aisle({ z, x: Math.sin(u * .4) * 30 + (P.x || 0), cy: H * .46 + Math.sin(u * .7) * 6, labels, paper: P.mode === 'paper' });
  if (P.cap) { const a = T(S, P.capA); if (u >= a) { const k = eo((u - a) / .2); ctx.save(); ctx.globalAlpha = k; P.cap.forEach((s, i) => capLine(s, W / 2, (P.capY ?? 880) + i * 112, P.capS || 100, 'center')); ctx.restore(); } }
}

// close-up of a shelf edge: paper tags fall away, electronic labels slide in, then prices update in sync
export function tagSwap(u, P, S) {
  aisleBg(u, { speed: 40, dim: .75 });
  const sw = T(S, P.sw ?? 1), up = T(S, P.up ?? 99), n = 4, pw = 360, gap = 70, x0 = (W - (n * pw + (n - 1) * gap)) / 2;
  const camx = Math.sin(u * .5) * 20;
  ctx.save(); ctx.translate(camx, 0);
  rect(-100, 640, W + 200, 60, '#1d1d1d'); rect(-100, 700, W + 200, 400, '#0a0a0a'); rect(-100, 636, W + 200, 4, '#2c2c2c');
  for (let i = 0; i < n; i++) { const x = x0 + i * (pw + gap); ctx.save(); ctx.translate(x + 40, 240); cerealBox(0, 0, pw - 80, 390, 0); ctx.restore(); }
  for (let i = 0; i < n; i++) {
    const x = x0 + i * (pw + gap), d = u - sw - i * .12;
    // paper tag falls
    if (d < .6) { const k = clamp(d / .6); ctx.save(); ctx.translate(x + pw / 2, 660 + k * k * 500); ctx.rotate(k * (i % 2 ? .6 : -.5)); ctx.globalAlpha = 1 - k * .6;
      rect(-130, 0, 260, 120, '#ece6d4'); text('$' + [2, 3, 3, 4][i] + '.' + ['99', '49', '69', '29'][i], 0, 82, F.h(76), C.bk, 'center'); text('REG. PRICE', 0, 110, F.m(15), '#555', 'center', 2); ctx.restore(); }
    // ESL slides in
    if (d > .35) { const k = eo(clamp((d - .35) / .35)); const flash = u > up && u - up - i * .05 < .25 && u - up - i * .05 > 0;
      const pr = u > up + i * .05 + .25 ? P.after[i] : ['$2.99', '$3.49', '$3.69', '$4.29'][i];
      ctx.save(); ctx.translate(0, (1 - k) * 120); ctx.globalAlpha = k; esl(x + pw / 2 - 150, 652, 300, pr, { flash, name: 'CORN FLAKES · 18 OZ' }); ctx.restore(); }
  }
  ctx.restore();
  if (u > up && u < up + 1.2) { ctx.save(); ctx.globalAlpha = 1 - clamp((u - up - .8) / .4); text('UPDATED · ' + P.clock, W / 2, 1000, F.m6(30), C.rd, 'center', 4); ctx.restore(); }
  if (P.ill) illTag('ILLUSTRATIVE', 72, 1010);
}

// ———————————————— LOYALTY CARD → PROFILE ————————————————
function card(x, y, w, rot = 0) {
  const h = w * .63; ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  rect(-w / 2 + 10, -h / 2 + 12, w, h, 'rgba(0,0,0,.5)'); rrect(-w / 2, -h / 2, w, h, w * .05); ctx.fillStyle = '#1b1b1b'; ctx.fill();
  ctx.save(); ctx.clip(); rect(-w / 2, -h / 2, w * .34, h, C.rd); ctx.restore();
  text('POINTS', -w / 2 + w * .4, -h / 2 + h * .3, F.h(w * .1), C.ow, 'left', 3); text('MEMBER CARD', -w / 2 + w * .4, -h / 2 + h * .44, F.m6(w * .04), C.gy, 'left', 2);
  for (let i = 0; i < 26; i++) rect(-w / 2 + w * .4 + i * w * .018, h * .12, (i % 3 ? 2 : 4) * w / 600, h * .22, C.ow);
  text('•••• •••• 4417', -w / 2 + w * .4, h / 2 - h * .1, F.m6(w * .045), C.ow, 'left', 2);
  ctx.restore();
}
const ITEMS = ['PREMIUM COFFEE', 'STORE-BRAND RICE', 'DIAPERS', 'ORGANIC MILK', 'CAT FOOD', 'WINE', 'BABY FORMULA', 'PROTEIN BARS', 'CEREAL ×2', 'ALLERGY PILLS', 'FROZEN PIZZA', 'NAME-BRAND COLA'];
const TRAITS = [['BUYS PREMIUM BRANDS', .72], ['SHOPS', 'WEEKLY'], ['RESPONDS TO DISCOUNTS', .28], ['KEEPS BUYING AFTER PRICE RISE', .81]];
// P.mode: 'swipe' (card + receipts → dots → file), 'file' (file fills), 'delete' (identity redacted, purchases stay)
export function profile(u, P, S) {
  aisleBg(u, { speed: 30, dim: .82 });
  const fa = T(S, P.fa ?? 0), da = T(S, P.da ?? 999);
  // left: card + purchase stream
  const cx = 470;
  if (P.mode !== 'delete') {
    const sw = clamp(u / .8); card(lerp(-300, cx, eo(sw)), 360 + Math.sin(u * 1.1) * 8, 460, lerp(-.3, -.06, eo(sw)));
    // purchases flying from card to file
    for (let i = 0; i < 40; i++) { const t0 = .9 + i * .22; const k = clamp((u - t0) / 1.1); if (k <= 0 || k >= 1) continue;
      const it = ITEMS[i % ITEMS.length], x = lerp(cx + 120, 1180, eio(k)), y = lerp(430, 300 + (i % 6) * 70, eio(k)) - Math.sin(k * Math.PI) * 120;
      ctx.save(); ctx.globalAlpha = Math.sin(k * Math.PI); rect(x - 4, y - 24, tw(it, F.m6(20), 1) + 22, 34, i % 5 === 2 ? C.rd : '#2a2a2a'); text(it, x + 7, y, F.m6(20), C.ow, 'left', 1); ctx.restore(); }
    text('EVERY SCAN', cx, 700, F.m6(26), C.gy, 'center', 4); counter(Math.min(40, Math.max(0, (u - .9) / .22)) * 37, cx, 790, 80, C.ow, 'center', '', ' ITEMS');
  }
  // right: the file
  const fx = P.mode === 'delete' ? 560 : 1040, fy = 170, fw = P.mode === 'delete' ? 800 : 740, fh = 720;
  rect(fx + 12, fy + 14, fw, fh, 'rgba(0,0,0,.5)'); rect(fx, fy, fw, fh, '#e9e5da'); rect(fx, fy, fw, 64, '#111');
  text('CUSTOMER RECORD', fx + 28, fy + 43, F.m6(26), C.ow, 'left', 4); text('ILLUSTRATIVE', fx + fw - 28, fy + 43, F.m6(18), C.rd, 'right', 3);
  const idRows = [['NAME', 'J. ——————'], ['EMAIL', '———@———.ca'], ['POSTAL CODE', 'M—— ———']];
  idRows.forEach(([k, v], i) => { const y = fy + 120 + i * 52; text(k, fx + 28, y, F.m6(20), '#666', 'left', 2); text(v, fx + 260, y, F.b6(28), C.bk);
    if (P.mode === 'delete') { const r = eo(clamp((u - da - i * .25) / .4)); if (r > 0) { rect(fx + 250, y - 30, (fw - 290) * r, 40, '#111'); if (r >= 1) text('REMOVED', fx + fw - 40, y - 2, F.m6(18), C.ow, 'right', 3); } } });
  rect(fx + 28, fy + 260, fw - 56, 2, '#bbb');
  if (P.mode === 'delete') {
    text('PURCHASE TRANSACTIONS', fx + 28, fy + 310, F.m6(22), '#666', 'left', 3);
    for (let i = 0; i < 8; i++) { const y = fy + 360 + i * 44 - ((u * 30) % 44); if (y < fy + 330 || y > fy + fh - 40) continue; const it = ITEMS[(i + Math.floor(u * 30 / 44)) % ITEMS.length];
      text('2024-0' + (1 + (i + Math.floor(u * .7)) % 9) + '-1' + i, fx + 28, y, F.m(20), '#444'); text(it, fx + 230, y, F.b6(24), C.bk); text('$' + (3 + hash(i) * 20).toFixed(2), fx + fw - 28, y, F.m6(22), C.bk, 'right'); }
    if (u > da + 1.2) stamp(u - da - 1.2, 'KEPT', fx + fw / 2, fy + fh + 70, 80, -.05);
  } else {
    TRAITS.forEach(([k, v], i) => { const a = fa + i * .45; const y = fy + 310 + i * 80; if (u < a) return; const kk = eo(clamp((u - a) / .5));
      text(k, fx + 28, y, F.m6(22), C.bk, 'left', 2);
      if (typeof v === 'number') { rect(fx + 28, y + 16, fw - 56, 18, '#cfcabd'); rect(fx + 28, y + 16, (fw - 56) * v * kk, 18, i === 3 ? C.rd : '#222'); }
      else text(v, fx + 28, y + 44, F.h(34), C.bk); });
    if (P.q && u > fa + 2.2) { const k = eo(clamp((u - fa - 2.2) / .4)); ctx.save(); ctx.globalAlpha = k; rect(fx + 28, fy + fh - 100, fw - 56, 76, C.rd); text('PRICE SENSITIVITY: LOW?', fx + fw / 2, fy + fh - 46, F.h(46), C.ow, 'center', 2); ctx.restore(); }
  }
}

// ———————————————— RECEIPTS PRINTING ————————————————
export function receipts3(u, P, S) {
  aisleBg(u, { speed: 50, dim: .8 });
  const tots = [114.34, 119.85, 123.93], xs = [W / 2 - 520, W / 2, W / 2 + 520], rw = 400;
  const da = T(S, P.da ?? 999); const z = P.z || 1, fx = P.fx ?? W / 2, fy = P.fy ?? 500;
  ctx.save(); ctx.translate(fx, fy); ctx.scale(z + u * .01, z + u * .01); ctx.translate(-fx, -fy); if (P.done) u += 6;
  xs.forEach((cx, i) => {
    const pr = eo(clamp((u - i * .15) / 2.2)); const hgt = 160 + pr * 560;
    rect(cx - rw / 2 - 30, 120, rw + 60, 46, '#1d1d1d'); rect(cx - rw / 2 - 10, 160, rw + 20, 8, '#000');
    ctx.save(); ctx.beginPath(); ctx.rect(cx - rw / 2 - 20, 166, rw + 40, 900); ctx.clip();
    receipt(cx - rw / 2, 166 + hgt - 760, rw, 760, 14, i === 1 ? '···' : '$' + (tots[i] * clamp((u - i * .15 - .6) / 1.8)).toFixed(2), { head: 'SAME BASKET', hi: i === 2 && u > da, sub: 'SHOPPER ' + 'ABC'[i] });
    ctx.restore();
  });
  ctx.restore(); if (P.done) u -= 6;
  if (u > da) { const k = eo(clamp((u - da) / .5)); line(xs[0], 960, lerp(xs[0], xs[2], k), 960, C.rd, 6); if (k > .9) { rect(W / 2 - 260, 975, 520, 80, C.rd); text('$9.59 APART', W / 2, 1035, F.h(66), C.ow, 'center', 2); } }
}

// ———————————————— A/B TEST CROWD ————————————————
// shoppers (dots) stream toward three price gates; fewer pass the higher ones
export function crowd(u, P, S) {
  aisleBg(u, { speed: 40, dim: .82 });
  const gates = [['$4.00', .92], ['$4.50', .74], ['$5.00', .5]], gx = [W / 2 - 480, W / 2, W / 2 + 480];
  gx.forEach((x, g) => { rect(x - 150, 380, 300, 110, g === 2 ? C.rd : C.ow); text(gates[g][0], x, 465, F.h(88), g === 2 ? C.ow : C.bk, 'center', 2); text('GROUP ' + 'ABC'[g], x, 360, F.m6(22), C.gy, 'center', 4); });
  let bought = [0, 0, 0], left = [0, 0, 0]; const uu = u + (P.off || 0);
  for (let i = 0; i < 180; i++) {
    const g = i % 3, t0 = i * .045, k = (uu - t0) / 1.6; if (k < 0) continue;
    const buy = hash(i * 3.7) < gates[g][1]; const x0 = gx[g] + (hash(i) - .5) * 260;
    let x = x0, y = lerp(1120, 520, clamp(k * 1.6)), col = C.ow;
    if (k > .62) { if (buy) { y = lerp(520, 210, clamp((k - .62) * 2.6)); } else { x = x0 + (hash(i * 9) - .5) * 600 * clamp((k - .62) * 2); y = lerp(520, 760, clamp((k - .62) * 2)); col = C.rd; } }
    if (k > 1) { if (buy) bought[g]++; else left[g]++; if (buy) continue; }
    ctx.globalAlpha = k > 1 ? .35 : 1; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  }
  gx.forEach((x, g) => { text(bought[g] + ' BOUGHT', x, 200, F.h(46), C.ow, 'center', 1); text(left[g] + ' LEFT', x, 860, F.h(40), C.rd, 'center', 1); });
  illTag('ILLUSTRATIVE · HOW A PRICE TEST WORKS', 72, 1010);
}

// ———————————————— CART TOTAL + FEES ————————————————
export function fees2(u, P, S) {
  aisleBg(u, { speed: 50, dim: .8 });
  const rows = [['GROCERIES', 86.40, 0, '#222'], ['DELIVERY', 0, .6, '#222'], ['SERVICE FEE', 7.78, 1.4, C.rd], ['BAG FEE', 0.80, 2.0, C.rd], ['MEMBERSHIP', 9.99, 2.6, C.rd]];
  const x = W / 2 - 420, y0 = 200; let tot = 0;
  rect(x + 12, y0 + 14, 840, 700, 'rgba(0,0,0,.5)'); rect(x, y0, 840, 700, '#f1efe8'); text('YOUR ORDER', x + 40, y0 + 64, F.h(52), C.bk, 'left', 2);
  rows.forEach(([k, v, a, col], i) => { const aa = T(S, P.a?.[i] ?? a); if (u < aa) return; const kk = back(clamp((u - aa) / .3)); const y = y0 + 150 + i * 86;
    ctx.save(); ctx.translate(x + 420, y); ctx.scale(kk, kk); ctx.translate(-x - 420, -y);
    text(k, x + 40, y, F.b6(38), col === C.rd ? C.rd : C.bk); text(v ? '$' + v.toFixed(2) : 'FREE', x + 800, y, F.h(46), col === C.rd ? C.rd : C.bk, 'right');
    if (k === 'DELIVERY') { ctx.save(); ctx.translate(x + 560, y - 16); ctx.rotate(-.12); rect(-90, -30, 180, 50, C.rd); text('FREE!', 0, 10, F.h(40), C.ow, 'center', 2); ctx.restore(); }
    ctx.restore(); tot += v * clamp((u - aa) / .3); });
  rect(x + 40, y0 + 590, 760, 4, C.bk); text('TOTAL', x + 40, y0 + 660, F.h(56), C.bk); counter(tot * 100, x + 800, y0 + 660, 64, C.rd, 'right', '');
  // render cents properly
  rect(x + 480, y0 + 600, 330, 80, '#f1efe8'); text('$' + tot.toFixed(2), x + 800, y0 + 662, F.h(64), C.rd, 'right');
  illTag('ILLUSTRATIVE · NOT INSTACART PRICES', 72, 1010);
}

// ———————————————— WILLINGNESS TO PAY ————————————————
// a price meter: tag at $200, your hidden max at $300; the gap fills red; then the tag climbs toward a predicted max
export function meter(u, P, S) {
  aisleBg(u, { speed: 30, dim: .82 });
  const x0 = 260, x1 = 1660, y = 600, v2x = v => lerp(x0, x1, (v - 100) / 250);
  rect(x0, y - 6, x1 - x0, 12, '#333');
  for (let v = 100; v <= 350; v += 50) { rect(v2x(v) - 1, y + 14, 2, 24, C.gy); text('$' + v, v2x(v), y + 74, F.m6(26), C.gy, 'center', 1); }
  const ga = T(S, P.ga ?? 1), pa = T(S, P.pa ?? 999), cl = T(S, P.cl ?? 999);
  // your max
  if (u > .2) { const k = eo(clamp((u - .2) / .4)); ctx.globalAlpha = k; rect(v2x(300) - 3, y - 200, 6, 200, C.ow); text('YOU WOULD PAY', v2x(300), y - 290, F.m6(24), C.ow, 'center', 3); text('$300', v2x(300), y - 210, F.h(56), C.ow, 'center'); ctx.globalAlpha = 1; }
  // gap
  if (u > ga) { const k = eo(clamp((u - ga) / .6)); rect(v2x(200), y - 40, (v2x(300) - v2x(200)) * k, 80, 'rgba(255,8,8,.85)'); if (k > .9) text(P.gapT || 'YOUR $100', (v2x(200) + v2x(300)) / 2, y + 16, F.h(48), C.ow, 'center', 2); }
  // the price tag
  let pv = 200; if (u > cl) pv = lerp(200, 290, eio(clamp((u - cl) / 2)));
  const tx = v2x(pv); ctx.save(); ctx.translate(tx, y - 120 + Math.sin(u * 2) * 4); rect(-100, -60, 200, 100, C.ow); text('$' + Math.round(pv), 0, 18, F.h(64), C.bk, 'center'); rect(-3, 40, 6, 80, C.ow); ctx.restore();
  if (u > pa) { const k = eo(clamp((u - pa) / .5)); ctx.globalAlpha = k; rrect(v2x(300) - 160, y + 140, 320, 70, 8); ctx.strokeStyle = C.rd; ctx.lineWidth = 4; ctx.stroke(); text('PREDICTED?', v2x(300), y + 188, F.h(44), C.rd, 'center', 3); ctx.globalAlpha = 1; }
  if (P.label) capLine(P.label, W / 2, 250, 84, 'center');
}

// ———————————————— TRACKING: cursor, location, history feeding a price ————————————————
export function tracking(u, P, S) {
  aisleBg(u, { speed: 30, dim: .85 });
  const bx = 220, by = 150, bw = 1000, bh = 760;
  rect(bx + 12, by + 14, bw, bh, 'rgba(0,0,0,.5)'); rect(bx, by, bw, bh, '#f1efe8'); rect(bx, by, bw, 56, '#222');
  [0, 1, 2].forEach(i => { ctx.fillStyle = '#555'; ctx.beginPath(); ctx.arc(bx + 30 + i * 26, by + 28, 8, 0, 7); ctx.fill(); });
  rrect(bx + 120, by + 12, 600, 32, 16); ctx.fillStyle = '#3a3a3a'; ctx.fill(); text('shop.example/winter-coat', bx + 140, by + 36, F.m(20), '#ccc');
  rect(bx + 60, by + 110, 380, 500, '#d9d5c9'); ctx.fillStyle = '#333'; ctx.beginPath(); ctx.moveTo(bx + 250, by + 150); ctx.lineTo(bx + 360, by + 220); ctx.lineTo(bx + 340, by + 560); ctx.lineTo(bx + 160, by + 560); ctx.lineTo(bx + 140, by + 220); ctx.closePath(); ctx.fill();
  text('Winter Coat', bx + 500, by + 170, F.h(64), C.bk); const visits = 1 + Math.min(5, Math.floor(u / 1.1));
  const price = P.rise ? 200 + Math.min(4, Math.floor(u / 1.1)) * 15 : 200; text('$' + price, bx + 500, by + 280, F.h(110), P.rise && price > 200 ? C.rd : C.bk);
  rrect(bx + 500, by + 330, 400, 80, 8); ctx.fillStyle = '#222'; ctx.fill(); text('BUY NOW', bx + 700, by + 384, F.h(44), C.ow, 'center', 2);
  // cursor trail
  ctx.strokeStyle = 'rgba(255,8,8,.8)'; ctx.lineWidth = 4; ctx.beginPath();
  for (let i = 0; i <= 120; i++) { const t = u - (120 - i) * .02; if (t < 0) continue; const cx = bx + 640 + Math.sin(t * 1.7) * 230 + Math.sin(t * 4.1) * 60, cy = by + 450 + Math.cos(t * 1.3) * 180; i ? ctx.lineTo(cx, cy) : ctx.moveTo(cx, cy); }
  ctx.stroke(); const cx = bx + 640 + Math.sin(u * 1.7) * 230 + Math.sin(u * 4.1) * 60, cy = by + 450 + Math.cos(u * 1.3) * 180;
  ctx.fillStyle = C.ow; ctx.strokeStyle = C.bk; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + 34); ctx.lineTo(cx + 10, cy + 25); ctx.lineTo(cx + 24, cy + 25); ctx.closePath(); ctx.fill(); ctx.stroke();
  // signals panel
  const sx = 1300, sig = [['PRECISE LOCATION', '43.65°N 79.38°W'], ['BROWSING HISTORY', '14 COAT PAGES'], ['MOUSE MOVEMENTS', 'RECORDED'], ['VISITS TO THIS PAGE', String(visits)]];
  sig.forEach(([k, v], i) => { const a = T(S, P.sa?.[i] ?? i * .5); if (u < a) return; const kk = eo(clamp((u - a) / .3)); const y = 220 + i * 150;
    ctx.save(); ctx.globalAlpha = kk; ctx.translate((1 - kk) * 60, 0); rect(sx, y, 480, 120, '#151515'); rect(sx, y, 8, 120, C.rd); text(k, sx + 30, y + 44, F.m6(22), C.gy, 'left', 3); text(v, sx + 30, y + 96, F.h(48), C.ow); ctx.restore(); });
  illTag('ILLUSTRATIVE', 72, 1010);
}

// ———————————————— PRICES THAT FOLLOW (Nessie, as alleged) ————————————————
export function follow(u, P, S) {
  aisleBg(u, { speed: 30, dim: .85 });
  const x0 = 220, x1 = 1700, yb = 820, yt = 260, steps = P.steps || [[1.0, 0], [2.4, 1]];
  const pr = (t, lag) => { let v = 0; steps.forEach(([a, up]) => { const k = eio(clamp((t - a - lag) / .5)); v += up * k; }); return v; };
  const tmax = Math.max(4, S.dur), X = t => lerp(x0, x1, t / tmax), Y = v => lerp(yb - 120, yt, v / 2);
  rect(x0, yb, x1 - x0, 3, '#444');
  [['A', 0, C.rd], ['B', .5, C.ow], ['C', .8, C.gy]].forEach(([n, lag, col]) => {
    ctx.strokeStyle = col; ctx.lineWidth = n === 'A' ? 8 : 5; ctx.beginPath();
    for (let t = 0; t <= Math.min(u, tmax); t += .03) { const x = X(t), y = Y(pr(t, lag)); t ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
    const y = Y(pr(Math.min(u, tmax), lag)); text(n === 'A' ? 'RETAILER A' : 'COMPETITOR ' + n, X(Math.min(u, tmax)) + 20, y + 10, F.m6(22), col, 'left', 2);
  });
  text('PRICE', x0, yt - 40, F.m6(22), C.gy, 'left', 3); text('TIME →', x1, yb + 50, F.m6(22), C.gy, 'right', 3);
  if (P.stamp) stamp(u - T(S, P.sta ?? 1), P.stamp, 1500, 220, 64);
  illTag('ILLUSTRATIVE · AS ALLEGED BY THE FTC', 72, 1010);
}

// ———————————————— ONE STEP AT A TIME (the three things) ————————————————
export function step(u, P, S) {
  aisleBg(u, { speed: 40, dim: .82 });
  const n = P.n; text(String(n), 170, 330, F.h(300), C.rd, 'left'); capLine(P.t, 340, 300, 90, 'left');
  if (n === 1) { // logged in vs guest
    ['LOGGED IN', 'AS A GUEST'].forEach((who, i) => { const x = 820 + i * 520; phone(x, 400, 300, 600, (w, h) => appPage(w, h, { price: i ? '$3.49' : '$3.69', red: !i, badge: who })); text(who, x + 150, 1050, F.m6(24), C.ow, 'center', 3); });
    if (u > T(S, P.vs ?? 1)) { const k = eo(clamp((u - T(S, P.vs ?? 1)) / .3)); ctx.globalAlpha = k; text('≠', 1270, 760, F.h(160), C.rd, 'center'); ctx.globalAlpha = 1; }
  } else if (n === 2) { // headline vs total
    const k = eo(clamp((u - T(S, P.vs ?? 1)) / .8));
    rect(380, 460, 560, 300, '#f1efe8'); text('SHELF PRICE', 420, 530, F.m6(26), '#555', 'left', 3); text('$86.40', 420, 680, F.h(150), C.bk);
    rect(1000, 460, 560, 300, C.rd); text('WHAT LEAVES YOUR ACCOUNT', 1040, 530, F.m6(26), C.ow, 'left', 3); text('$' + lerp(86.40, 104.97, k).toFixed(2), 1040, 680, F.h(150), C.ow);
  } else { // photograph the label
    const fl = T(S, P.fl ?? 1.2); esl(560, 460, 520, '$3.49', { name: 'CORN FLAKES · 18 OZ' });
    phone(1180, 360, 340, 640, (w, h) => { rect(0, 0, w, h, '#111'); ctx.save(); ctx.translate(-560 * .6 + 10, -300 * .6 + 80); ctx.scale(.6, .6); esl(560, 460, 520, '$3.49', { name: 'CORN FLAKES · 18 OZ' }); ctx.restore();
      ctx.strokeStyle = C.ow; ctx.lineWidth = 3; ctx.strokeRect(w * .15, h * .3, w * .7, h * .3); ctx.fillStyle = C.ow; ctx.beginPath(); ctx.arc(w / 2, h * .88, 30, 0, 7); ctx.fill(); });
    if (u > fl && u < fl + .3) rect(0, 0, W, H, `rgba(241,239,232,${.8 * (1 - (u - fl) / .3)})`);
  }
}

// New York's required disclosure, shown on a generic app (illustrative)
export function disclose(u, P, S) {
  aisleBg(u, { speed: 40, dim: .82 });
  const a = T(S, P.a ?? .8), k = eo(clamp((u - a) / .4));
  const zz = 1 + u * .012; ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(zz, zz); ctx.translate(-W / 2, -H / 2);
  phone(300, 130, 420, 840, (w, h) => { appPage(w, h, { price: '$3.69' }); if (k > 0) { ctx.save(); ctx.globalAlpha = k; const by = lerp(h, h * .79, k); rect(0, by, w, h - by + 2, C.bk); rect(0, by, w, 6, C.rd);
    ['THIS PRICE WAS SET BY', 'AN ALGORITHM USING', 'YOUR PERSONAL DATA'].forEach((s2, i) => text(s2, w / 2, by + 50 + i * 42, F.h(36), C.ow, 'center', 1)); ctx.restore(); } });
  ctx.restore();
  eyebrow('NEW YORK · IN EFFECT NOV 2025', 860, 330); capLine('THE LAW: [TELL YOU]', 860, 460, 120, 'left');
  const f = F.b(38); wrap('Businesses that set prices using your personal data must display this disclosure.', f, 900).forEach((l, i) => text(l, 862, 560 + i * 52, f, C.gy));
  if (u > T(S, P.na ?? 99)) stamp(u - T(S, P.na), 'NOT A BAN', 1180, 800, 80, -.06);
  illTag('ILLUSTRATIVE APP · REQUIRED WORDING', 72, 1010); illTag('JURISDICTION: NEW YORK STATE', 860, 1010);
}
