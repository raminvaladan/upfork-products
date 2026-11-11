// Tapping a garment's tag brings that garment to the front (polish §1): a touch on each of a few
// tags in the bunches, as a finger does, and the counter must then read that piece.
//
// node tagtap.mjs <store url>
import puppeteer from 'file:///C:/Ramin/irinlayer/irinlayer/builder/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';

const [url] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
let fails = 0;
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
  await page.goto(url, { waitUntil: 'networkidle0', timeout: 90_000 });
  await sleep(2500);
  for (const want of [10, 13, 6, 0, 2]) {
    const at = await page.evaluate((i) => {
      const t = [...document.querySelectorAll(`[data-testid="tag-${i}"]`)].find((e) => {
        let o = 1;
        for (let x = e; x; x = x.parentElement) o *= +getComputedStyle(x).opacity;
        return o > 0.9;
      });
      if (!t) return null;
      const r = t.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }, want);
    if (!at) { console.log(`tag ${want + 1}: not shown`); fails++; continue; }
    await page.touchscreen.tap(at.x, at.y);
    await sleep(1600);
    const counter = await page.evaluate(() => {
      const card = [...document.querySelectorAll('[data-testid^="card-"]')].find((c) => +getComputedStyle(c).opacity > 0.99);
      return [...card.querySelectorAll('div')].map((d) => d.textContent.trim()).find((t) => /^\d+ \/ \d+$/.test(t));
    });
    const ok = counter === `${want + 1} / 14`;
    if (!ok) fails++;
    console.log(`tag of piece ${want + 1} at (${Math.round(at.x)}, ${Math.round(at.y)}): ${ok ? 'ok' : 'FAIL'}, counter ${counter}`);
  }
} finally {
  await browser.close();
}
process.exit(fails ? 1 : 0);
