// What the browser does during a move: a Chrome trace of one move, its renderer main-thread work
// summed by kind (style, layout, paint, compositing, script). node trace.mjs <url> <drag|flick>
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Ramin/irinlayer/upfork-products/floodlit-showroom/node_modules/playwright-core');
const [url, move = 'drag', ...rest] = process.argv.slice(2);
const cpu = rest.includes('--cpu') ? +rest[rest.indexOf('--cpu') + 1] : 1;
const dpr = rest.includes('--dpr') ? +rest[rest.indexOf('--dpr') + 1] : 2;
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: dpr });
await page.goto(url, { waitUntil: 'networkidle', timeout: 180000 });
await page.waitForTimeout(3000);
if (cpu > 1) await (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: cpu });
await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink', 'cc'] });
if (move === 'open') {
  const at = await page.evaluate(() => { for (const el of document.querySelectorAll('[aria-label="See the piece"]')) { const r = el.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2; const t = document.elementFromPoint(x, y); if (t && (t === el || el.contains(t))) return { x, y }; } return null; });
  await page.mouse.click(at.x, at.y);
} else if (move === 'drag') {
  await page.mouse.move(195, 300); await page.mouse.down();
  for (let k = 1; k <= 60; k++) { await page.mouse.move(195 - (150 * k) / 60, 300); await page.waitForTimeout(20); }
  await page.mouse.up();
} else {
  await page.mouse.move(195, 300); await page.mouse.down();
  for (let k = 1; k <= 5; k++) { await page.mouse.move(195 - (180 * k) / 5, 300); await page.waitForTimeout(14); }
  await page.mouse.up();
}
await page.waitForTimeout(1200);
const buf = await browser.stopTracing();
const events = JSON.parse(buf.toString()).traceEvents;
// The renderer main thread: the thread with the most "UpdateLayoutTree" or "FunctionCall" events.
const count = new Map();
for (const e of events) if (e.name === 'FunctionCall' || e.name === 'UpdateLayoutTree' || e.name === 'Paint') count.set(`${e.pid}:${e.tid}`, (count.get(`${e.pid}:${e.tid}`) || 0) + 1);
const main = [...count.entries()].sort((a, b) => b[1] - a[1])[0][0];
const sums = new Map(); const n = new Map();
for (const e of events) {
  if (`${e.pid}:${e.tid}` !== main || e.ph !== 'X' || !e.dur) continue;
  sums.set(e.name, (sums.get(e.name) || 0) + e.dur); n.set(e.name, (n.get(e.name) || 0) + 1);
}
const top = [...sums.entries()].sort((a, b) => b[1] - a[1]).slice(0, 22);
// The longest frames, and what took the time inside each.
const frames = events.filter((e) => `${e.pid}:${e.tid}` === main && e.ph === 'X' && e.name === 'RunTask' && e.dur > 40000).sort((a, b) => b.dur - a.dur).slice(0, 3);
for (const f of frames) {
  const inside = events.filter((e) => `${e.pid}:${e.tid}` === main && e.ph === 'X' && e.ts >= f.ts && e.ts + (e.dur || 0) <= f.ts + f.dur && e.dur > 3000 && e.name !== 'RunTask');
  const by = new Map(); for (const e of inside) by.set(e.name, Math.max(by.get(e.name) || 0, e.dur));
  console.log(`long task ${(f.dur / 1000).toFixed(1)} ms:`, [...by.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} ${(v / 1000).toFixed(1)}`).join(' | '));
}
for (const [k, us] of top) console.log(`${(us / 1000).toFixed(1).padStart(8)} ms  ${String(n.get(k)).padStart(5)}x  ${k}`);
// Elements per style recalculation, if the trace says.
const ult = events.filter((e) => `${e.pid}:${e.tid}` === main && e.name === 'UpdateLayoutTree' && e.args && e.args.elementCount != null);
if (ult.length) console.log('UpdateLayoutTree elements: median', ult.map((e) => e.args.elementCount).sort((a, b) => a - b)[Math.floor(ult.length / 2)], 'max', Math.max(...ult.map((e) => e.args.elementCount)));
await browser.close();
