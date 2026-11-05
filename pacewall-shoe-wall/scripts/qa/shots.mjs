// Screenshots in installed Chrome, at the sizes that matter.
//   node scripts/qa/shots.mjs <base-url> <out-dir> [path] [theme] [density] [w x h ...]
import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const [base = "http://localhost:6701", out = "qa-output", path = "/", theme = "light", density = "", ...sizes] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const list = sizes.length ? sizes : ["1440x900"];

const browser = await chromium.launch({ channel: "chrome", headless: true });
for (const size of list) {
  const [width, height] = size.split("x").map(Number);
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, colorScheme: theme === "dark" ? "dark" : "light" });
  const page = await context.newPage();
  const messages = [];
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type())) messages.push(`${m.type()}: ${m.text()}`);
  });
  page.on("pageerror", (e) => messages.push(`pageerror: ${e.message}`));
  await page.goto(base + path, { waitUntil: "load", timeout: 90000 });
  await page.waitForTimeout(800);
  if (density) {
    const index = { l: 0, m: 1, s: 2 }[density];
    await page.locator(".pw-density label").nth(index).click();
  }
  await page.waitForTimeout(900);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const file = join(out, `${path === "/" ? "home" : path.replace(/\W/g, "")}-${theme}-${density || "def"}-${size}.png`);
  await page.screenshot({ path: file, fullPage: false });
  console.log(file, "overflowX", overflow, messages.length ? messages.slice(0, 5) : "console clean");
  await context.close();
}
await browser.close();
