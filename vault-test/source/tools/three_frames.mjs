// Render a three.js shot to a PNG sequence (lossless, so it can be graded with the Blender shots).
// node tools/three_frames.mjs <shot> <frames: 60 | 1-120 | all> [outdir] [extra query, e.g. fast=1&mb=4]
// Frame n (1-based) shows shot time (n-1)/fps, the same mapping Blender uses for frame_start=1.
// Prints "FRAME shot three q n secs" per frame.
import path from 'node:path'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '..');
const LIB = process.env.LIB || path.resolve(ROOT, '../..');
const { openDemo, closeServer } = await import(path.join(LIB, 'core/render/page.mjs'));
const [shot = 's4', fr = 'mid', outdir = path.join(ROOT, 'out/frames'), extra = ''] = process.argv.slice(2);
const spec = JSON.parse(fs.readFileSync(path.join(ROOT, 'spec.json'))); const fps = spec.render.fps, n = Math.round(spec.shots[shot].dur * fps);
const frames = fr === 'all' ? [...Array(n).keys()].map(i => i + 1) : fr === 'mid' ? [Math.floor(n / 2)] :
  fr.includes('-') ? (([a, b]) => [...Array(b - a + 1).keys()].map(i => i + a))(fr.split('-').map(Number)) : fr.split(',').map(Number);
const q = `shot=${shot}${extra ? '&' + extra : ''}`, tag = /fast=1/.test(extra) ? 'still' : 'final';
const dir = path.join(outdir, shot, `three_${tag}`); fs.mkdirSync(dir, { recursive: true });
const t0 = Date.now();
const { browser, page } = await openDemo(path.join(ROOT, 'three'), { w: spec.render.w, h: spec.render.h, q });
console.log(`LOAD ${((Date.now() - t0) / 1000).toFixed(1)}`);
for (const f of frames) {
  const t = Date.now();
  await page.evaluate(async T => { await window.render(T); }, (f - 1) / fps);
  await page.locator('#out').screenshot({ path: path.join(dir, String(f).padStart(4, '0') + '.png') });
  const mem = await page.evaluate(() => performance.memory ? performance.memory.usedJSHeapSize / 1048576 : 0);
  console.log(`FRAME ${shot} three ${tag} ${f} ${((Date.now() - t) / 1000).toFixed(2)} ${mem.toFixed(0)}`);
}
await browser.close(); closeServer();
