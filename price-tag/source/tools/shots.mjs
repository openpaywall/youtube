// node films/price-tag/tools/shots.mjs <outdir> [from] [to] [frac]: one still per shot
import { openDemo, closeServer } from '../../../core/render/page.mjs';
import fs from 'fs';
const [out, a = 0, b = 9999, fr = .7] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
const { browser, page } = await openDemo('films/price-tag', { w: 1920, h: 1080, q: '', warnings: false });
const S = await page.evaluate(() => window.SHOTS); const dur = await page.evaluate(() => window.DUR);
console.log('shots', S.length, 'DUR', dur.toFixed(1));
fs.writeFileSync(out + '/shots.json', JSON.stringify(S));
for (let i = +a; i < Math.min(S.length, +b); i++) { const s = S[i]; const t = s.t0 + Math.min((s.t1 - s.t0) * +fr, s.t1 - s.t0 - .05);
  await page.evaluate(t => window.render(t), t); await page.screenshot({ path: `${out}/s${String(i).padStart(3, '0')}.jpg`, type: 'jpeg', quality: 70 }); }
await browser.close(); closeServer();
