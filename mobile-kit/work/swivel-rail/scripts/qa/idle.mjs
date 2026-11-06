// The page settles (§11, §14): at rest no style changes from frame to frame, and nothing runs.
// Counts style and attribute mutations under the component over 3 s after it has drawn, and the
// pieces mounted. node idle.mjs <url>
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Ramin/irinlayer/upfork-products/floodlit-showroom/node_modules/playwright-core');
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.addInitScript(() => { window.__turnrailDebug = true; });
await page.goto(process.argv[2], { waitUntil: 'networkidle', timeout: 180000 });
await page.waitForFunction(() => !!window.__turnrail, null, { timeout: 90000 });
await page.waitForTimeout(2500);
const r = await page.evaluate(() => new Promise((done) => {
  let n = 0; const what = new Set();
  const mo = new MutationObserver((list) => { for (const m of list) { n += 1; if (what.size < 6) what.add(`${m.type}:${m.attributeName || ''}:${m.target.dataset?.testid || m.target.tagName}`); } });
  mo.observe(document.body, { attributes: true, subtree: true, childList: true, characterData: true });
  let frames = 0; const t0 = performance.now();
  const tick = () => { frames += 1; if (performance.now() - t0 < 3000) requestAnimationFrame(tick); else { mo.disconnect(); done({ mutations: n, what: [...what], swingRunning: window.__turnrail.swingActive(), pieces: document.querySelectorAll('[data-testid^="piece-"]').length }); } };
  requestAnimationFrame(tick);
}));
console.log(JSON.stringify(r));
await browser.close();
