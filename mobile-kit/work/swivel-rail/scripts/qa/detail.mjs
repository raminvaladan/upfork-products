// Drives the detail with the browser's own mouse and keys, and records every animation frame of
// the flight: the copy (testid flyer), the hero (page-0), the piece's front on the rail (front-i),
// the sheet and its dim layer, with the component's own values (window.__turnrail.detail()).
//
// node detail.mjs <url> <out-prefix> <actions> [--scale 2] [--size 390x844]
//   actions, comma-separated:
//     click:<aria-label>   the one element with that label that is hittable at its centre
//     swipedown            drags the hero down 220 px over 320 ms and lets go
//     flick:-160           a quick drag on the rail, as drive.mjs
//     key:Escape           a key press
//     wait:ms, shot        a pause, a screenshot
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Ramin/irinlayer/upfork-products/floodlit-showroom/node_modules/playwright-core');

const [url, prefix, actionList, ...rest] = process.argv.slice(2);
const opt = (k, d) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : d; };
const scale = +opt('--scale', '2');
const [w, h] = opt('--size', '390x844').split('x').map(Number);
// --light records only the time and the component's own values: no DOM reads, so the frame times are
// the page's own (the full sampler's style reads cost a few ms a frame).
const light = rest.includes('--light');

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11', '--hide-scrollbars'] });
// --reduce asks the page for reduced motion (prefers-reduced-motion: reduce).
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale, reducedMotion: rest.includes('--reduce') ? 'reduce' : 'no-preference' });
await page.addInitScript(() => { window.__turnrailDebug = true; });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) errors.push(m.text()); });
page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
await page.goto(url, { waitUntil: 'networkidle', timeout: 120000 });
// Ready when the component has drawn (any language): its opt-in hook is there.
await page.waitForFunction(() => !!window.__turnrail, null, { timeout: 90000 });
await page.evaluate(async () => {
  await Promise.all([...document.images].map((i) => (i.complete && i.naturalWidth ? null : i.decode().catch(() => null))));
});
await page.waitForTimeout(600);

