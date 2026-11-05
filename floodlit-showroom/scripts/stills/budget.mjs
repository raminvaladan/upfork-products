#!/usr/bin/env node
// The budgets of §13, on the production build, in installed Chrome. Needs `next build` first. Starts its own `next start`
// and closes it and the browser. A performance number only counts with the machine's load beside it, so this prints the
// load first and last. Take the figures that go in the report only when the machine is quiet.
//
//   node scripts/stills/budget.mjs                 all of it
//   node scripts/stills/budget.mjs thread walk     only those parts
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";
import { chromium } from "playwright-core";
import * as esbuild from "esbuild";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const out = path.join(root, ".review", "p5");
fs.mkdirSync(out, { recursive: true });
const PORT = 6815;
const BASE = `http://127.0.0.1:${PORT}`;
const parts = process.argv.slice(2);
const want = (name) => parts.length === 0 || parts.includes(name);
const CHROME = { channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--enable-webgl", "--use-gl=angle", "--disable-frame-rate-limit=false"] };

const failures = [];
let passed = 0;
const check = (name, ok, extra = "") => {
  if (ok) passed++;
  else failures.push(name);
  console.log(`${ok ? "pass" : "FAIL"}  ${name}${extra ? `: ${extra}` : ""}`);
};

/** What else this machine is doing: free memory, and the share of the CPU in use over one second. */
function machine() {
  const sample = () => os.cpus().map((c) => ({ idle: c.times.idle, total: Object.values(c.times).reduce((a, b) => a + b, 0) }));
  const a = sample();
  const end = Date.now() + 1000;
  while (Date.now() < end);
  const b = sample();
  let idle = 0;
  let total = 0;
  a.forEach((c, i) => {
    idle += b[i].idle - c.idle;
    total += b[i].total - c.total;
  });
  // Spinning here costs one thread of eight, so that thread is taken back out.
  const busy = Math.max(0, 1 - idle / total - 1 / os.cpus().length);
  return `${Math.round(os.freemem() / 1048576)} MB free of ${Math.round(os.totalmem() / 1048576)} MB, about ${Math.round(busy * 100)}% CPU in use by everything else`;
}

const stats = (page) =>
  page.evaluate(
    () =>
      new Promise((resolve) => {
        const w = window.__workers?.[0];
        if (!w) return resolve(null);
        const on = ({ data }) => {
          if (data.type !== "stats") return;
          w.removeEventListener("message", on);
          resolve(data.stats);
        };
        w.addEventListener("message", on);
        w.postMessage({ type: "call", method: "stats", args: [] });
        setTimeout(() => resolve(null), 2000);
      }),
  );

async function open(url, options = {}) {
  const { width = 1440, height = 900, ...rest } = options;
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, ...rest });
  const page = await context.newPage();
  const problems = [];
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") problems.push(m.text());
  });
  page.on("pageerror", (e) => problems.push(e.message));
  await page.addInitScript(() => {
    const Real = window.Worker;
    window.__workers = [];
    window.Worker = class extends Real {
      constructor(...args) {
        super(...args);
        window.__workers.push(this);
      }
    };
    // Every task over 50 ms on the page's own thread, and every frame.
    window.__long = [];
    window.__frames = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__long.push({ at: Math.round(e.startTime), ms: Math.round(e.duration) });
    }).observe({ type: "longtask", buffered: true });
    let last = 0;
    const tick = (t) => {
      if (last) window.__frames.push({ at: t, ms: t - last });
      last = t;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    window.__cls = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
    window.__lcp = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        window.__lcp = e.startTime;
        window.__lcpEl = e.element?.tagName + " " + (e.element?.className || "") + " " + (e.url || "").split("/").pop();
      }
    }).observe({ type: "largest-contentful-paint", buffered: true });
  });
  await page.goto(BASE + url);
  return { context, page, problems };
}

const pct = (values, p) => {
  const v = [...values].sort((a, b) => a - b);
  return v.length ? v[Math.min(v.length - 1, Math.floor(v.length * p))] : 0;
};

