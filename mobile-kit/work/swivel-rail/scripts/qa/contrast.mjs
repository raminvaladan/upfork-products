// Contrast against the pixels actually behind each text (§12): every visible text on the top
// layer (the open sheet, else the rail screen), its own colour against the most common colour in
// its box that is not near its own, read from a screenshot. Reports the lowest ratios.
//
// node contrast.mjs <url> <out.json>
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Ramin/irinlayer/upfork-products/floodlit-showroom/node_modules/playwright-core');

const [url, out] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const results = [];
for (const scheme of ['light', 'dark']) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await page.addInitScript(() => { window.__turnrailDebug = true; });
  await page.goto(`${url}&theme=${scheme}`, { waitUntil: 'networkidle', timeout: 180000 });
  await page.waitForFunction(() => !!window.__turnrail, null, { timeout: 90000 });
  await page.waitForTimeout(1500);
  const click = async (label) => {
    const at = await page.evaluate((name) => {
      const els = [...document.querySelectorAll(`[aria-label="${name}"],[aria-label^="${name},"]`), ...[...document.querySelectorAll('[role="button"]')].filter((e) => (e.innerText || '').trim() === name)];
      for (const el of els) { const r = el.getBoundingClientRect(); if (!r.width) continue; const x = r.x + r.width / 2, y = r.y + r.height / 2; const t = document.elementFromPoint(x, y); if (t && (t === el || el.contains(t))) return { x, y }; }
      return null;
    }, label);
    if (at) await page.mouse.click(at.x, at.y);
    await page.waitForTimeout(1200);
  };
  const measure = async (state) => {
    const png = await page.screenshot();
    const texts = await page.evaluate(() => {
      const top = document.querySelector('[data-testid="sheet-guide"]') || document.querySelector('[data-testid="sheet-bag"]') || document.querySelector('[data-testid="sheet-detail"]');
      const within = top && top.getBoundingClientRect().y < innerHeight - 10 ? top : document.querySelector('[data-testid="rail-screen"]');
      const seen = (el) => { let o = 1; for (let e = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity; return o; };
      // The chosen size's own label lies under its mark, which draws a copy in the accent's text
      // colour: never seen, and where the accent is the ink itself the pixel test took it for shown.
      return [...within.querySelectorAll('[dir="auto"]')].filter((el) => el.textContent.trim() && !el.closest('[role="radio"][aria-selected="true"]') && !el.closest('[role="radio"][aria-checked="true"]') && ![...el.children].some((c) => c.getAttribute('dir') === 'auto') && seen(el) > 0.95)
        // Only what shows: clipped by scrolling or clipping boxes around it, and mostly in view.
        .filter((el) => {
          const r = el.getBoundingClientRect(); let x0 = r.left, y0 = r.top, x1 = r.right, y1 = r.bottom;
          for (let e = el.parentElement; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') { const q = e.getBoundingClientRect(); x0 = Math.max(x0, q.left); y0 = Math.max(y0, q.top); x1 = Math.min(x1, q.right); y1 = Math.min(y1, q.bottom); } }
          return (Math.max(0, x1 - x0) * Math.max(0, y1 - y0)) >= 0.95 * r.width * r.height;
        })
        .map((el) => { const r = el.getBoundingClientRect(); return { text: el.textContent.trim().slice(0, 28), color: getComputedStyle(el).color, size: parseFloat(getComputedStyle(el).fontSize), weight: getComputedStyle(el).fontWeight, r: [r.x, r.y, r.width, r.height] }; })
        .filter((t) => t.r[2] > 2 && t.r[3] > 2 && t.r[1] >= 0 && t.r[1] + t.r[3] <= innerHeight && t.r[0] >= 0 && t.r[0] + t.r[2] <= innerWidth);
    });
    // Background per text, read in the page from the screenshot.
    const rows = await page.evaluate(async ({ b64, texts }) => {
      const img = await new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + b64; });
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const lum = (r, gg, b) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(gg) + 0.0722 * f(b); };
      const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      return texts.map((t) => {
        const m = t.color.match(/[\d.]+/g).map(Number);
        const [x, y, w, h] = t.r.map(Math.round);
        const d = g.getImageData(x, y, Math.max(1, w), Math.max(1, h)).data;
        const counts = new Map();
        let own = 0;
        for (let i = 0; i < d.length; i += 4) {
          const far = Math.abs(d[i] - m[0]) + Math.abs(d[i + 1] - m[1]) + Math.abs(d[i + 2] - m[2]);
          if (far < 30) own++;
          if (far < 90) continue;
          const key = `${d[i] >> 3},${d[i + 1] >> 3},${d[i + 2] >> 3}`;
          counts.set(key, (counts.get(key) || 0) + 1);
        }
        let best = null, n = 0;
        for (const [k, v] of counts) if (v > n) { n = v; best = k; }
        if (!best) return { ...t, ratio: null };
        // A text whose own colour shows nowhere in its box is covered: the chosen size chip's ink
        // label lies under the sliding mark, which carries its own white copy (2026-11-11).
        if (own < 3) return { ...t, ratio: null, covered: true };
        const [r, gg, b] = best.split(',').map((v) => (+v << 3) + 4);
        return { text: t.text, size: t.size, ratio: Math.round(ratio(lum(m[0], m[1], m[2]), lum(r, gg, b)) * 100) / 100, fg: t.color, bg: `rgb(${r},${gg},${b})` };
      });
    }, { b64: png.toString('base64'), texts });
    const low = rows.filter((r) => r.ratio != null).sort((a, b) => a.ratio - b.ratio);
    results.push({ scheme, state, count: rows.length, lowest: low.slice(0, 5) });
    console.log(scheme, state, rows.length, 'texts, lowest:', low.slice(0, 3).map((r) => `${r.text} ${r.ratio}`).join(' | '));
  };
  await measure('rail');
  await click('Medium'); // sizes are named in words ("Medium, 2 left")
  await click('Add to bag · €98');
  await page.waitForTimeout(800);
  await click('See the piece');
  await measure('detail');
  await click('Size guide');
  await measure('size guide');
  await page.keyboard.press('Escape'); await page.waitForTimeout(700);
  const bag = await page.evaluate(() => { const b = [...document.querySelectorAll('[aria-label^="Bag"]')].pop(); const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
  await page.mouse.click(bag.x, bag.y); await page.waitForTimeout(1200);
  await measure('bag');
  await page.close();
}
writeFileSync(out, JSON.stringify(results, null, 1));
await browser.close();
