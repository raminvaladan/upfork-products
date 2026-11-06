// Screen readers and the keyboard on the web (§12): the rail's role, name and spoken value; arrow
// keys move it, Enter opens the piece and Esc closes it; focus moves into the sheet and back to
// the rail; sizes are spoken in words; and no control lacks a name.
//
// node a11y.mjs <url>
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Ramin/irinlayer/upfork-products/floodlit-showroom/node_modules/playwright-core');

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
await page.addInitScript(() => { window.__turnrailDebug = true; });
await page.goto(process.argv[2], { waitUntil: 'networkidle', timeout: 180000 });
await page.waitForFunction(() => !!window.__turnrail, null, { timeout: 90000 });
await page.waitForTimeout(1500);
const out = {};
const rail = () => page.evaluate(() => {
  const el = document.querySelector('[aria-label="Garment rail"]');
  return el ? { role: el.getAttribute('role'), value: el.getAttribute('aria-valuetext'), tab: el.tabIndex } : null;
});
out.rail = await rail();
// Unnamed controls: buttons, radios, switches, sliders with neither a label nor words.
out.unnamed = await page.evaluate(() => [...document.querySelectorAll('[role="button"],[role="radio"],[role="switch"],[role="slider"],[role="tab"],button')]
  .filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && !(el.getAttribute('aria-label') || '').trim() && !(el.innerText || '').trim(); })
  .map((el) => el.outerHTML.slice(0, 120)));
out.sizes = await page.evaluate(() => [...document.querySelectorAll('[role="radio"]')].map((el) => el.getAttribute('aria-label')).filter((l) => /small|medium|large/i.test(l || '')).slice(0, 6));
// The keyboard: focus the rail, step right twice, then open with Enter.
await page.focus('[aria-label="Garment rail"]');
const p0 = await page.evaluate(() => window.__turnrail.p());
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(900);
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(1100);
const p1 = await page.evaluate(() => Math.round(window.__turnrail.p()));
out.keys = { from: p0, afterTwoRights: p1, value: (await rail()).value };
await page.keyboard.press('Enter');
await page.waitForTimeout(1400);
out.open = await page.evaluate(() => {
  const a = document.activeElement;
  const modal = document.querySelector('[aria-modal="true"]');
  return { focused: a && (a.getAttribute('aria-label') || a.tagName), modal: !!modal, rise: window.__turnrail.detail().rise };
});
await page.keyboard.press('Escape');
await page.waitForTimeout(1200);
out.close = await page.evaluate(() => ({ focused: document.activeElement && (document.activeElement.getAttribute('aria-label') || document.activeElement.tagName), rise: window.__turnrail.detail().rise }));
// The bag: open it from its button, focus moves in; Esc closes it, focus returns to the button.
const bagAt = await page.evaluate(() => { const b = [...document.querySelectorAll('[aria-label^="Bag"]')].find((x) => x.getBoundingClientRect().y < 60); const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
await page.mouse.click(bagAt.x, bagAt.y);
await page.waitForTimeout(900);
out.bagOpen = await page.evaluate(() => document.activeElement && (document.activeElement.getAttribute('aria-label') || document.activeElement.tagName));
await page.keyboard.press('Escape');
await page.waitForTimeout(900);
out.bagClose = await page.evaluate(() => document.activeElement && (document.activeElement.getAttribute('aria-label') || document.activeElement.tagName));
console.log(JSON.stringify(out, null, 1));
await browser.close();
