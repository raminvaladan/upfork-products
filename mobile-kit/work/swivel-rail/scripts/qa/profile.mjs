// Where a move spends its time: a CPU profile of one move on the production build, summed by
// function (self time), with the source file and line. node profile.mjs <url> <drag|flick> [--cpu 1]
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Ramin/irinlayer/upfork-products/floodlit-showroom/node_modules/playwright-core');
const [url, move = 'drag', ...rest] = process.argv.slice(2);
const opt = (k, d) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : d; };
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
await page.goto(url, { waitUntil: 'networkidle', timeout: 180000 });
await page.waitForTimeout(3000);
const cdp = await page.context().newCDPSession(page);
const cpu = +opt('--cpu', '1');
if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
await cdp.send('Profiler.enable');
await cdp.send('Profiler.setSamplingInterval', { interval: 200 });
await cdp.send('Profiler.start');
const t0 = Date.now();
if (move === 'drag') {
  await page.mouse.move(195, 300); await page.mouse.down();
  for (let k = 1; k <= 60; k++) { await page.mouse.move(195 - (150 * k) / 60, 300); await page.waitForTimeout(20); }
  await page.mouse.up();
} else {
  await page.mouse.move(195, 300); await page.mouse.down();
  for (let k = 1; k <= 5; k++) { await page.mouse.move(195 - (180 * k) / 5, 300); await page.waitForTimeout(14); }
  await page.mouse.up();
}
await page.waitForTimeout(1200);
const { profile } = await cdp.send('Profiler.stop');
const wall = Date.now() - t0;
// Self time per node, from the samples and their time deltas.
const self = new Map();
const byId = new Map(profile.nodes.map((n) => [n.id, n]));
profile.samples.forEach((id, i) => { self.set(id, (self.get(id) || 0) + (profile.timeDeltas[i] || 0)); });
const sums = new Map();
for (const [id, us] of self) {
  const n = byId.get(id); const f = n.callFrame;
  const key = `${f.functionName || '(anonymous)'} ${f.url.split('/').pop().slice(0, 30)}:${f.lineNumber}:${f.columnNumber}`;
  sums.set(key, (sums.get(key) || 0) + us);
}
const total = [...sums.values()].reduce((a, b) => a + b, 0);
const top = [...sums.entries()].sort((a, b) => b[1] - a[1]).slice(0, 28);
console.log(`wall ${wall} ms, profiled ${Math.round(total / 1000)} ms`);
for (const [k, us] of top) console.log(`${(us / 1000).toFixed(1).padStart(7)} ms  ${k}`);
await browser.close();
