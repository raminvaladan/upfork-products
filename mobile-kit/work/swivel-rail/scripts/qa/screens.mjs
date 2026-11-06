// Every screen of §11: loads a demo at each size, photographs the rail and the open detail, and
// reports any two visible texts or controls whose boxes overlap, and any text cut off at its box.
//
// node screens.mjs <url-without-size> <out-dir> <WxH,...> [--zoom 1.3] [--reduce] [--dark]
//   --zoom scales every text by that factor (CSS zoom on React Native Web's text): a stand-in for
//   the phone's text size, which the web build cannot read.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Ramin/irinlayer/upfork-products/floodlit-showroom/node_modules/playwright-core');

const [url, out, sizes, ...rest] = process.argv.slice(2);
const opt = (k, d) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : d; };
const zoom = +opt('--zoom', '1');
const reduce = rest.includes('--reduce');
const see = opt('--see', 'See the piece');
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const report = [];

const overlaps = () => document.evaluate ? (() => {
  const seen = (el) => { let o = 1; for (let e = el; e; e = e.parentElement) { const cs = getComputedStyle(e); o *= +cs.opacity; if (cs.visibility === 'hidden' || cs.display === 'none') return 0; } return o; };
  const vw = innerWidth, vh = innerHeight;
  // Texts (leaf text divs) and controls, visible and on screen.
  const texts = [...document.querySelectorAll('[dir="auto"]')].filter((el) => el.textContent.trim() && ![...el.children].some((c) => c.getAttribute('dir') === 'auto'));
  // The part of a box that shows: clipped by every scrolling or clipping box around it.
  const shown = (el) => {
    let r = el.getBoundingClientRect(); let x0 = r.left, y0 = r.top, x1 = r.right, y1 = r.bottom;
    for (let e = el.parentElement; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') { const q = e.getBoundingClientRect(); x0 = Math.max(x0, q.left); y0 = Math.max(y0, q.top); x1 = Math.min(x1, q.right); y1 = Math.min(y1, q.bottom); }
    }
    return { left: x0, top: y0, right: x1, bottom: y1, width: Math.max(0, x1 - x0), height: Math.max(0, y1 - y0) };
  };
  const items = texts.map((el) => ({ el, r: shown(el), full: el.getBoundingClientRect(), kind: 'text', label: el.textContent.trim().slice(0, 30) }))
    .filter((x) => x.r.width > 1 && x.r.height > 1 && x.r.right > 0 && x.r.bottom > 0 && x.r.left < vw && x.r.top < vh && seen(x.el) > 0.5);
  // Which sheet (or the rail screen) each belongs to: only items on the same layer can collide.
  const layer = (el) => { for (let e = el; e; e = e.parentElement) { const id = e.dataset && e.dataset.testid; if (id && (id.startsWith('sheet-') || id === 'rail-screen' || id.startsWith('card-'))) return id; } return 'page'; };
  const hits = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i], b = items[j];
      if (a.el.contains(b.el) || b.el.contains(a.el)) continue;
      if (layer(a.el) !== layer(b.el)) continue;
      const w = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
      const h = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
      if (w > 1.5 && h > 1.5) hits.push(`${a.label} × ${b.label} (${Math.round(w)}×${Math.round(h)})`);
    }
  }
  // Cut off: text wider than its box, or running past the screen's right or left edge.
  const cut = items.filter((x) => x.el.scrollWidth > x.el.clientWidth + 1 || x.full.right > vw + 0.5 || x.full.left < -0.5).map((x) => x.label);
  return { hits: hits.slice(0, 12), cut: cut.slice(0, 12), texts: items.length };
})() : null;

for (const size of sizes.split(',')) {
  const [w, h] = size.split('x').map(Number);
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1, reducedMotion: reduce ? 'reduce' : 'no-preference' });
  if (zoom !== 1) await page.addInitScript((z) => {
    const s = document.createElement('style');
    s.textContent = `[dir="auto"] [dir="auto"] { zoom: 1 } [dir="auto"] { zoom: ${z} }`;
    document.addEventListener('DOMContentLoaded', () => document.head.appendChild(s));
  }, zoom);
  const errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await page.goto(url, { waitUntil: 'networkidle', timeout: 180000 });
  await page.getByText(see, { exact: true }).first().waitFor({ timeout: 90000 }).catch(() => null);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${out}/rail-${size}.png` });
  const rail = await page.evaluate(overlaps);
  // Open the piece in front, by the rail's own control.
  const at = await page.evaluate((see) => {
    for (const el of document.querySelectorAll(`[aria-label="${see}"]`)) {
      const r = el.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2; const t = document.elementFromPoint(x, y);
      if (t && (t === el || el.contains(t))) return { x, y };
    }
    return null;
  }, see);
  let detail = null;
  if (at) {
    await page.mouse.click(at.x, at.y);
    await page.waitForTimeout(1600);
    await page.screenshot({ path: `${out}/detail-${size}.png` });
    detail = await page.evaluate(overlaps);
  }
  report.push({ size, rail, detail, errors: errs });
  console.log(size, 'rail', JSON.stringify(rail), 'detail', JSON.stringify(detail), errs.length ? errs : '');
  await page.close();
}
writeFileSync(`${out}/screens.json`, JSON.stringify(report, null, 1));
await browser.close();
