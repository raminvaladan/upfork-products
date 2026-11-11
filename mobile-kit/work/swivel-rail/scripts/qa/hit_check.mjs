// Does the mouse name the garment you see under it? For each piece: the screen with that piece
// hidden, against the screen as it is, gives the pixels where it is the one you see. The rail's own
// hit test (the hook's `at`) is asked at those pixels: how much of each piece answers to it (its
// reach), how much of what you see answers to another piece (a wrong price), and how much to none
// (no tag: the edges, where the picture is half transparent, and the shadows).
//
// node hit_check.mjs <store url> [WxH]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Ramin/irinlayer/upfork-products/floodlit-showroom/node_modules/playwright-core');

const [url, size = '390x844'] = process.argv.slice(2);
const [w, h] = size.split('x').map(Number);
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--hide-scrollbars'] });
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
await page.addInitScript(() => { window.__turnrailDebug = true; });
await page.goto(url, { waitUntil: 'networkidle', timeout: 120000 });
await page.waitForFunction(() => !!window.__turnrail, null, { timeout: 60000 });
await page.waitForTimeout(2600);
// Every piece mounted and every rail picture in, so the outlines are read (see hover_check.mjs).
await page.waitForFunction(() => {
  const n = window.__turnrail.sample().length;
  const imgs = [...document.querySelectorAll('[data-testid^="front-"] img, [data-testid^="side-"] img')];
  return document.querySelectorAll('[data-testid^="piece-"]').length >= n && imgs.length >= n && imgs.every((i) => i.complete && i.naturalWidth > 0);
}, null, { timeout: 30000 });
await page.waitForTimeout(400);
const rv = await page.evaluate(() => { const r = document.querySelector('[data-testid="rail-view"]').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
const clip = { x: 0, y: Math.max(0, rv.y), width: w, height: Math.min(h, rv.y + rv.h) - Math.max(0, rv.y) };
// The tags and the shadows off for the shots: only the cloth differs (a piece's shadow on its
// neighbour counted as that piece, a wrong answer that was not).
await page.addStyleTag({ content: '[data-testid^="tag-"], [style*="-shadow."] { visibility: hidden !important; }' });
await page.waitForTimeout(200);
const shot = async () => (await page.screenshot({ clip })).toString('base64');
const pixels = (b64) => page.evaluate(async (src) => {
  const img = new Image();
  img.src = `data:image/png;base64,${src}`;
  await img.decode();
  const c = document.createElement('canvas');
  c.width = img.width;
  c.height = img.height;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  return Array.from(g.getImageData(0, 0, c.width, c.height).data);
}, b64);
const base = await pixels(await shot());
// Pixels that change on their own between two plain shots (something still settling) are left
// out: they turned up in every piece's count as the same few misses.
await page.waitForTimeout(500);
const again = await pixels(await shot());
const still = (k) => Math.abs(base[k] - again[k]) + Math.abs(base[k + 1] - again[k + 1]) + Math.abs(base[k + 2] - again[k + 2]) <= 30;
const n = await page.evaluate(() => window.__turnrail.sample().length);
let seenAll = 0;
let rightAll = 0;
let wrongAll = 0;
const rows = [];
for (let i = 0; i < n; i++) {
  const mounted = await page.evaluate((i) => { const el = document.querySelector(`[data-testid="piece-${i}"]`); if (!el) return false; el.style.visibility = 'hidden'; return true; }, i);
  if (!mounted) { rows.push(`piece ${i + 1}: not mounted`); continue; }
  await page.waitForTimeout(120);
  const off = await pixels(await shot());
  await page.evaluate((i) => { document.querySelector(`[data-testid="piece-${i}"]`).style.visibility = ''; }, i);
  // Pixels where this piece is what you see (a clear change, not antialiasing), every other one.
  const pts = [];
  for (let y = 0; y < clip.height; y += 2) {
    for (let x = 0; x < clip.width; x += 2) {
      const k = (y * clip.width + x) * 4;
      const d = Math.abs(base[k] - off[k]) + Math.abs(base[k + 1] - off[k + 1]) + Math.abs(base[k + 2] - off[k + 2]);
      if (d > 60 && still(k)) pts.push([x - rv.x, y + clip.y - rv.y]);
    }
  }
  const named = await page.evaluate((pts) => pts.map(([x, y]) => window.__turnrail.at(x, y)), pts);
  const right = named.filter((v) => v === i).length;
  const other = {};
  for (const v of named) if (v !== i) other[v < 0 ? 'none' : v + 1] = (other[v < 0 ? 'none' : v + 1] ?? 0) + 1;
  seenAll += pts.length;
  rightAll += right;
  wrongAll += named.filter((v) => v !== i && v >= 0).length;
  const top = Object.entries(other).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k}:${v}`).join(' ');
  rows.push(`piece ${String(i + 1).padStart(2)}: seen at ${String(pts.length * 4).padStart(6)} px, the mouse names it at ${pts.length ? Math.round((100 * right) / pts.length) : 0}%${top ? `, else ${top}` : ''}`);
}
console.log(rows.join('\n'));
console.log(`${size}: of all the garment you see, the mouse names the right piece at ${Math.round((100 * rightAll) / Math.max(1, seenAll))}%, another piece at ${((100 * wrongAll) / Math.max(1, seenAll)).toFixed(1)}%, none (no tag) at the rest`);
await browser.close();
