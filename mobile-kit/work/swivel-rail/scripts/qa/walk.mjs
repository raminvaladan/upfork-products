// Walks every piece by tapping the card's own arrows, as a finger does, and at every stop checks that
// each control of the card shown takes its own tap: the element under its centre is that control (or
// inside it), never a hidden card's. The arrows, "See the piece", the sizes, the colours, the pill,
// and the bag button. Back to the first piece, forward to the last, back to the first; light and dark.
//
// node walk.mjs <store url> [--out walk.json]
//
// Written after a hidden card's disabled arrow took every tap from 11/14 on (LESSONS 66).
import { writeFileSync } from 'node:fs';
import puppeteer from 'file:///C:/Ramin/irinlayer/irinlayer/builder/node_modules/puppeteer-core/lib/puppeteer/puppeteer-core.js';

const [base, ...rest] = process.argv.slice(2);
const out = rest.includes('--out') ? rest[rest.indexOf('--out') + 1] : null;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const browser = await puppeteer.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const report = [];
let failures = 0;
try {
  for (const theme of ['light', 'dark']) {
    const page = await browser.newPage();
    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true });
    const url = new URL(base);
    url.searchParams.set('theme', theme);
    url.searchParams.set('embed', '1');
    // The kit's own chips ("‹ Demos", the theme) float over the store's top bar and its bag button;
    // UpFork's preview has none.
    url.searchParams.set('chrome', '0');
    await page.goto(url.href, { waitUntil: 'networkidle0', timeout: 90_000 });
    await sleep(2500);
    // The card shown, its counter, and every control in it with the element its centre hits.
    const look = () =>
      page.evaluate(() => {
        const cards = [...document.querySelectorAll('[data-testid^="card-"]')];
        const shown = cards.filter((c) => +getComputedStyle(c).opacity > 0.99);
        const card = shown[0];
        const counter = card ? [...card.querySelectorAll('div')].map((d) => d.textContent.trim()).find((t) => /^\d+ \/ \d+$/.test(t)) : null;
        const hits = (root, sel) =>
          [...root.querySelectorAll(sel)]
            .map((el) => {
              const r = el.getBoundingClientRect();
              if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > innerHeight) return null;
              // A control on its way out takes no taps on purpose ("View bag" fading from the button).
              if (getComputedStyle(el).pointerEvents === 'none') return null;
              const x = r.left + r.width / 2, y = r.top + r.height / 2;
              const top = document.elementFromPoint(x, y);
              const own = !!top && (top === el || el.contains(top));
              const thief = own ? null : top?.closest('[data-testid^="card-"]')?.dataset.testid ?? top?.tagName.toLowerCase();
              return { name: el.getAttribute('aria-label') ?? el.textContent.trim().slice(0, 24), x: Math.round(x), y: Math.round(y), own, thief };
            })
            .filter(Boolean);
        const controls = card ? hits(card, 'button,[role="button"],[role="radio"],[role="switch"]') : [];
        const bag = hits(document, '[aria-label^="Bag"]').filter((b) => !b.name.includes('·'));
        return { card: card?.dataset.testid, shownCount: shown.length, counter, controls, bag };
      });
    const tapArrow = async (label) => {
      const s = await look();
      const a = s.controls.find((c) => c.name === label);
      if (!a) return false;
      await page.touchscreen.tap(a.x, a.y);
      await sleep(1400);
      return true;
    };
    const stop = async (want, leg) => {
      const s = await look();
      const bad = [...s.controls, ...s.bag].filter((c) => !c.own);
      const ok = s.counter === `${want} / 14` && s.shownCount === 1 && bad.length === 0 && s.controls.length >= 5;
      if (!ok) failures++;
      report.push({ theme, leg, want, got: s.counter, card: s.card, shown: s.shownCount, controls: s.controls.length, bad });
      console.log(`${theme} ${leg} ${want}/14: ${ok ? 'ok' : 'FAIL'} (counter ${s.counter}, ${s.controls.length} controls${bad.length ? `, taken: ${bad.map((b) => `${b.name} -> ${b.thief}`).join('; ')}` : ''})`);
      return ok;
    };
    let at = 4;
    await stop(at, 'start');
    for (; at > 1; ) { await tapArrow('Previous piece'); at--; await stop(at, 'back'); }
    for (; at < 14; ) { await tapArrow('Next piece'); at++; await stop(at, 'forward'); }
    for (; at > 1; ) { await tapArrow('Previous piece'); at--; await stop(at, 'back'); }
    // Then a size, an add, the bag opened from the pill and closed: a closing sheet's disabled "−"
    // must take no tap from the card under it either.
    const tapNamed = async (prefix, wait = 900) => {
      const p = await page.evaluate((prefix) => {
        const el = [...document.querySelectorAll('[aria-label]')].find((e) => e.getAttribute('aria-label').startsWith(prefix) && e.getBoundingClientRect().width > 0 && document.elementFromPoint(e.getBoundingClientRect().left + e.getBoundingClientRect().width / 2, e.getBoundingClientRect().top + e.getBoundingClientRect().height / 2)?.closest('[aria-label]') === e);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }, prefix);
      if (!p) throw new Error(`nothing to tap named ${prefix}`);
      await page.touchscreen.tap(p.x, p.y);
      await sleep(wait);
    };
    await tapNamed('Medium', 500);
    await tapNamed('Add to bag', 2000);
    await tapNamed('View bag', 1200);
    await tapNamed('Close', 1500);
    await stop(1, 'after the bag');
    await page.close();
  }
} finally {
  await browser.close();
}
if (out) writeFileSync(out, JSON.stringify(report, null, 1));
const stops = report.length;
console.log(`${stops - failures} of ${stops} stops ok`);
process.exit(failures ? 1 : 0);
