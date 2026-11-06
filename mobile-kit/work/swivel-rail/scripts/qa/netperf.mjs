// The first view's budgets (§14) on the production build: bytes of pictures and fonts for the first
// view at 390 x 844 @2x, and the time to the first piece shown, on fast 4G (9 Mbit/s down,
// 1.5 up, 60 ms round trip) with a cold cache. "Shown" is the piece in front's picture loaded and
// painted: React Native Web paints a picture only once it has loaded.
//
// node netperf.mjs <url> [runs]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Ramin/irinlayer/upfork-products/floodlit-showroom/node_modules/playwright-core');
const [url, runs = '3'] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const out = [];
for (let r = 0; r < +runs; r++) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 60, downloadThroughput: (9 * 1024 * 1024) / 8, uploadThroughput: (1.5 * 1024 * 1024) / 8 });
  const types = new Map(); const bytes = { image: 0, font: 0, script: 0, other: 0 };
  cdp.on('Network.responseReceived', (e) => types.set(e.requestId, e.type));
  cdp.on('Network.loadingFinished', (e) => {
    const t = (types.get(e.requestId) || 'Other').toLowerCase();
    const k = t === 'image' ? 'image' : t === 'font' ? 'font' : t === 'script' ? 'script' : 'other';
    bytes[k] += e.encodedDataLength;
  });
  await page.addInitScript(() => {
    window.__shown = null;
    const look = () => {
      // The piece in front: its picture element (front-N) with a loaded image under it.
      const fronts = [...document.querySelectorAll('[data-testid^="front-"]')];
      const done = fronts.some((el) => { const img = el.querySelector('img'); const r = el.getBoundingClientRect(); return img && img.complete && img.naturalWidth > 0 && r.x > 60 && r.right < innerWidth - 60; });
      if (done) { window.__shown = performance.now(); return; }
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  });
  await page.goto(url, { waitUntil: 'load', timeout: 180000 });
  await page.waitForFunction(() => window.__shown != null, null, { timeout: 120000, polling: 100 });
  const shown = await page.evaluate(() => window.__shown);
  const timing = await page.evaluate(() => {
    const res = performance.getEntriesByType('resource');
    const js = res.filter((e) => e.name.endsWith('.js'));
    const img = res.filter((e) => e.initiatorType === 'img' || /\.(webp|png)(\?|$)/.test(e.name));
    const front = [...document.querySelectorAll('[data-testid^="front-"]')].map((el) => el.querySelector('img')?.src).filter(Boolean);
    const frontRes = img.filter((e) => front.some((f) => e.name === f));
    const nav = performance.getEntriesByType('navigation')[0];
    return {
      html: Math.round(nav.responseEnd),
      lastScript: Math.round(Math.max(...js.map((e) => e.responseEnd))),
      firstImageAsked: Math.round(Math.min(...img.map((e) => e.startTime))),
      imagesBeforeShown: img.filter((e) => e.startTime < window.__shown).length,
      frontArrived: Math.round(Math.min(...frontRes.map((e) => e.responseEnd))),
    };
  });
  console.log(JSON.stringify(timing));
  // Let the rest of the first view arrive (no scrolling, no moves), then count.
  await page.waitForTimeout(4000);
  const row = { run: r + 1, firstPieceMs: Math.round(shown), imageKB: Math.round(bytes.image / 1024), fontKB: Math.round(bytes.font / 1024), scriptKB: Math.round(bytes.script / 1024) };
  console.log(JSON.stringify(row));
  out.push(row);
  await ctx.close();
}
await browser.close();
