// Screenshots of the kit's web shell in the installed Chrome (kit README: review in a real Chrome).
// node shot.mjs <url> <out.png> [width height scale] [--full]
// Waits until every <img> on the page has decoded and two frames have passed, so no picture is
// caught half loaded. Playwright is borrowed, read-only, from Floodlit's folder.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Ramin/irinlayer/upfork-products/floodlit-showroom/node_modules/playwright-core');

const [url, out, w = '390', h = '844', s = '2', ...rest] = process.argv.slice(2);
const full = rest.includes('--full');
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11', '--hide-scrollbars'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +s });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url().slice(0, 160)}`); });
await page.goto(url, { waitUntil: 'networkidle', timeout: 120000 });
await page.waitForFunction(() => document.images.length > 0, null, { timeout: 60000 }).catch(() => {});
await page.evaluate(async () => {
  await Promise.all([...document.images].map((i) => (i.complete && i.naturalWidth ? null : i.decode().catch(() => null))));
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
});
await page.waitForTimeout(400);
await page.screenshot({ path: out, fullPage: full });
const broken = await page.evaluate(() => [...document.images].filter((i) => !i.naturalWidth).map((i) => i.src.slice(-60)));
console.log(JSON.stringify({ out, images: await page.evaluate(() => document.images.length), broken, errors: errors.slice(0, 8) }));
await browser.close();
