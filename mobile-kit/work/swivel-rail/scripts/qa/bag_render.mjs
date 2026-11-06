// A filmstrip of the flight to the bag: a real add starts the copy's flight, the page's opt-in hook
// then holds it at 24 moments from 0 to 1 (setBag), and each is photographed. The flight is a
// function of that one time, so each picture is that moment exactly (real-time screenshots take
// over 200 ms each and caught 3 or 4 frames).
//
// node bag_render.mjs <url> <out.png> [rail|detail] [--scale 2]
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Ramin/irinlayer/upfork-products/floodlit-showroom/node_modules/playwright-core');

const [url, out, from = 'rail', ...rest] = process.argv.slice(2);
const opt = (k, d) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : d; };
const scale = +opt('--scale', '2');
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11', '--hide-scrollbars'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: scale });
await page.addInitScript(() => { window.__turnrailDebug = true; });
await page.goto(url, { waitUntil: 'networkidle', timeout: 120000 });
await page.getByText('See the piece', { exact: true }).first().waitFor({ timeout: 60000 });
await page.waitForTimeout(800);
const hit = (name) => page.evaluate((name) => {
  for (const el of document.querySelectorAll(`[aria-label="${name}"],[aria-label^="${name},"]`)) {
    const r = el.getBoundingClientRect();
    if (!r.width) continue;
    const x = r.x + r.width / 2, y = r.y + r.height / 2;
    const top = document.elementFromPoint(x, y);
    if (top && (top === el || el.contains(top))) return { x, y };
  }
  return null;
}, name);
const click = async (n) => {
  let p = null;
  for (let i = 0; i < 40 && !p; i++) { p = await hit(n); if (!p) await page.waitForTimeout(100); }
  if (!p) throw new Error(`nothing hittable: ${n}`);
  await page.mouse.click(p.x, p.y);
};
if (from === 'detail') { await click('See the piece'); await page.waitForTimeout(1300); }
await click('M');
await page.waitForTimeout(300);
await click('Add to bag · €98');
await page.waitForFunction(() => { const el = document.querySelector('[data-testid="bag-copy"]'); return el && +getComputedStyle(el).opacity > 0.5; }, null, { timeout: 5000, polling: 'raf' });
await page.evaluate(() => window.__turnrail.setBag(0));
const frame = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
const shots = [];
for (let i = 0; i < 24; i++) {
  const t = i / 23;
  await page.evaluate((t) => window.__turnrail.setBag(t), t);
  await frame();
  const buf = await page.screenshot({ clip: { x: 0, y: 0, width: 390, height: from === 'detail' ? 560 : 780 } });
  shots.push({ t, buf: buf.toString('base64') });
}
const sheet = await page.evaluate(async (shots) => {
  const imgs = await Promise.all(shots.map((s) => new Promise((r) => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s.buf; })));
  const tw = Math.round(imgs[0].width / 4), th = Math.round(imgs[0].height / 4), cols = 8, gap = 6, lab = 20;
  const c = document.createElement('canvas');
  c.width = cols * (tw + gap); c.height = Math.ceil(imgs.length / cols) * (th + gap + lab);
  const g = c.getContext('2d');
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height);
  imgs.forEach((im, i) => {
    const x = (i % cols) * (tw + gap), y = Math.floor(i / cols) * (th + gap + lab);
    g.drawImage(im, x, y + lab, tw, th);
    g.fillStyle = '#222'; g.font = '12px system-ui';
    g.fillText(`${i + 1}  ${Math.round(shots[i].t * 640)} ms`, x + 2, y + 14);
  });
  return c.toDataURL('image/png').split(',')[1];
}, shots);
writeFileSync(out, Buffer.from(sheet, 'base64'));
console.log(JSON.stringify({ frames: shots.length }));
await browser.close();
