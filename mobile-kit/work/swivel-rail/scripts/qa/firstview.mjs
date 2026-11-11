// What the store's first view downloads, by kind: pictures (garments, the wall, the grain), fonts and
// scripts, at 390 × 844 at a given pixel ratio, after 4 s at rest. From the browser's own resource
// timing (bytes on the wire).
//
// node firstview.mjs <url> [dpr]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Ramin/irinlayer/upfork-products/floodlit-showroom/node_modules/playwright-core');

const [url, dpr = '3'] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: +dpr });
await page.goto(url, { waitUntil: 'networkidle' });
await page.waitForTimeout(4000);
const rows = await page.evaluate(() => performance.getEntriesByType('resource').map((e) => ({ name: e.name, bytes: e.transferSize || e.encodedBodySize || 0 })));
const kind = (n) => (/\/walls\//.test(n) ? 'wall' : /noise/.test(n) ? 'grain' : /\.(webp|png|jpe?g)/.test(n) ? 'garments' : /\.(ttf|otf|woff2?)/.test(n) ? 'fonts' : /\.js/.test(n) ? 'scripts' : 'other');
const sum = {};
for (const r of rows) { const k = kind(r.name); sum[k] = (sum[k] ?? 0) + r.bytes; }
for (const [k, v] of Object.entries(sum)) console.log(`${k.padEnd(9)} ${(v / 1024).toFixed(1).padStart(7)} KB`);
const pics = (sum.garments ?? 0) + (sum.wall ?? 0) + (sum.grain ?? 0);
console.log(`pictures ${(pics / 1024).toFixed(1)} KB (budget 1200 KB)`);
await browser.close();
