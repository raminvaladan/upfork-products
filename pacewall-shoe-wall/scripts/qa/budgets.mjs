// The motion budgets, measured in installed Chrome with a real window and real GPU compositing,
// on a production build. The sampler only reads frame times: reading positions per frame, as
// motion.mjs and journey.mjs do, costs frames of its own and is not fit for this.
//   node scripts/qa/budgets.mjs [base-url] [out-dir]
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const base = args[0] ?? "http://localhost:6700";
const out = args[1] ?? "qa-output";
mkdirSync(out, { recursive: true });

// A real window, parked off the screen so it does not take anyone's desk.
const browser = await chromium.launch({
  channel: "chrome",
  headless: false,
  args: ["--window-position=-2400,0", "--window-size=1440,1000", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--disable-background-timer-throttling"],
});
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();

await page.addInitScript(() => {
  const p = (window.__b = { frames: [], on: false, events: [], cls: 0, loaf: [], lcp: 0, reactCommits: 0 });
  let last = performance.now();
  const tick = (now) => {
    if (p.on) p.frames.push(now - last);
    last = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) if (!e.hadRecentInput) p.cls += e.value;
  }).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) p.lcp = e.startTime;
  }).observe({ type: "largest-contentful-paint", buffered: true });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) p.events.push({ name: e.name, duration: e.duration, id: e.interactionId });
  }).observe({ type: "event", durationThreshold: 16 });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) p.loaf.push({ d: Math.round(e.duration), block: Math.round(e.blockingDuration), when: Math.round(e.startTime) });
  }).observe({ type: "long-animation-frame" });
});

const results = {};
async function measure(label, action, settle = 1100) {
  await page.evaluate(() => {
    window.__b.frames = [];
    window.__b.events = [];
    window.__b.loaf = [];
    window.__b.on = true;
  });
  await action();
  await page.waitForTimeout(settle);
  const data = await page.evaluate(() => {
    window.__b.on = false;
    return { frames: window.__b.frames, events: window.__b.events, loaf: window.__b.loaf };
  });
  const sorted = [...data.frames].sort((a, b) => a - b);
  const inp = Math.max(0, ...data.events.filter((e) => e.id).map((e) => e.duration));
  results[label] = {
    frames: sorted.length,
    p95: +(sorted[Math.floor(sorted.length * 0.95)] ?? 0).toFixed(1),
    worst: +(sorted.at(-1) ?? 0).toFixed(1),
    long50: sorted.filter((d) => d >= 50).length,
    inp: Math.round(inp),
    loaf: data.loaf.map((l) => l.d),
  };
  console.log(label.padEnd(26), JSON.stringify(results[label]));
}

await page.goto(base + "/", { waitUntil: "networkidle" });
await page.waitForTimeout(1200);

const slots = page.locator(".pw-wall > .pw-slot");
const open = async (i) => {
  const box = await slots.nth(i).locator(".pw-stage").boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
};

await measure("first hover", async () => {
  const box = await slots.nth(5).locator(".pw-stage").boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 4 });
}, 500);

await measure("first open", () => open(1), 1200);
await measure("first close", () => page.keyboard.press("Escape"), 900);
await measure("second open", () => open(3), 1200);
await measure("second close", () => page.keyboard.press("Escape"), 900);
await measure("third open", () => open(2), 1200);

// Size, on the detail view, is one of the budgeted interactions.
await measure("choose a size", () => page.locator('.pw-size:not([aria-disabled="true"])').nth(2).click(), 400);
await measure("add to bag", () => page.locator('[data-testid="pw-add"]').click(), 1500);
await measure("third close", () => page.keyboard.press("Escape"), 900);

const shuffle = page.getByRole("button", { name: /^shuffle/i });
await measure("shuffle 1", () => shuffle.click(), 1200);
await measure("shuffle 2", () => shuffle.click(), 1200);
await measure("six shuffles in 1 s", async () => {
  for (let i = 0; i < 6; i++) {
    await shuffle.click();
    await page.waitForTimeout(150);
  }
}, 1300);

const density = (name) => page.locator(`.pw-density input[value="${name}"]`);
await measure("density small", () => density("s").check({ force: true }), 1200);
await measure("density large", () => density("l").check({ force: true }), 1200);
await measure("density medium", () => density("m").check({ force: true }), 1200);

results.session = await page.evaluate(() => ({ cls: +window.__b.cls.toFixed(4), lcpNoThrottle: Math.round(window.__b.lcp) }));
console.log("session", JSON.stringify(results.session));
writeFileSync(join(out, "budgets.json"), JSON.stringify(results, null, 1));
await browser.close();