const next = spawn(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "start", "-p", String(PORT)], { cwd: root, stdio: "ignore" });
const browser = await chromium.launch(CHROME);
try {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(`${BASE}/`)).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  console.log(`machine at start: ${machine()}`);

  if (want("size")) {
    // The component's own JavaScript, minified and zipped, without React: what the page loads, and the worker.
    const build = async (entry, label) => {
      const result = await esbuild.build({ entryPoints: [path.join(root, entry)], bundle: true, minify: true, format: "esm", write: false, external: ["react", "react-dom", "react/jsx-runtime", "./room.worker.ts"], splitting: true, metafile: true, loader: { ".css": "empty" }, target: "es2022", jsx: "automatic", logLevel: "silent", define: { "process.env.NODE_ENV": '"production"' }, outdir: path.join(out, "size") });
      // Follow static imports only: the room on the page's own thread is a fallback, loaded only when it is needed (L-RYNX).
      const outputs = result.metafile.outputs;
      const rootOutput = Object.keys(outputs).find((k) => outputs[k].entryPoint && outputs[k].entryPoint.endsWith(path.basename(entry)));
      const wanted = new Set();
      const follow = (k) => {
        if (wanted.has(k)) return;
        wanted.add(k);
        for (const i of outputs[k].imports) if (i.kind === "import-statement" && outputs[i.path]) follow(i.path);
      };
      follow(rootOutput);
      const files = result.outputFiles.filter((f) => [...wanted].some((k) => f.path.replaceAll("\\", "/").endsWith(k.replace(/^.*\.review/, ".review").replaceAll("\\", "/")))).map((f) => f.contents);
      const js = files.length ? files : result.outputFiles.filter((f) => f.path.endsWith(".js")).map((f) => f.contents);
      const raw = js.reduce((a, b) => a + b.length, 0);
      const zipped = js.reduce((a, b) => a + zlib.gzipSync(b, { level: 9 }).length, 0);
      console.log(`      ${label}: ${(raw / 1024).toFixed(1)} KB, ${(zipped / 1024).toFixed(1)} KB gz`);
      return zipped;
    };
    const page = await build("registry/floodlit/ui-entry.ts", "the page's part");
    const worker = await build("registry/floodlit/room.worker.ts", "the worker");
    check("component JavaScript, gzip, without React", page + worker <= 30 * 1024, `${((page + worker) / 1024).toFixed(1)} KB (budget 30)`);
  }

  if (want("thread")) {
    const { context, page, problems } = await open("/");
    await page.waitForSelector('.fl-body[data-gl="ready"]', { timeout: 60000 });
    await page.waitForTimeout(800);
    const s = await stats(page);
    check("the room runs in a worker", s?.thread === "worker", JSON.stringify(s));
    const a = (await stats(page))?.draws;
    await page.waitForTimeout(1000);
    const b = (await stats(page))?.draws;
    check("idle: zero draws", a !== undefined && a === b && a > 0, `${a} so far, ${b - a} in 1 s`);
    check("console clean", problems.length === 0, problems.slice(0, 2).join(" | "));
    await context.close();
  }

  if (want("first")) {
    // Everything the first view fetches, by type, until the room is ready and the network is quiet.
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    const urls = new Map();
    const bytes = new Map();
    cdp.on("Network.responseReceived", (e) => urls.set(e.requestId, { url: e.response.url, type: e.type }));
    cdp.on("Network.loadingFinished", (e) => bytes.set(e.requestId, e.encodedDataLength));
    // The worker's own fetches go through its own target, so ask the server's side too.
    const seen = [];
    page.on("request", (r) => seen.push(r.url()));
    await page.goto(`${BASE}/`);
    await page.waitForSelector('.fl-body[data-gl="ready"]', { timeout: 60000 });
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(800);
    const images = [...new Set(seen.filter((u) => /\.(webp|png|avif|jpg)/.test(u)))];
    let total = 0;
    const rows = [];
    for (const u of images) {
      const file = path.join(root, "public", new URL(u).pathname);
      const size = fs.existsSync(file) ? fs.statSync(file).size : 0;
      total += size;
      rows.push(`${path.basename(u)} ${(size / 1024).toFixed(0)}`);
    }
    fs.writeFileSync(path.join(out, "first-view.txt"), rows.join("\n"));
    check("images for the first view, 1440×900", total <= 900 * 1024, `${(total / 1024).toFixed(0)} KB in ${images.length} files (budget 900)`);
    const large = images.filter((u) => /-(2000|max)\./.test(u));
    check("no large picture before anyone asks", large.length === 0, large.slice(0, 2).join(", "));
    await context.close();
  }

  if (want("lcp")) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    // Chrome's own "Fast 4G" preset.
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 60 * 2.75, downloadThroughput: (9 * 1024 * 1024) / 8, uploadThroughput: (1.5 * 1024 * 1024) / 8 });
    await page.addInitScript(() => {
      window.__lcp = 0;
      window.__cls = 0;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) {
          window.__lcp = e.startTime;
          window.__lcpEl = (e.element?.className || e.element?.tagName) + " " + (e.url || "").split("/").pop();
        }
      }).observe({ type: "largest-contentful-paint", buffered: true });
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
      }).observe({ type: "layout-shift", buffered: true });
    });
    await page.goto(`${BASE}/`);
    await page.waitForSelector('.fl-body[data-gl="ready"]', { timeout: 90000 });
    await page.waitForTimeout(1500);
    const r = await page.evaluate(() => ({ lcp: window.__lcp, el: window.__lcpEl, cls: window.__cls, ready: performance.now() }));
    check("LCP on fast 4G", r.lcp <= 2200, `${Math.round(r.lcp)} ms, ${r.el} (budget 2200)`);
    check("CLS", r.cls <= 0.01, `${r.cls.toFixed(4)} (budget 0.01)`);
    await context.close();
  }

  if (want("walk")) {
    const { context, page, problems } = await open("/");
    await page.waitForSelector('.fl-body[data-gl="ready"]', { timeout: 60000 });
    await page.waitForTimeout(1200);
    const loadLong = await page.evaluate(() => window.__long);
    console.log(`      long tasks while loading: ${loadLong.map((l) => `${l.ms} ms at ${l.at}`).join(", ") || "none"}`);
    // The whole path: hover, walk up, along, zoom, the drawer open and shut, back. Worker frames are the room's own.
    await page.evaluate(() => {
      window.__long.length = 0;
      window.__frames.length = 0;
    });
    await stats(page);
    const hoverCard = page.locator(".fl-link").nth(2).locator(".fl-card");
    await hoverCard.hover();
    await page.waitForTimeout(600);
    await hoverCard.click();
    await page.waitForSelector(".fl-focus[data-show]", { timeout: 8000 });
    await page.waitForTimeout(1400);
    const walked = await page.evaluate(() => ({ frames: window.__frames.map((f) => f.ms), long: [...window.__long] }));
    console.log(`      first walk, page's thread: median ${pct(walked.frames, 0.5).toFixed(1)} ms, p95 ${pct(walked.frames, 0.95).toFixed(1)}, worst ${Math.max(...walked.frames).toFixed(1)}; long tasks ${JSON.stringify(walked.long)}`);
    await page.evaluate(() => {
      window.__frames.length = 0;
    });
    for (let i = 0; i < 3; i++) {
      await page.locator(".fl-stage-foot .fl-icon-button").last().click();
      await page.waitForTimeout(1200);
    }
    await page.locator('.fl-tile:not([data-out])').first().click();
    await page.locator(".fl-pill").click();
    await page.waitForSelector('.fl-pill[data-state="added"]');
    await page.locator(".fl-text-button").first().click();
    await page.waitForSelector(".fl-bag[data-open]");
    await page.waitForTimeout(600);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(1200);
    const rest = await page.evaluate(() => ({ frames: window.__frames.map((f) => f.ms), long: [...window.__long] }));
    const all = [...walked.frames, ...rest.frames];
    check("page's thread during walks and drawer, frame p95", pct(all, 0.95) <= 17.5, `${pct(all, 0.95).toFixed(1)} ms over ${all.length} frames, worst ${Math.max(...all).toFixed(1)} (budget 17.5)`);
    const ofRoom = await stats(page);
    const roomFrames = ofRoom?.frameMs ?? [];
    check("the room's own frames during walks and drawer, p95", roomFrames.length > 100 && pct(roomFrames, 0.95) <= 17.5, `${pct(roomFrames, 0.95).toFixed(1)} ms over ${roomFrames.length} frames, median ${pct(roomFrames, 0.5).toFixed(1)}, worst ${Math.max(0, ...roomFrames).toFixed(1)} (budget 17.5)`);
    check("long main-thread tasks, walks and drawer", rest.long.length === 0, rest.long.length ? JSON.stringify(rest.long) : "0");
    const s = await stats(page);
    if (s) {
      check("texture memory, desktop", s.textureBytes <= 220 * 1048576, `${(s.textureBytes / 1048576).toFixed(0)} MB, with render targets ${(s.allBytes / 1048576).toFixed(0)} MB, ${s.larges} large held, ${s.samples}× MSAA (budget 220)`);
    }
    check("console clean", problems.length === 0, problems.slice(0, 2).join(" | "));
    await context.close();
  }

  if (want("phone")) {
    const { context, page } = await open("/", { width: 390, height: 844, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await page.waitForSelector('.fl-body[data-gl="ready"]', { timeout: 60000 });
    await page.waitForTimeout(800);
    await page.locator(".fl-link").nth(2).locator(".fl-card").tap();
    await page.waitForSelector(".fl-focus[data-show]", { timeout: 8000 });
    await page.waitForTimeout(2500);
    const s = await stats(page);
    check("texture memory, phone size", !!s && s.allBytes <= 90 * 1048576, s ? `${(s.textureBytes / 1048576).toFixed(0)} MB, with render targets ${(s.allBytes / 1048576).toFixed(0)} MB, ${s.larges} large, ${s.samples}× MSAA, ${s.width}×${s.height} (budget 90). Emulated on this laptop, not a phone` : "no stats");
    const a = (await stats(page))?.draws;
    await page.waitForTimeout(800);
    const b = (await stats(page))?.draws;
    check("phone size: idle in focus, zero draws", a === b, `${b - a} draws in 800 ms`);
    await context.close();
  }

  if (want("large")) {
    // A slow large picture: the walk must not wait, and it fades in afterwards.
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const page = await context.newPage();
    await page.addInitScript(() => {
      const Real = window.Worker;
      window.__workers = [];
      window.Worker = class extends Real {
        constructor(...args) {
          super(...args);
          window.__workers.push(this);
        }
      };
    });
    await page.goto(`${BASE}/`);
    await page.waitForSelector('.fl-body[data-gl="ready"]', { timeout: 60000 });
    await page.waitForTimeout(600);
    const before = await stats(page);
    check("before anything: no large picture held", before?.larges === 0, `${before?.larges}`);
    const t0 = Date.now();
    await page.locator(".fl-link").nth(2).locator(".fl-card").click();
    await page.waitForSelector(".fl-focus[data-show]", { timeout: 8000 });
    const panelMs = Date.now() - t0;
    check("the walk does not wait for the larger picture", panelMs < 1200, `panel at ${panelMs} ms by the test's clock`);
    await page.waitForTimeout(3500);
    const after = await stats(page);
    check("in focus: the shoe and its neighbours hold the larger picture", after?.larges === 3, `${after?.larges} held, ${(after?.largeBytes / 1048576).toFixed(0)} MB`);
    for (let i = 0; i < 6; i++) {
      await page.locator(".fl-stage-foot .fl-icon-button").last().click();
      await page.waitForTimeout(1900);
    }
    const walked = await stats(page);
    check("walking along lets far ones go", walked.larges <= 5, `${walked.larges} held after six steps, ${(walked.textureBytes / 1048576).toFixed(0)} MB of textures`);
    await page.screenshot({ path: path.join(out, "after-six-steps.png") });
    await context.close();
  }

  console.log(`machine at end: ${machine()}`);
} finally {
  await browser.close();
  next.kill();
}
console.log(`\n${passed} passed, ${failures.length} failed`);
for (const f of failures) console.log(`  FAILED: ${f}`);
if (failures.length) process.exitCode = 1;

