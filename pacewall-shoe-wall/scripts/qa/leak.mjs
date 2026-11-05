// Does opening and closing leave anything behind? Twelve round trips, and what is alive after each.
//   node scripts/qa/leak.mjs [base-url]
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:6700";
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--enable-precise-memory-info", "--js-flags=--expose-gc"] });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();
await page.goto(base + "/", { waitUntil: "networkidle" });
await page.waitForTimeout(800);
const cdp = await context.newCDPSession(page);
await cdp.send("Performance.enable");
const read = async () => {
  await page.evaluate(() => window.gc?.());
  const { metrics } = await cdp.send("Performance.getMetrics");
  const get = (n) => metrics.find((m) => m.name === n)?.value ?? 0;
  const live = await page.evaluate(() => ({ animations: document.getAnimations().length, bodyKids: document.body.children.length }));
  return { heapMB: +(get("JSHeapUsedSize") / 1048576).toFixed(1), nodes: get("Nodes"), layers: get("LayoutCount"), ...live };
};
console.log("start", JSON.stringify(await read()));
const slots = page.locator(".pw-wall > .pw-slot");
for (let i = 0; i < 12; i++) {
  const slot = slots.nth(i % 4);
  const box = await slot.locator(".pw-stage").boundingBox();
  await slot.locator(".pw-link").click({ position: { x: box.width / 2, y: box.height / 2 } });
  await page.waitForTimeout(950);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(800);
  if (i % 3 === 2) console.log(`after ${i + 1}`, JSON.stringify(await read()));
}
const memory = await cdp.send("Memory.getDOMCounters").catch(() => null);
console.log("counters", JSON.stringify(memory));
await browser.close();
