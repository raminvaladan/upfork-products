// P1's still pictures: the store demo in each state, size, scheme and density, in installed Chrome.
// Clicks go through the real controls by their accessible names (React Native Web passes
// accessibilityLabel and accessibilityRole through as ARIA), with Playwright's own mouse:
// synthetic events cannot drive Gesture Handler (L-C32K).
//
// node stills.mjs [--only state,size,scheme,scale] [--out dir]
//   states: rail, detail, guide, bag2, bagEmpty
//   sizes: 390x844, 320x568, 844x390 (landscape), 820x1180 (tablet)
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Ramin/irinlayer/upfork-products/floodlit-showroom/node_modules/playwright-core');

const args = process.argv.slice(2);
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : null; };
const out = opt('--out') ?? 'review/p1/stills';
mkdirSync(out, { recursive: true });
const only = (opt('--only') ?? '').split(',').filter(Boolean);
const STATES = ['rail', 'detail', 'guide', 'bag2', 'bagEmpty'];
const SIZES = [[390, 844], [320, 568], [844, 390], [820, 1180]];
const SCHEMES = ['light', 'dark'];
const SCALES = [2, 3];
const pick = (list, key) => list.filter((x) => !only.length || only.some((o) => o === String(key(x))) || !list.some((y) => only.includes(String(key(y)))));

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11', '--hide-scrollbars'] });

async function settle(page) {
  await page.evaluate(async () => {
    await Promise.all([...document.images].map((i) => (i.complete && i.naturalWidth ? null : i.decode().catch(() => null))));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  });
  await page.waitForTimeout(350);
}
const button = (page, name) => page.getByRole('button', { name, exact: true }).first();
const radio = (page, name) => page.getByRole('radio', { name: new RegExp(`^${name}(,|$)`) }).first();
// Inside a sheet the card's own controls are still in the page, under the dim layer: take the sheet's (the last).
const radioInSheet = (page, name) => page.getByRole('radio', { name: new RegExp(`^${name}(,|$)`) }).last();
const buttonInSheet = (page, name) => page.getByRole('button', { name, exact: true }).last();

async function addOne(page, size) {
  await radio(page, size).click();
  await button(page, /^Add to bag/).click();
  await page.getByText('In your bag', { exact: true }).first().waitFor({ timeout: 8000 });
}

const results = [];
for (const [w, h] of pick(SIZES, (s) => `${s[0]}x${s[1]}`)) {
  for (const scheme of pick(SCHEMES, (s) => s)) {
    for (const scale of pick(SCALES, (s) => s)) {
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url().slice(0, 120)}`); });
      for (const state of pick(STATES, (s) => s)) {
        await page.goto(`http://localhost:4800/?demo=swivel-rail/store&embed=1&chrome=0&theme=${scheme}`, { waitUntil: 'networkidle', timeout: 120000 });
        await page.getByText('See the piece', { exact: true }).first().waitFor({ timeout: 60000 });
        await page.waitForTimeout(500); // the display font
        if (state === 'detail' || state === 'guide') {
          await button(page, 'See the piece').click();
          await page.getByText('Details', { exact: true }).first().waitFor({ timeout: 8000 });
          if (state === 'guide') {
            await radioInSheet(page, 'M').click();
            await buttonInSheet(page, 'Size guide').click();
            await page.getByText(/· cm$/).first().waitFor({ timeout: 8000 });
          }
        } else if (state === 'bag2') {
          await addOne(page, 'M');
          await button(page, 'Next piece').click();
          await page.waitForTimeout(300);
          await addOne(page, 'L');
          await button(page, /^Bag, /).click();
          await page.getByText('Checkout', { exact: true }).first().waitFor({ timeout: 8000 });
        } else if (state === 'bagEmpty') {
          await button(page, /^Bag, /).click();
          await page.getByText('Nothing in your bag yet.', { exact: true }).first().waitFor({ timeout: 8000 });
        }
        await settle(page);
        const file = `${out}/${state}-${w}x${h}-${scheme}@${scale}x.png`;
        await page.screenshot({ path: file });
        results.push(file);
      }
      if (errors.length) console.log('errors', w, h, scheme, scale, errors.slice(0, 5));
      await page.close();
    }
  }
}
await browser.close();
console.log(JSON.stringify({ count: results.length, out }));
