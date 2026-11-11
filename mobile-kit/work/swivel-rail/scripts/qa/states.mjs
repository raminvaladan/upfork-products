// The controls' states as stills, for one look in light and dark: at rest, a size chosen, the button
// pressed, a keyboard focus ring, a disabled arrow with a sold-out size (the first piece), and the
// add confirmed on the button. Crops of the card under the rail at 390 × 844 @2x, in one sheet.
//
// node states.mjs <base url> <look a|b|c> <out.png>
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Ramin/irinlayer/upfork-products/floodlit-showroom/node_modules/playwright-core');

const [base, look, out] = process.argv.slice(2);
const dir = join(dirname(out), `states-${look}`);
mkdirSync(dir, { recursive: true });
const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11', '--hide-scrollbars'] });
const files = [];
// The control in the card shown, by its accessible name's start.
const centre = (page, name) => page.evaluate((name) => {
  const card = [...document.querySelectorAll('[data-testid^="card-"]')].find((c) => +getComputedStyle(c).opacity > 0.99);
  const el = [...card.querySelectorAll('[aria-label]')].find((e) => e.getAttribute('aria-label').startsWith(name));
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}, name);
try {
  for (const theme of ['light', 'dark']) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
    await page.goto(`${base}/?demo=swivel-rail%2Fstore&chrome=0&embed=1&theme=${theme}&look=${look}`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1500);
    const card = async (name) => {
      const box = await page.evaluate(() => {
        const c = [...document.querySelectorAll('[data-testid^="card-"]')].find((e) => +getComputedStyle(e).opacity > 0.99).getBoundingClientRect();
        return { x: 0, y: Math.max(0, c.top - 6), width: 390, height: Math.min(844 - Math.max(0, c.top - 6), c.height + 18) };
      });
      const f = join(dir, `${theme}-${name}.png`);
      await page.screenshot({ path: f, clip: box });
      files.push(f);
    };
    await card('1 rest');
    let at = await centre(page, 'Medium');
    await page.mouse.click(at.x, at.y);
    await page.waitForTimeout(500);
    await card('2 size chosen');
    at = await centre(page, 'Add to bag');
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    await page.waitForTimeout(250);
    await card('3 pressed');
    await page.mouse.up();
    // The 600 ms request, then the tick and "In your bag" on the button itself.
    await page.waitForTimeout(1000);
    await card('4 added');
    await page.waitForTimeout(4500);
    // Keyboard focus: the last interaction must be a key for :focus-visible.
    await page.keyboard.press('Shift');
    await page.evaluate(() => {
      const c = [...document.querySelectorAll('[data-testid^="card-"]')].find((e) => +getComputedStyle(e).opacity > 0.99);
      [...c.querySelectorAll('[aria-label]')].find((e) => e.getAttribute('aria-label').startsWith('Large')).focus();
    });
    await page.waitForTimeout(300);
    await card('5 focus ring');
    for (let i = 0; i < 3; i++) {
      at = await centre(page, 'Previous piece');
      await page.mouse.click(at.x, at.y);
      await page.waitForTimeout(1200);
    }
    await card('6 disabled arrow, sold out');
    await page.close();
  }
} finally {
  await browser.close();
}
execFileSync('python', ['-I', '-c', `
import sys
from PIL import Image, ImageDraw, ImageFont
files = sys.argv[2:]
ims = [Image.open(f).convert('RGB') for f in files]
w = max(i.width for i in ims); per = len(ims) // 2
font = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', 20)
col = [ims[:per], ims[per:]]
h = sum(i.height + 40 for i in col[0])
sheet = Image.new('RGB', (2 * w + 30, h + 10), 'white'); d = ImageDraw.Draw(sheet)
for c, group in enumerate(col):
    y = 0
    for f, im in zip(files[c * per:(c + 1) * per], group):
        d.text((c * (w + 30), y + 6), f.replace('\\\\', '/').split('/')[-1][:-4], fill='black', font=font)
        sheet.paste(im, (c * (w + 30), y + 34)); y += im.height + 40
sheet.save(sys.argv[1]); print(sys.argv[1], sheet.size)
`, out, ...files], { stdio: 'inherit' });
