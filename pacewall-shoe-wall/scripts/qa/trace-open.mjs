// What fills the first frame of an open? Reads a Chrome trace: the longest tasks, and what is inside them.
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";

const base = process.argv[2] ?? "http://localhost:6700";
const out = process.argv[3];
const browser = await chromium.launch({ channel: "chrome", headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();
await page.goto(base + "/", { waitUntil: "networkidle" });
await page.waitForTimeout(800);

const what = process.argv[4] ?? "open";
const slot = page.locator(".pw-wall > .pw-slot").nth(1);
const box = await slot.locator(".pw-stage").boundingBox();
await browser.startTracing(page, { path: out, categories: ["devtools.timeline", "disabled-by-default-devtools.timeline", "toplevel", "v8.execute", "blink.user_timing", "cc", "gpu", "viz", "disabled-by-default-devtools.timeline.layers"] });
await page.waitForTimeout(100);
if (what === "open") await slot.locator(".pw-link").click({ position: { x: box.width / 2, y: box.height / 2 } });
if (what === "shuffle") await page.getByRole("button", { name: /^shuffle/i }).click();
if (what === "density") await page.locator('.pw-density input[value="s"]').check({ force: true });
await page.waitForTimeout(1200);
await browser.stopTracing();
await browser.close();

const trace = JSON.parse(readFileSync(out, "utf8"));
const events = trace.traceEvents ?? trace;
const names = new Map();
for (const e of events) if (e.name === "thread_name") names.set(`${e.pid}:${e.tid}`, e.args.name);
const main = [...names.entries()].filter(([, n]) => n === "CrRendererMain").map(([k]) => k);
const tasks = events.filter((e) => e.ph === "X" && (e.name === "RunTask" || e.name === "ThreadControllerImpl::RunTask") && e.dur > 8000);
const byThread = new Map();
for (const t of tasks) {
  const n = names.get(`${t.pid}:${t.tid}`) ?? "?";
  byThread.set(n, [...(byThread.get(n) ?? []), t]);
}
for (const [n, list] of byThread) {
  console.log(`\n${n}: ${list.length} tasks over 8 ms, longest ${(Math.max(...list.map((t) => t.dur)) / 1000).toFixed(1)} ms`);
}
const interesting = events.filter((e) => e.ph === "X" && main.includes(`${e.pid}:${e.tid}`) && e.dur > 2000 && !["RunTask", "ThreadControllerImpl::RunTask"].includes(e.name));
const summary = new Map();
for (const e of interesting) {
  const s = summary.get(e.name) ?? { n: 0, total: 0, max: 0 };
  s.n++;
  s.total += e.dur / 1000;
  s.max = Math.max(s.max, e.dur / 1000);
  summary.set(e.name, s);
}
console.log("\nOn the main thread, over 2 ms:");
for (const [name, s] of [...summary.entries()].sort((a, b) => b[1].total - a[1].total).slice(0, 18)) {
  console.log(`  ${name.padEnd(42)} n=${String(s.n).padEnd(4)} total=${s.total.toFixed(1).padStart(7)}  max=${s.max.toFixed(1).padStart(7)}`);
}
const longest = tasks.filter((t) => main.includes(`${t.pid}:${t.tid}`)).sort((a, b) => b.dur - a.dur).slice(0, 2);
for (const t of longest) {
  console.log(`\nInside the ${(t.dur / 1000).toFixed(1)} ms task:`);
  const inner = events.filter((e) => e.ph === "X" && e.pid === t.pid && e.tid === t.tid && e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur && e !== t && e.dur > 3000);
  for (const e of inner.sort((a, b) => a.ts - b.ts).slice(0, 26)) {
    console.log(`  +${((e.ts - t.ts) / 1000).toFixed(1).padStart(6)}  ${(e.dur / 1000).toFixed(1).padStart(7)} ms  ${e.name}`);
  }
}
const decodes = events.filter((e) => e.ph === "X" && /Decode Image|ImageDecodeTask/.test(e.name));
console.log("\nImage decodes:", decodes.length, "total", (decodes.reduce((a, e) => a + e.dur, 0) / 1000).toFixed(1), "ms, longest", (Math.max(0, ...decodes.map((e) => e.dur)) / 1000).toFixed(1));

// When, after the input, does the main thread lay out or paint? The flight itself should need neither.
const click = events.find((e) => e.ph === "X" && e.name === "EventDispatch" && e.args?.data?.type === "click");
if (click) {
  const after = events.filter((e) => e.ph === "X" && main.includes(`${e.pid}:${e.tid}`) && ["Layout", "Paint", "UpdateLayoutTree", "PrePaint"].includes(e.name) && e.ts > click.ts + click.dur);
  const bins = new Map();
  for (const e of after) {
    const bin = Math.floor((e.ts - click.ts) / 100000) * 100;
    const row = bins.get(bin) ?? {};
    row[e.name] = (row[e.name] ?? 0) + 1;
    bins.set(bin, row);
  }
  console.log("\nAfter the click's own task, by 100 ms from the click:");
  for (const [bin, row] of [...bins.entries()].sort((a, b) => a[0] - b[0])) console.log(`  ${String(bin).padStart(5)} ms  ${JSON.stringify(row)}`);
}
