// The performance budgets (§14) on the production build in installed Chrome.
//
// node perf.mjs <url> <out.json> [--cpu 4] [--dpr 3]
//   Moves, each driven with the browser's own mouse: a slow drag, a flick, a chevron step, opening
//   the piece, closing it, and an add that flies to the bag. One sampler records every animation
//   frame with the rail's position, the sheet's rise, the bag copy's time and the render counts;
//   a frame counts as moving when any of those moved since the frame before. For the moving
//   frames: intervals (p50, p95, worst), long animation frames of 50 ms or more that overlap them
//   (the browser's own entries), and React renders that happened in them (the render when a move
//   settles comes after its last moving frame, so it is not counted as during the move).
//   Then 4 s at rest, after every timer has run out: animation frames requested and DOM changes.
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Ramin/irinlayer/upfork-products/floodlit-showroom/node_modules/playwright-core');

const [url, out, ...rest] = process.argv.slice(2);
const opt = (k, d) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : d; };
const cpu = +opt('--cpu', '1');
const dpr = +opt('--dpr', '2');
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr });
await page.addInitScript(() => {
  window.__turnrailDebug = true;
  const raf = window.requestAnimationFrame.bind(window);
  window.__realRaf = raf;
  window.__rafs = 0;
  window.requestAnimationFrame = (cb) => { window.__rafs += 1; return raf(cb); };
  window.__laf = [];
  const keep = (list) => { for (const e of list.getEntries()) window.__laf.push({ t: e.startTime, d: e.duration }); };
  try { new PerformanceObserver(keep).observe({ type: 'long-animation-frame', buffered: true }); }
  catch { new PerformanceObserver(keep).observe({ type: 'longtask', buffered: true }); }
});
await page.goto(url, { waitUntil: 'networkidle', timeout: 180000 });
await page.waitForFunction(() => !!window.__turnrail, null, { timeout: 90000 });
await page.waitForTimeout(2000);
const cdp = await page.context().newCDPSession(page);
if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });

const hit = (name) => page.evaluate((name) => {
  for (const el of document.querySelectorAll(`[aria-label="${name}"],[aria-label^="${name},"]`)) {
    const r = el.getBoundingClientRect(); if (!r.width) continue;
    const x = r.x + r.width / 2, y = r.y + r.height / 2; const t = document.elementFromPoint(x, y);
    if (t && (t === el || el.contains(t))) return { x, y };
  }
  return null;
}, name);
const click = async (name) => { let p = null; for (let i = 0; i < 40 && !p; i++) { p = await hit(name); if (!p) await page.waitForTimeout(100); } if (!p) throw new Error(`nothing hittable: ${name}`); await page.mouse.click(p.x, p.y); };

const measure = async (name, act, settle = 1600) => {
  await page.evaluate(() => {
    const token = (window.__token = (window.__token || 0) + 1);
    window.__s = []; window.__lafFrom = window.__laf.length;
    const tr = window.__turnrail;
    const loop = () => {
      if (window.__token !== token) return;
      const d = tr.detail(); const r = tr.renders();
      window.__s.push({ t: performance.now(), p: tr.p(), rise: d.rise, bag: d.copy ? d.bag : -1, rt: r.turnrail, rs: r.slots });
      window.__realRaf(loop);
    };
    window.__realRaf(loop);
  });
  await act();
  await page.waitForTimeout(settle);
  const r = await page.evaluate(() => { window.__token += 1; return { s: window.__s, laf: window.__laf.slice(window.__lafFrom) }; });
  const s = r.s;
  const moving = [];
  for (let k = 1; k < s.length; k++) {
    const a = s[k - 1], b = s[k];
    if (Math.abs(b.p - a.p) > 1e-4 || Math.abs(b.rise - a.rise) > 1e-4 || (b.bag !== a.bag)) moving.push(k);
  }
  const dts = moving.map((k) => s[k].t - s[k - 1].t).sort((a, b) => a - b);
  const q = (x) => (dts.length ? Math.round(dts[Math.min(dts.length - 1, Math.floor(dts.length * x))] * 10) / 10 : null);
  const spans = moving.map((k) => [s[k - 1].t, s[k].t]);
  const long = r.laf.filter((e) => e.d >= 50 && spans.some(([a, b]) => e.t < b && e.t + e.d > a)).map((e) => Math.round(e.d));
  let rt = 0, rs = 0;
  for (const k of moving) { rt += s[k].rt - s[k - 1].rt; rs += s[k].rs - s[k - 1].rs; }
  const row = { name, moving: moving.length, p50: q(0.5), p95: q(0.95), worst: dts.length ? Math.round(dts[dts.length - 1] * 10) / 10 : null, over33: dts.filter((d) => d > 33).length, over50: long.length, longFrames: long, rendersWhileMoving: { turnrail: rt, slots: rs } };
  console.log(JSON.stringify(row));
  return row;
};

const drag = async (dx, ms, steps) => {
  await page.mouse.move(195, 300); await page.mouse.down();
  for (let k = 1; k <= steps; k++) { await page.mouse.move(195 + (dx * k) / steps, 300); await page.waitForTimeout(ms / steps); }
  await page.mouse.up();
};
const rows = [];
rows.push(await measure('slow drag (a turn by hand)', () => drag(-150, 1200, 60)));
rows.push(await measure('flick', () => drag(-180, 70, 5)));
rows.push(await measure('chevron step (a turn)', () => click('Next piece')));
// The polish brief's fourth move: a hard fling towards one end of the rail, then back.
rows.push(await measure('fling to the end', () => drag(-330, 80, 5)));
rows.push(await measure('fling back', () => drag(330, 80, 5)));
rows.push(await measure('open the piece (flight)', () => click('See the piece'), 1400));
rows.push(await measure('close it (flight back)', () => click('Back to the rail'), 1400));
await click('Medium');
await page.waitForTimeout(400);
const addLabel = await page.evaluate(() => [...document.querySelectorAll('[aria-label^="Add to bag"]')].map((e) => e.getAttribute('aria-label')).find(Boolean));
rows.push(await measure('add, flight to the bag', () => click(addLabel), 2200));
// At rest, once "View bag" (4 s) and every other timer have run out.
await page.waitForTimeout(5000);
const idle = await page.evaluate(() => new Promise((done) => {
  const r0 = window.__rafs; let n = 0;
  const mo = new MutationObserver((l) => { n += l.length; });
  mo.observe(document.body, { attributes: true, subtree: true, childList: true, characterData: true });
  setTimeout(() => { mo.disconnect(); done({ rafs: window.__rafs - r0, mutations: n }); }, 4000);
}));
console.log('idle', JSON.stringify(idle));
writeFileSync(out, JSON.stringify({ cpu, dpr, url, rows, idle }, null, 1));
await browser.close();
