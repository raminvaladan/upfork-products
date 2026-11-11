// A finger on a bunched garment (Ramin's review of the tags): while it rests there the garment's
// price tag shows, opaque; lifting it as a tap brings that garment to the front, and the counter
// must then read that piece. A few pieces in both bunches, on a touch phone.
//
// node tagtap.mjs <store url>
import puppeteer from 'file:///C:/Ramin/irinlayer/irinlayer/builder/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';

const [url] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
let fails = 0;
try {
  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => { window.__turnrailDebug = true; });
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await page.goto(url, { waitUntil: 'networkidle0', timeout: 90_000 });
  await page.waitForFunction(() => !!window.__turnrail, { timeout: 60_000 });
  await sleep(2500);
  for (const want of [10, 13, 6, 0, 2]) {
    // A point where the rail's own hit test answers this piece (its widest run).
    const at = await page.evaluate((i) => {
      const tr = window.__turnrail;
      const rv = document.querySelector('[data-testid="rail-view"]').getBoundingClientRect();
      const f = tr.sample();
      let best = null;
      const lo = Math.max(Math.ceil(f[i].x - f[i].e[0]), Math.ceil(2 - rv.left));
      const hi = Math.min(f[i].x + f[i].e[1], innerWidth - 2 - rv.left);
      for (let y = f[i].y; y < rv.height; y += 4) {
        let run = null;
        for (let x = lo; x <= hi; x++) {
          if (tr.at(x, y) === i) run = run ? { a: run.a, b: x } : { a: x, b: x };
          else run = null;
          if (run && (!best || run.b - run.a > best.b - best.a)) best = { ...run, y };
        }
      }
      return best ? { x: rv.left + (best.a + best.b) / 2, y: rv.top + best.y } : null;
    }, want);
    if (!at) { console.log(`piece ${want + 1}: no uncovered point`); fails++; continue; }
    const shown = () => page.evaluate((i) => [...document.querySelectorAll(`[data-testid="tag-${i}"]`)].some((e) => {
      let o = 1;
      for (let x = e; x; x = x.parentElement) o *= +getComputedStyle(x).opacity;
      return o > 0.99 && e.getBoundingClientRect().width > 0;
    }), want);
    const before = await shown();
    await page.touchscreen.touchStart(at.x, at.y);
    await sleep(260);
    const down = await shown();
    await page.touchscreen.touchEnd();
    await sleep(1600);
    const counter = await page.evaluate(() => {
      const card = [...document.querySelectorAll('[data-testid^="card-"]')].find((c) => +getComputedStyle(c).opacity > 0.99);
      return [...card.querySelectorAll('div')].map((d) => d.textContent.trim()).find((t) => /^\d+ \/ \d+$/.test(t));
    });
    const front = counter === `${want + 1} / 14`;
    // Shown under the finger unless it was already the front (whose tag always shows).
    const ok = front && down;
    if (!ok) fails++;
    console.log(`piece ${want + 1} at (${Math.round(at.x)}, ${Math.round(at.y)}): tag before ${before ? 'shown' : 'hidden'}, under the finger ${down ? 'shown' : 'HIDDEN'}; after the tap ${front ? 'in front' : 'NOT in front'} (counter ${counter}): ${ok ? 'ok' : 'FAIL'}`);
  }
} finally {
  await browser.close();
}
process.exit(fails ? 1 : 0);