await page.evaluate((light) => {
  window.__samples = [];
  if (light) {
    const tick = () => {
      const tr = window.__turnrail;
      if (tr) window.__samples.push({ t: performance.now(), p: tr.p(), d: tr.detail() });
      if (window.__samples.length < 8000) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    return;
  }
  const q = (id) => document.querySelector(`[data-testid="${id}"]`);
  const seen = (el) => {
    if (!el) return 0;
    let o = 1;
    for (let e = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity;
    return o;
  };
  const box = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return [r.x, r.y, r.width, r.height];
  };
  // A picture: its source, whether its <img> has decoded, and the background the page paints.
  const pic = (el) => {
    if (!el) return null;
    const img = el.querySelector('img');
    const bg = [el, ...el.querySelectorAll('div')].map((d) => getComputedStyle(d).backgroundImage).find((v) => v && v !== 'none') || null;
    return { src: img ? img.getAttribute('src') : null, ok: !!(img && img.complete && img.naturalWidth), bg };
  };
  const tx = (el) => (el ? new DOMMatrix(getComputedStyle(el).transform).m41 : null);
  const tick = () => {
    const tr = window.__turnrail;
    if (tr) {
      const d = tr.detail();
      const i = d.hide >= 0 ? d.hide : Math.round(tr.p());
      const flyer = q('flyer');
      const hero = q('page-0');
      const front = q(`front-${i}`);
      const sheet = q('sheet-detail');
      window.__samples.push({
        t: performance.now(), p: tr.p(), swing: tr.swing(), d, i,
        flyer: flyer ? { r: box(flyer), o: seen(flyer) } : null,
        hero: hero ? { r: box(hero), o: seen(hero) } : null,
        front: front ? { r: box(front), o: seen(front) } : null,
        sheet: sheet ? { r: box(sheet), o: seen(sheet) } : null,
        dim: seen(q('sheet-detail-dim')),
        heroPic: pic(hero),
        reveal: tx(q('reveal-clip')),
        railI: Math.round(tr.p()),
        railPic: pic(q(`front-${Math.round(tr.p())}`)),
        wipe: tx(q(`wipe-${Math.round(tr.p())}`)),
        copy: (() => { const el = q('bag-copy'); return el ? { r: box(el), o: seen(el) } : null; })(),
        bags: [...document.querySelectorAll('[aria-label^="Bag"]')].map((el) => ({ r: box(el), o: seen(el), label: el.getAttribute('aria-label') })),
        pill: [...document.querySelectorAll('[aria-label="View bag"]')].filter((el) => seen(el) > 0.5).length,
      });
    }
    if (window.__samples.length < 8000) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}, light);

const hittable = (label) => page.evaluate((name) => {
  // By its label, or a control whose own text is the label (links and buttons named by their words).
  const byText = [...document.querySelectorAll('[role="button"],[role="link"],[role="radio"],[role="tab"],button,a')].filter((el) => (el.innerText || '').trim() === name);
  for (const el of [...document.querySelectorAll(`[aria-label="${name}"]`), ...byText]) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const x = r.x + r.width / 2;
    const y = r.y + r.height / 2;
    const top = document.elementFromPoint(x, y);
    if (top && (top === el || el.contains(top))) return { x, y };
  }
  return null;
}, label);

const marks = [];
let shot = 0;
// A label with a comma in it is written with \, ("click:Bag\, 2 items").
for (const a of actionList.split(/(?<!\\),/).map((x) => x.replace(/\\,/g, ','))) {
  const [kind, ...args] = a.split(':');
  const at = await page.evaluate(() => performance.now());
  marks.push({ a, t: at });
  if (kind === 'click') {
    const xy = await hittable(args.join(':'));
    if (!xy) { errors.push(`nothing hittable labelled ${args.join(':')}`); continue; }
    await page.mouse.click(xy.x, xy.y);
  } else if (kind === 'swipedown') {
    const r = await page.evaluate(() => { const el = document.querySelector('[data-testid="page-0"]'); const b = el.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; });
    await page.mouse.move(r.x, r.y);
    await page.mouse.down();
    for (let k = 1; k <= 16; k++) { await page.mouse.move(r.x, r.y + (220 * k) / 16); await page.waitForTimeout(20); }
    await page.mouse.up();
  } else if (kind === 'swipeup') {
    // Up across the buying card, from its name.
    const r = await page.evaluate(() => { const el = [...document.querySelectorAll('[data-testid^="card-"]')].find((c) => +getComputedStyle(c).opacity > 0.5); const b = el.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + 90 }; });
    await page.mouse.move(r.x, r.y);
    await page.mouse.down();
    for (let k = 1; k <= 10; k++) { await page.mouse.move(r.x, r.y - (140 * k) / 10); await page.waitForTimeout(16); }
    await page.mouse.up();
  } else if (kind === 'clicknth') {
    // The n-th hittable element with that label, top to bottom (bag lines share their labels).
    const xy = await page.evaluate(([name, n]) => {
      const hits = [];
      for (const el of document.querySelectorAll(`[aria-label="${name}"],[role="button"]`)) {
        if (el.getAttribute('aria-label') !== name && (el.innerText || '').trim() !== name) continue;
        const r = el.getBoundingClientRect();
        if (!r.width) continue;
        const x = r.x + r.width / 2, y = r.y + r.height / 2;
        const top = document.elementFromPoint(x, y);
        if (top && (top === el || el.contains(top))) hits.push({ x, y });
      }
      hits.sort((a, b) => a.y - b.y);
      return hits[n] ?? null;
    }, [args[0], +args[1]]);
    if (!xy) { errors.push(`no ${args[1]}th hittable ${args[0]}`); continue; }
    await page.mouse.click(xy.x, xy.y);
  } else if (kind === 'pullsheet') {
    // Down from the top of the sheet named (its handle and head), by 160 pt.
    const r = await page.evaluate((id) => { const b = document.querySelector(`[data-testid="${id}"]`).getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + 30 }; }, args[0]);
    await page.mouse.move(r.x, r.y); await page.mouse.down();
    for (let k = 1; k <= 12; k++) { await page.mouse.move(r.x, r.y + (160 * k) / 12); await page.waitForTimeout(18); }
    await page.mouse.up();
  } else if (kind === 'dblhero') {
    const r = await page.evaluate(() => { const el = document.querySelector('[data-testid="page-0"]'); const b = el.getBoundingClientRect(); return { x: b.x + b.width * 0.5, y: b.y + b.height * 0.3 }; });
    await page.mouse.dblclick(r.x, r.y);
  } else if (kind === 'flick') {
    const x0 = w / 2; const y0 = Math.round(h * 0.33); const dx = +args[0];
    await page.mouse.move(x0, y0); await page.mouse.down();
    for (let k = 1; k <= 5; k++) { await page.mouse.move(x0 + (dx * k) / 5, y0); await page.waitForTimeout(14); }
    await page.mouse.up();
  } else if (kind === 'key') {
    await page.keyboard.press(args[0]);
  } else if (kind === 'wait') {
    await page.waitForTimeout(+args[0]);
  } else if (kind === 'shot') {
    await page.screenshot({ path: `${prefix}-${String(shot++).padStart(2, '0')}.png` });
  }
}
await page.waitForTimeout(1200);
const samples = await page.evaluate(() => window.__samples);
writeFileSync(`${prefix}-samples.json`, JSON.stringify({ marks, samples }));
await page.screenshot({ path: `${prefix}-end.png` });
console.log(JSON.stringify({ samples: samples.length, errors: errors.slice(0, 8) }));
await browser.close();
