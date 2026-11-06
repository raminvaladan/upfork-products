// Section mode (§11): Turnrail inside a page that scrolls. With real touch events (Chrome's own),
// a vertical swipe that starts on the rail must scroll the page, and a sideways one must move the
// rail. Also the mouse wheel over the rail.
//
// node section.mjs <url>
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Ramin/irinlayer/upfork-products/floodlit-showroom/node_modules/playwright-core');
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const page = await ctx.newPage();
await page.addInitScript(() => { window.__turnrailDebug = true; });
await page.goto(process.argv[2], { waitUntil: 'networkidle', timeout: 180000 });
await page.waitForFunction(() => !!window.__turnrail, null, { timeout: 90000 });
await page.waitForTimeout(1500);
const cdp = await ctx.newCDPSession(page);
const scroller = () => page.evaluate(() => (window.__pageScroller ? Math.round(window.__pageScroller.scrollTop) : -1));
const swipe = async (x0, y0, x1, y1) => {
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
  for (let k = 1; k <= 12; k++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + ((x1 - x0) * k) / 12, y: y0 + ((y1 - y0) * k) / 12 }] }); await page.waitForTimeout(16); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
};
// The page's own scroller (the one that holds the rail), and the rail fully in view under the header.
await page.evaluate(() => {
  const rail = document.querySelector('[aria-label="Garment rail"]');
  let el = rail.parentElement;
  while (el && !(el.scrollHeight > el.clientHeight + 50 && getComputedStyle(el).overflowY !== 'visible')) el = el.parentElement;
  window.__pageScroller = el;
  el.scrollTop += rail.getBoundingClientRect().top - 140;
});
await page.waitForTimeout(600);
const railBox = await page.evaluate(() => { const r = document.querySelector('[aria-label="Garment rail"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, top: r.y, bottom: r.bottom }; });
const s0 = await scroller();
const p0 = await page.evaluate(() => window.__turnrail.p());
await swipe(railBox.x, railBox.y, railBox.x, railBox.y - 220);
await page.waitForTimeout(900);
const s1 = await scroller();
const p1 = await page.evaluate(() => window.__turnrail.p());
// Back to where the rail was, then sideways across its middle.
await page.evaluate((d) => { window.__pageScroller.scrollTop -= d; }, s1 - s0);
await page.waitForTimeout(500);
await swipe(railBox.x + 80, railBox.y, railBox.x - 120, railBox.y);
await page.waitForTimeout(1400);
const p2 = await page.evaluate(() => window.__turnrail.p());
const s2 = await scroller();
console.log(JSON.stringify({ rail: railBox, verticalOnRail: { scrollBefore: s0, scrollAfter: s1, railBefore: p0, railAfter: p1 }, sidewaysOnRail: { railAfter: p2, scroll: s2 } }));
await page.screenshot({ path: 'review/p5/section.png' });
await browser.close();
