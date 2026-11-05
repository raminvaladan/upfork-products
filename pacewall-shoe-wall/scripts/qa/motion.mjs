// P2 proofs in installed Chrome on a production build. Samples every shoe on every frame.
//   node scripts/qa/motion.mjs [base-url] [out-dir]
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const base = process.argv[2] ?? "http://localhost:6700";
const out = process.argv[3] ?? "qa-output";
const headed = process.argv.includes("--headed");
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: !headed, args: ["--disable-background-timer-throttling"] });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();
const consoleMessages = [];
page.on("console", (m) => {
  if (["error", "warning"].includes(m.type())) consoleMessages.push(m.text());
});
page.on("pageerror", (e) => consoleMessages.push(e.message));

const sampler = () => {
  const probe = (window.__probe = { frames: [], commits: 0, shifts: 0, longTasks: 0, running: false, mutations: [] });
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) if (!e.hadRecentInput) probe.shifts += e.value;
  }).observe({ type: "layout-shift", buffered: true });
  new PerformanceObserver((list) => {
    probe.longTasks += list.getEntries().length;
  }).observe({ type: "longtask" });
  probe.events = [];
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) {
      if (e.name === "click" || e.name === "pointerup" || e.name === "keydown") {
        probe.events.push({ name: e.name, duration: e.duration, handler: e.processingEnd - e.processingStart, input: e.processingStart - e.startTime });
      }
    }
  }).observe({ type: "event", durationThreshold: 16, buffered: true });
  const wall = document.querySelector(".pw-wall");
  new MutationObserver((records) => {
    probe.mutations.push(performance.now());
    probe.commits += records.length ? 1 : 0;
  }).observe(wall, { childList: true });
  let last = performance.now();
  const tick = (now) => {
    if (probe.running) {
      const shoes = [...document.querySelectorAll(".pw-wall > .pw-slot")].map((slot) => {
        const fly = slot.querySelector(".pw-fly");
        const t = getComputedStyle(fly).transform;
        const m = t && t !== "none" ? new DOMMatrixReadOnly(t) : { e: 0, f: 0, a: 1 };
        return { id: slot.dataset.id, x: m.e, y: m.f, s: m.a };
      });
      probe.frames.push({ now, dt: now - last, shoes });
    }
    last = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};

async function measure(label, action, wait = 1200) {
  await page.evaluate(() => {
    window.__probe.frames = [];
    window.__probe.mutations = [];
    window.__probe.longTasks = 0;
    window.__probe.events = [];
    window.__probe.running = true;
  });
  const started = Date.now();
  await action();
  await page.waitForTimeout(wait);
  const data = await page.evaluate(() => {
    window.__probe.running = false;
    return { frames: window.__probe.frames, mutations: window.__probe.mutations, longTasks: window.__probe.longTasks, events: window.__probe.events };
  });
  const dts = data.frames.slice(2).map((f) => f.dt).sort((a, b) => a - b);
  const p95 = dts[Math.floor(dts.length * 0.95)] ?? 0;
  const worst = dts[dts.length - 1] ?? 0;
  const long = dts.filter((d) => d >= 50).length;

  // Below the shelf line on landing: once a shoe is lined up over its slot and coming down, y must stay at or above 0.
  let deepest = 0;
  const byShoe = new Map();
  for (const frame of data.frames) {
    for (const s of frame.shoes) {
      if (!byShoe.has(s.id)) byShoe.set(s.id, []);
      byShoe.get(s.id).push(s);
    }
  }
  for (const samples of byShoe.values()) {
    // The landing is everything after the shoe was last above its shelf line.
    let last = -1;
    for (let i = samples.length - 1; i >= 0; i--) {
      if (samples[i].y < -0.5) {
        last = i;
        break;
      }
    }
    if (last < 0) continue;
    for (let i = last; i < samples.length; i++) deepest = Math.max(deepest, samples[i].y);
  }
  const moved = [...byShoe.values()].filter((v) => v.some((s) => Math.abs(s.x) > 2 || Math.abs(s.y) > 2)).length;
  const duration = (() => {
    const active = data.frames.filter((f) => f.shoes.some((s) => Math.abs(s.x) > 0.01 || Math.abs(s.y) > 0.01));
    return active.length ? active[active.length - 1].now - active[0].now : 0;
  })();
  const firstFrames = data.frames.slice(0, 6).map((f) => Math.round(f.dt));
  const row = {
    label,
    frames: data.frames.length,
    p95: +p95.toFixed(1),
    worst: +worst.toFixed(1),
    long,
    longTasks: data.longTasks,
    moved,
    deepest: +deepest.toFixed(3),
    durationMs: Math.round(duration),
    inp: Math.round(Math.max(0, ...data.events.map((e) => e.duration))),
    handler: Math.round(Math.max(0, ...data.events.map((e) => e.handler))),
    wallCommits: data.mutations.length,
    wallCommitSpanMs: data.mutations.length > 1 ? Math.round(data.mutations[data.mutations.length - 1] - data.mutations[0]) : 0,
    elapsed: Date.now() - started,
  };
  console.log(JSON.stringify(row));
  void firstFrames;
  return row;
}

