#!/usr/bin/env node
// Where the page's thread spends a click: a sampling profile of the first walk and of the page's load, by function.
// Needs `next build`. Starts and closes its own server and browser. For finding work, not for a figure to report.
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const PORT = 6816;
const next = spawn(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "start", "-p", String(PORT)], { cwd: root, stdio: "ignore" });
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--enable-webgl", "--use-gl=angle"] });

function top(profile, count = 16) {
  const self = new Map();
  const byId = new Map(profile.nodes.map((n) => [n.id, n]));
  const dt = profile.timeDeltas;
  profile.samples.forEach((id, i) => {
    const n = byId.get(id);
    const name = `${n.callFrame.functionName || "(anonymous)"} ${n.callFrame.url.split("/").pop()}:${n.callFrame.lineNumber}`;
    self.set(name, (self.get(name) ?? 0) + (dt[i] ?? 0));
  });
  return [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, count).map(([k, v]) => `${(v / 1000).toFixed(0).padStart(6)} ms  ${k}`).join("\n");
}

try {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Profiler.enable");
  await cdp.send("Profiler.setSamplingInterval", { interval: 500 });
  await page.addInitScript(() => {
    window.__long = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__long.push({ at: Math.round(e.startTime), ms: Math.round(e.duration) });
    }).observe({ type: "longtask", buffered: true });
  });
  await cdp.send("Profiler.start");
  await page.goto(`http://127.0.0.1:${PORT}/`);
  await page.waitForSelector('.fl-body[data-gl="ready"]', { timeout: 60000 });
  await page.waitForTimeout(1000);
  const load = await cdp.send("Profiler.stop");
  console.log("loading, long tasks:", JSON.stringify(await page.evaluate(() => window.__long)));
  console.log(top(load.profile));

  await page.evaluate(() => {
    window.__long.length = 0;
  });
  const card = page.locator(".fl-link").nth(2).locator(".fl-card");
  await card.hover();
  await page.waitForTimeout(500);
  await cdp.send("Profiler.start");
  await card.click();
  await page.waitForSelector(".fl-focus[data-show]", { timeout: 8000 });
  await page.waitForTimeout(800);
  const click = await cdp.send("Profiler.stop");
  console.log("\nfirst walk, long tasks:", JSON.stringify(await page.evaluate(() => window.__long)));
  console.log(top(click.profile));
} finally {
  await browser.close();
  next.kill();
}
