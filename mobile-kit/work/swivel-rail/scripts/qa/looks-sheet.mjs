// The still sheet of the three looks: each in light and dark, the rail at rest and the detail open,
// at 390 × 844 @2x, in installed Chrome. Six columns (a, b, c × light, dark), two rows.
//
// node looks-sheet.mjs <base url, e.g. http://127.0.0.1:4819> <out.png> [--looks a,b,c] [--state rail|detail|both]
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Ramin/irinlayer/upfork-products/floodlit-showroom/node_modules/playwright-core');

const [base, out, ...rest] = process.argv.slice(2);
const looks = (rest.includes('--looks') ? rest[rest.indexOf('--looks') + 1] : 'a,b,c').split(',');
const state = rest.includes('--state') ? rest[rest.indexOf('--state') + 1] : 'both';
const dir = join(dirname(out), 'looks');
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11', '--hide-scrollbars'] });
const shots = [];
try {
  for (const look of looks) {
    for (const theme of ['light', 'dark']) {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
      await page.goto(`${base}/?demo=swivel-rail%2Fstore&chrome=0&embed=1&theme=${theme}&look=${look}`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(1800);
      if (state !== 'detail') {
        const f = join(dir, `${look}-${theme}-rail.png`);
        await page.screenshot({ path: f });
        shots.push(f);
      }
      if (state !== 'rail') {
        // The card shown, not the first in the page: the hidden cards come first, and are inert.
        const at = await page.evaluate(() => {
          const card = [...document.querySelectorAll('[data-testid^="card-"]')].find((c) => +getComputedStyle(c).opacity > 0.99);
          const r = card.querySelector('[aria-label="See the piece"]').getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        });
        await page.mouse.click(at.x, at.y);
        await page.waitForTimeout(1400);
        const f = join(dir, `${look}-${theme}-detail.png`);
        await page.screenshot({ path: f });
        shots.push(f);
      }
      await page.close();
    }
  }
} finally {
  await browser.close();
}
// One sheet, labelled, by the Python next to this script.
execFileSync('python', ['-I', join(dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')), 'looks_sheet.py'), out, ...shots], { stdio: 'inherit' });
