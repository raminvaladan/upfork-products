// Filmstrips of the flight from a detail.mjs record, frame for frame. The flight is a function of
// the detail's values (rise, flight, hidden piece, start rect, pull) and the rail's position and
// swing, all recorded per animation frame; this opens the detail for real, then redraws 24 frames
// of each flight through the page's opt-in hook (setDetail, setFrame) and photographs the screen.
// Each picture is taken only once the page shows the recorded copy and hero where the record has
// them (within 0.3 pt), so no picture is a frame early (LESSONS 25).
//
// node flight_render.mjs <url> <samples.json> <out-prefix> [--scale 2] [--size 390x844]
//   writes <out-prefix>-<n>.png, one sheet per flight in the record (open, close, ...)
import { readFileSync } from 'node:fs';
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Ramin/irinlayer/upfork-products/floodlit-showroom/node_modules/playwright-core');

const [url, samplesFile, prefix, ...rest] = process.argv.slice(2);
const opt = (k, d) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : d; };
const scale = +opt('--scale', '2');
const [w, h] = opt('--size', '390x844').split('x').map(Number);
const { samples } = JSON.parse(readFileSync(samplesFile, 'utf8'));

// Each flight: the frames where flight != 0, with two frames either side.
const runs = [];
for (let k = 0; k < samples.length; k++) {
  if (samples[k].d.flight === 0) continue;
  const last = runs[runs.length - 1];
  if (last && k === last[1] + 1) last[1] = k;
  else runs.push([k, k]);
}
const segs = runs.map(([a, b]) => [Math.max(0, a - 2), Math.min(samples.length - 1, b + 2)]);

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11', '--hide-scrollbars'] });
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
await page.addInitScript(() => { window.__turnrailDebug = true; });
await page.goto(url, { waitUntil: 'networkidle', timeout: 120000 });
await page.getByText('See the piece', { exact: true }).first().waitFor({ timeout: 60000 });
await page.evaluate(async () => {
  await Promise.all([...document.images].map((i) => (i.complete && i.naturalWidth ? null : i.decode().catch(() => null))));
});
await page.waitForTimeout(500);
// Open it for real, so the sheet is mounted; the hook then redraws any moment of it.
const xy = await page.evaluate(() => {
  for (const el of document.querySelectorAll('[aria-label="See the piece"]')) {
    const r = el.getBoundingClientRect();
    const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    if (top && (top === el || el.contains(top))) return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  }
  return null;
});
await page.mouse.click(xy.x, xy.y);
await page.waitForTimeout(1500);
await page.evaluate(async () => {
  await Promise.all([...document.images].map((i) => (i.complete && i.naturalWidth ? null : i.decode().catch(() => null))));
});

const show = async (s) => {
  await page.evaluate(([pv, sw, d]) => { window.__turnrail.setFrame(pv, sw); window.__turnrail.setDetail(d); }, [s.p, s.swing, s.d]);
  await page.waitForFunction((want) => {
    const box = (id) => { const el = document.querySelector(`[data-testid="${id}"]`); if (!el) return null; const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; };
    const near = (a, b) => (!a && !b) || (a && b && a.every((v, i) => Math.abs(v - b[i]) < 0.3));
    return near(box('flyer'), want.flyer && want.flyer.r) && near(box('page-0'), want.hero && want.hero.r);
  }, { flyer: s.flyer, hero: s.hero }, { timeout: 5000, polling: 'raf' });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
};

let n = 0;
for (const [lo, hi] of segs) {
  const pick = Array.from({ length: 24 }, (_, i) => Math.round(lo + ((hi - lo) * i) / 23));
  // Once through first, so every picture has decoded at its place.
  for (const k of pick) await show(samples[k]).catch(() => null);
  const shots = [];
  for (const k of pick) {
    await show(samples[k]);
    const buf = await page.screenshot();
    const s = samples[k];
    shots.push({ t: s.t - samples[lo].t, rise: s.d.rise, flight: s.d.flight, buf: buf.toString('base64') });
  }
  const sheet = await page.evaluate(async (shots) => {
    const imgs = await Promise.all(shots.map((s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s.buf; })));
    const tw = Math.round(imgs[0].width / 4), th = Math.round(imgs[0].height / 4), cols = 8, gap = 6, lab = 20;
    const c = document.createElement('canvas');
    c.width = cols * (tw + gap); c.height = Math.ceil(imgs.length / cols) * (th + gap + lab);
    const g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
    imgs.forEach((im, i) => {
      const x = (i % cols) * (tw + gap), y = Math.floor(i / cols) * (th + gap + lab);
      g.drawImage(im, x, y + lab, tw, th);
      g.fillStyle = '#222'; g.font = '12px system-ui';
      g.fillText(`${i + 1}  ${Math.round(shots[i].t)} ms  ${shots[i].flight > 0 ? 'open' : shots[i].flight < 0 ? 'close' : 'rest'} ${shots[i].rise.toFixed(2)}`, x + 2, y + 14);
    });
    return c.toDataURL('image/png').split(',')[1];
  }, shots);
  writeFileSync(`${prefix}-${++n}.png`, Buffer.from(sheet, 'base64'));
}
console.log(JSON.stringify({ sheets: n, segments: segs }));
await browser.close();
