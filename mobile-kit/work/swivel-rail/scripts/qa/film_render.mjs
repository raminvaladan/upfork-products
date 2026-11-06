// Filmstrips from a real move, frame for frame: drive.mjs records the rail's position and every
// piece's swing in each animation frame of a real mouse drag or flick; this redraws 24 of those
// frames, evenly over the move, through the page's opt-in hook, and photographs the rail at 2x.
// The rail is a function of its position and the swing, so each picture is that frame exactly.
// (A DevTools screencast was tried first: its frames arrive late and in bursts, so it could not
// show when anything happened; LESSONS 25.)
//
// node film_render.mjs <url> <samples.json> <out.png> [--scale 2] [--theme light] [--size 390x844]
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Ramin/irinlayer/upfork-products/floodlit-showroom/node_modules/playwright-core');
const sharp = null;

const [url, samplesFile, out, ...rest] = process.argv.slice(2);
const opt = (k, d) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : d; };
const scale = +opt('--scale', '2');
const [w, h] = opt('--size', '390x844').split('x').map(Number);
const { meta, samples } = JSON.parse(readFileSync(samplesFile, 'utf8'));
const moving = samples.map((s, k) => k).filter((k) => k > 0 && (Math.abs(samples[k].p - samples[k - 1].p) > 1e-4 || samples[k].swing.some((v, i) => Math.abs(v - samples[k - 1].swing[i]) > 0.01)));
const lo = Math.max(0, (moving[0] ?? 0) - 1);
const hi = Math.min(samples.length - 1, (moving[moving.length - 1] ?? samples.length - 1) + 1);
const pick = Array.from({ length: 24 }, (_, i) => Math.round(lo + ((hi - lo) * i) / 23));

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11', '--hide-scrollbars'] });
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
await page.addInitScript(() => { window.__turnrailDebug = true; });
await page.goto(url, { waitUntil: 'networkidle', timeout: 120000 });
await page.waitForFunction(() => !!window.__turnrail, null, { timeout: 60000 });
await page.evaluate(async () => {
  await Promise.all([...document.images].map((i) => (i.complete && i.naturalWidth ? null : i.decode().catch(() => null))));
});
await page.waitForTimeout(500);
const railBottom = Math.ceil(meta.shape.y + 300);
// Once through every pick first, so each picture has decoded and painted at its place (the first
// redraws came out blank or half drawn).
for (const k of pick) {
  await page.evaluate(([pv, sw]) => window.__turnrail.setFrame(pv, sw), [samples[k].p, samples[k].swing]);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
}
await page.waitForTimeout(1200);
const shots = [];
for (const k of pick) {
  await page.evaluate(([pv, sw]) => window.__turnrail.setFrame(pv, sw), [samples[k].p, samples[k].swing]);
  // Wait until the page shows this frame: the piece nearest the front stands where the record says.
  // A screenshot two animation frames after setting it caught an earlier frame (LESSONS 25).
  // (The page's own frame for this position, not the record's: in a record the position and its
  // derived frames can be one animation frame apart, 13 pt in a fast step.)
  const i = Math.min(samples[k].frames.length - 1, Math.max(0, Math.round(samples[k].p)));
  const want = 0;
  await page.waitForFunction(([i, drop]) => {
    const el = document.querySelector(`[data-testid="piece-${i}"]`);
    if (!el) return false;
    const tf = getComputedStyle(el).transform;
    if (!tf || tf === 'none') return false;
    const v = tf.slice(tf.indexOf('(') + 1, -1).split(',').map(Number);
    const psi = Math.atan2(v[1], v[0]);
    return Math.abs(v[4] + drop * Math.sin(psi) - window.__turnrail.sample()[i].x) < 0.6;
  }, [i, meta.drop], { timeout: 5000, polling: 'raf' }).catch(async () => {
    const got = await page.evaluate((i) => getComputedStyle(document.querySelector(`[data-testid="piece-${i}"]`)).transform, i);
    console.error(`frame ${k}: piece ${i} wanted x ${want.toFixed(2)} (p ${samples[k].p.toFixed(4)}), page shows ${got}`);
    throw new Error('frame not shown');
  });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const buf = await page.screenshot({ clip: { x: 0, y: Math.max(0, meta.shape.y - 40), width: w, height: Math.min(h, railBottom) - Math.max(0, meta.shape.y - 40) } });
  shots.push({ k, t: samples[k].t - samples[lo].t, p: samples[k].p, buf: buf.toString('base64') });
}
// Tile in the page itself: one canvas, labels drawn on it.
const sheet = await page.evaluate(async (shots) => {
  const imgs = await Promise.all(shots.map((s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s.buf; })));
  const tw = imgs[0].width / 2, th = imgs[0].height / 2, cols = 6, gap = 8, lab = 22;
  const c = document.createElement('canvas');
  c.width = cols * (tw + gap); c.height = Math.ceil(imgs.length / cols) * (th + gap + lab);
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
  imgs.forEach((im, i) => {
    const x = (i % cols) * (tw + gap), y = Math.floor(i / cols) * (th + gap + lab);
    g.drawImage(im, x, y + lab, tw, th);
    g.fillStyle = '#222'; g.font = '13px system-ui';
    g.fillText(`${i + 1}  ${Math.round(shots[i].t)} ms  p ${shots[i].p.toFixed(2)}`, x + 2, y + 15);
  });
  return c.toDataURL('image/png').split(',')[1];
}, shots);
(await import('node:fs')).writeFileSync(out, Buffer.from(sheet, 'base64'));
console.log(JSON.stringify({ out, frames: pick.length, from: lo, to: hi, of: samples.length }));
await browser.close();