await page.goto(`${base}/qa?count=18&density=m&seed=7`, { waitUntil: "load", timeout: 90000 });
await page.waitForTimeout(1500);
await page.evaluate(sampler);
await page.mouse.move(5, 5);

const shuffle = page.getByRole("button", { name: "Shuffle" });
const results = [];
results.push(await measure("shuffle", () => shuffle.click()));
results.push(await measure("shuffle 2", () => shuffle.click()));

// Six clicks in one second.
const clicks = [];
const six = await measure(
  "six shuffles in one second",
  async () => {
    for (let i = 0; i < 6; i++) {
      const t0 = Date.now();
      await shuffle.click({ delay: 0 });
      clicks.push(Date.now() - t0);
      await page.waitForTimeout(150);
    }
  },
  1400,
);
results.push(six);
const afterSix = await page.evaluate(() => {
  const ids = [...document.querySelectorAll(".pw-wall > .pw-slot")].map((s) => s.dataset.id);
  const moving = [...document.querySelectorAll(".pw-fly")].filter((f) => f.getAnimations().length > 0).length;
  const stray = [...document.querySelectorAll(".pw-fly")].filter((f) => f.style.willChange).length;
  const overlay = document.querySelector(".pw-overlay")?.childElementCount ?? 0;
  return { count: ids.length, unique: new Set(ids).size, moving, stray, overlay };
});
console.log("after six:", JSON.stringify(afterSix), "click ms", clicks.join(","));

results.push(await measure("density large", () => page.locator(".pw-density label").nth(0).click(), 1400));
results.push(await measure("density small", () => page.locator(".pw-density label").nth(2).click(), 1400));
results.push(await measure("density medium", () => page.locator(".pw-density label").nth(1).click(), 1400));
results.push(await measure("sort colour", async () => {
  await page.getByRole("button", { name: /^Sort/ }).click();
  await page.getByRole("option", { name: "Colour" }).click();
}, 1400));
results.push(await measure("filter court", () => page.getByRole("button", { name: "Court", exact: true }).click(), 1400));
results.push(await measure("filter all", () => page.getByRole("button", { name: "All", exact: true }).click(), 1400));
results.push(await measure("size 39", async () => {
  await page.getByRole("button", { name: /^Your size/ }).click();
  await page.getByRole("option", { name: "39" }).click();
}, 1400));
results.push(await measure("any size", async () => {
  await page.getByRole("button", { name: /^Your size/ }).click();
  await page.getByRole("option", { name: "Any size" }).click();
}, 1400));

// Nothing that moves may have a clipping ancestor.
const clipping = await page.evaluate(() => {
  const found = new Set();
  for (let el = document.querySelector(".pw-fly"); el; el = el.parentElement) {
    const s = getComputedStyle(el);
    if (el !== document.documentElement && el !== document.body && [s.overflowX, s.overflowY].some((v) => v === "hidden" || v === "clip" || v === "auto" || v === "scroll")) {
      found.add(el.className || el.tagName);
    }
  }
  return [...found];
});
const shifts = await page.evaluate(() => window.__probe.shifts);
console.log("clipping ancestors:", JSON.stringify(clipping), "CLS", shifts.toFixed(4), "console", JSON.stringify(consoleMessages.slice(0, 5)));

writeFileSync(join(out, "motion-report.json"), JSON.stringify({ results, afterSix, clicks, clipping, shifts, consoleMessages }, null, 1));
await browser.close();
