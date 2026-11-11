// Drives the rail with the browser's own mouse (L-C32K: synthetic events cannot drive Gesture
// Handler) and records what happens.
//
// node drive.mjs <url> <out-prefix> <actions> [--scale 2] [--film] [--size 390x844]
//   actions, comma-separated: drag:-120 (px, over 300 ms), slow:-120 (over 1200 ms), flick:-160 (px, over 70 ms, released
//   moving), tap:x:y (at a point), wait:ms, chevron:next|prev, shot (a screenshot now)
// --film records the screen as a filmstrip through the Chrome DevTools screencast (each frame as
// it is painted, at about 30-60 per second) into <out-prefix>-film/NNN.jpg, and writes frames.json
// with each frame's time and, per piece, its root's transform (from data-testid), so the hooks,
// overlaps and turns can be checked frame by frame.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Ramin/irinlayer/upfork-products/floodlit-showroom/node_modules/playwright-core');

const [url, prefix, actionList, ...rest] = process.argv.slice(2);
const opt = (k, d) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : d; };
const scale = +opt('--scale', '2');
const [w, h] = opt('--size', '390x844').split('x').map(Number);
const film = rest.includes('--film');

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11', '--hide-scrollbars'] });
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: scale });
await page.addInitScript(() => { window.__turnrailDebug = true; });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(url, { waitUntil: 'networkidle', timeout: 120000 });
// The component's own debug hook, not an English label: the Persian store has none.
await page.waitForFunction(() => !!window.__turnrail, null, { timeout: 60000 });
await page.evaluate(async () => {
  await Promise.all([...document.images].map((i) => (i.complete && i.naturalWidth ? null : i.decode().catch(() => null))));
});
await page.waitForTimeout(600);

let frames = [];
let cdp = null;
const filmDir = `${prefix}-film`;
if (film) {
  mkdirSync(filmDir, { recursive: true });
  cdp = await page.context().newCDPSession(page);
  cdp.on('Page.screencastFrame', async (f) => {
    frames.push({ data: f.data, t: f.metadata.timestamp });
    await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, everyNthFrame: 1 });
}
// Every animation frame: the rail's own frames (hooks, angles, reaches), the swing, and each tag's
// box and opacity on screen.
await page.evaluate(() => {
  window.__samples = [];
  // Once: the words above and under the rail (heading, hint) and the card's top, for tags_check.py.
  window.__fixed = null;
  const tick = () => {
    const tr = window.__turnrail;
    if (tr && !window.__fixed) {
      const screen = document.querySelector('[data-testid="rail-screen"]');
      const texts = screen ? [...screen.querySelectorAll('[dir="auto"]')].filter((e) => !e.closest('[data-testid^="tag-"]') && !e.closest('[data-testid^="card-"]') && e.textContent.trim()).map((e) => { const r = e.getBoundingClientRect(); return { text: e.textContent.trim().slice(0, 20), x: r.x, y: r.y, w: r.width, h: r.height }; }).filter((r) => r.w > 0) : [];
      const card = [...document.querySelectorAll('[data-testid^="card-"]')].find((c) => +getComputedStyle(c).opacity > 0.99);
      window.__fixed = { texts, cardTop: card ? card.getBoundingClientRect().top : null };
    }
    if (tr) {
      const tags = [...document.querySelectorAll('[data-testid^="tag-"]')].map((el) => {
        const r = el.getBoundingClientRect();
        let o = 1;
        for (let e = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity;
        return { i: +el.dataset.testid.slice(4), x: r.x, y: r.y, w: r.width, h: r.height, o };
      });
      const roots = [...document.querySelectorAll('[data-testid^="piece-"]')].map((el) => ({ i: +el.dataset.testid.slice(6), tf: getComputedStyle(el).transform }));
      const cards = [...document.querySelectorAll('[data-testid^="card-"]')].map((el) => ({ k: +el.dataset.testid.slice(5), o: +getComputedStyle(el).opacity }));
      window.__samples.push({ t: performance.now(), p: tr.p(), swing: tr.swing(), active: tr.swingActive(), frames: tr.sample(), tags, roots, cards });
    }
    if (window.__samples.length < 6000) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});
const meta = await page.evaluate(() => ({ shape: window.__turnrail?.shape, drop: window.__turnrail?.drop }));

const box = { x: w / 2, y: Math.round(h * 0.33) };
let shot = 0;
for (const a of actionList.split(',')) {
  const [kind, ...args] = a.split(':');
  if (kind === 'drag' || kind === 'flick' || kind === 'slow') {
    const dx = +args[0];
    const steps = kind === 'drag' ? 18 : kind === 'slow' ? 60 : 5;
    const dur = kind === 'drag' ? 300 : kind === 'slow' ? 1200 : 70;
    await page.mouse.move(box.x, box.y);
    await page.mouse.down();
    for (let i = 1; i <= steps; i++) {
      await page.mouse.move(box.x + (dx * i) / steps, box.y);
      await page.waitForTimeout(dur / steps);
    }
    await page.mouse.up();
  } else if (kind === 'tap') {
    await page.mouse.click(+args[0], +args[1]);
  } else if (kind === 'wait') {
    await page.waitForTimeout(+args[0]);
  } else if (kind === 'chevron') {
    // The live card's chevron: the others are mounted but hidden (opacity 0, no pointer events).
    const at = await page.evaluate((name) => {
      const live = [...document.querySelectorAll(`[aria-label="${name}"]`)].find((el) => {
        for (let e = el; e; e = e.parentElement) {
          const cs = getComputedStyle(e);
          if (+cs.opacity < 0.5 || cs.pointerEvents === 'none') return false;
        }
        return true;
      });
      if (!live) return null;
      const r = live.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    }, args[0] === 'next' ? 'Next piece' : 'Previous piece');
    if (at) await page.mouse.click(at.x, at.y);
  } else if (kind === 'shot') {
    await page.screenshot({ path: `${prefix}-${String(shot++).padStart(2, '0')}.png` });
  }
}
await page.waitForTimeout(1500);
const samples = await page.evaluate(() => window.__samples);
const fixed = await page.evaluate(() => window.__fixed);
if (cdp) {
  await cdp.send('Page.stopScreencast').catch(() => {});
  frames.forEach((f, i) => writeFileSync(`${filmDir}/${String(i).padStart(3, '0')}.jpg`, Buffer.from(f.data, 'base64')));
  writeFileSync(`${filmDir}/frames.json`, JSON.stringify(frames.map((f) => f.t)));
}
writeFileSync(`${prefix}-samples.json`, JSON.stringify({ meta, samples, fixed }));
await page.screenshot({ path: `${prefix}-end.png` });
console.log(JSON.stringify({ frames: frames.length, samples: samples.length, errors: errors.slice(0, 8) }));
await browser.close();
