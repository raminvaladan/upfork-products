// Pictures of the tags shown only where the mouse is (Ramin's review): at rest, then the mouse on a
// piece in each bunch, light and dark, the top of the store at 390 × 844. Each shot is saved as
// <out-dir>/<theme>-<k>.png; hover_sheet.py puts them side by side.
//
// node hover_sheet.mjs <store url without theme> <out-dir> [pieces, 1-based, default 2,13]
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Ramin/irinlayer/upfork-products/floodlit-showroom/node_modules/playwright-core');

const [base, out, list = '2,13'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--hide-scrollbars'] });
for (const theme of ['light', 'dark']) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  await page.addInitScript(() => { window.__turnrailDebug = true; });
  await page.goto(`${base}&theme=${theme}`, { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForFunction(() => !!window.__turnrail, null, { timeout: 60000 });
  await page.waitForFunction(() => {
    const imgs = [...document.querySelectorAll('[data-testid^="front-"] img, [data-testid^="side-"] img')];
    return imgs.length >= window.__turnrail.sample().length && imgs.every((i) => i.complete && i.naturalWidth > 0);
  }, null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  const clip = { x: 0, y: 0, width: 390, height: 480 };
  await page.screenshot({ path: `${out}/${theme}-0.png`, clip });
  let k = 1;
  for (const piece of list.split(',').map((v) => +v - 1)) {
    const at = await page.evaluate((i) => {
      const tr = window.__turnrail;
      const rv = document.querySelector('[data-testid="rail-view"]').getBoundingClientRect();
      const f = tr.sample();
      let best = null;
      for (let y = f[i].y; y < rv.height; y += 4) {
        let run = null;
        for (let x = Math.ceil(f[i].x - f[i].e[0]); x <= f[i].x + f[i].e[1]; x++) {
          if (tr.at(x, y) === i) run = run ? { a: run.a, b: x } : { a: x, b: x };
          else run = null;
          if (run && (!best || run.b - run.a > best.b - best.a)) best = { ...run, y };
        }
      }
      return best ? { x: rv.left + (best.a + best.b) / 2, y: rv.top + best.y } : null;
    }, piece);
    if (!at) continue;
    await page.mouse.move(at.x, at.y, { steps: 6 });
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${out}/${theme}-${k++}.png`, clip });
    // Where the mouse was, for the sheet's marker.
    console.log(`${theme}-${k - 1} piece ${piece + 1} ${Math.round(at.x)} ${Math.round(at.y)}`);
  }
  await page.close();
}
await browser.close();
