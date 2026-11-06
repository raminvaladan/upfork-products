#!/usr/bin/env node
// P6: the budgets of the brief's §14, measured in installed Chrome on the production build (L-JWFC).
//
//   pnpm build && pnpm start            (or the drape-review entry in launch.json, :6900)
//   node scripts/stills/perf.mjs --url http://127.0.0.1:6900/
//
// Loads: at 1440x900, and at 390x844 (DPR 3) at full CPU speed and 4x slower, on DevTools' fast 4G (9 Mbit/s x 0.9 down,
// 1.5 Mbit/s x 0.9 up, 165 ms), a new context (an empty cache) per run, three runs each after one untimed warm-up page (L-P0AF: a fresh
// browser stalls on its first 3D page). Reports LCP, CLS, and the bytes by type.
// Moves: at 1440x900, unthrottled: rail steps, a drag, a swatch, a size, opening and closing, the pan to
// the tray and back. Reports each interaction's Event Timing duration (INP), the animation-frame intervals
// during each move (p95, max, count >= 50 ms), long animation frames, and the frames requested while idle.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const url = opt("--url", "http://127.0.0.1:6900/");
const runs = Number(opt("--runs", "3"));
const only = opt("--only", "load,moves,idle").split(",");
const out = path.join(root, ".review", "p6");
fs.mkdirSync(out, { recursive: true });

const FAST_4G = { offline: false, latency: 165, downloadThroughput: (9000 * 1000 * 0.9) / 8, uploadThroughput: (1500 * 1000 * 0.9) / 8 };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
const pct = (a, p) => {
  if (!a.length) return 0;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.min(s.length - 1, Math.ceil((p / 100) * s.length) - 1)];
};

// observers installed before any page script: LCP, layout shifts, event timing, long animation frames,
// animation-frame requests (the page's own), and a frame sampler that does not count itself
const INIT = `(() => {
  const W = (window.__perf = { lcp: [], cls: 0, shifts: [], events: [], loaf: [], raf: 0, deltas: [] });
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (cb) => { W.raf++; return raf(cb); };
  W.sample = (on) => {
    W.sampling = on;
    if (!on) return;
    let last = performance.now();
    const tick = (t) => { if (!W.sampling) return; W.deltas.push([t, t - last]); last = t; raf(tick); };
    raf(tick);
  };
  // when the front garment is first drawn: the room is laid out in the browser, so it comes after LCP's wall
  const front = (t) => { const el = document.querySelector('.hl-piece[data-i="0"]'); if (el && getComputedStyle(el).visibility !== "hidden") { W.front = t; return; } raf(front); };
  raf(front);
  const po = (type, fn, extra = {}) => { try { new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true, ...extra }); } catch {} };
  po("largest-contentful-paint", (e) => W.lcp.push({ t: e.startTime, size: e.size, el: e.element ? (e.element.tagName + "." + (e.element.className?.baseVal ?? e.element.className)).slice(0, 60) : null, url: e.url || null }));
  po("layout-shift", (e) => { if (!e.hadRecentInput) { W.cls += e.value; W.shifts.push({ t: e.startTime, v: e.value, src: (e.sources || []).map((s) => s.node ? (s.node.className?.baseVal ?? s.node.className ?? s.node.nodeName) : "?").slice(0, 3) }); } });
  po("event", (e) => W.events.push({ name: e.name, id: e.interactionId, t: e.startTime, d: e.duration, wait: e.processingStart - e.startTime, run: e.processingEnd - e.processingStart }), { durationThreshold: 16 });
  po("long-animation-frame", (e) => W.loaf.push({ t: e.startTime, d: e.duration, block: e.blockingDuration, scripts: (e.scripts || []).map((s) => (s.invoker || "") + " " + Math.round(s.duration)).slice(0, 4) }));
})();`;

// every move the budgets name, in one order; the warm-up runs it untimed, the measured pass with move()
async function moveSet(page, move) {
    const next = '.hl-arrow[aria-label="Next piece"]';
    const prev = '.hl-arrow[aria-label="Previous piece"]';
    for (let k = 0; k < 3; k++) await move(`rail step ${k + 1}`, () => page.click(next));
    await move("rail steps, chained (3 quick clicks)", async () => { await page.click(next); await wait(120); await page.click(next); await wait(120); await page.click(next); }, 1800);
    await move("rail back 6", async () => { for (let k = 0; k < 6; k++) { await page.click(prev); await wait(60); } }, 2000);
    await move("drag and release", async () => {
      const s = await page.locator(".hl-scene").boundingBox();
      await page.mouse.move(s.x + s.width * 0.6, s.y + s.height * 0.5);
      await page.mouse.down();
      for (let k = 1; k <= 12; k++) { await page.mouse.move(s.x + s.width * (0.6 - k * 0.02), s.y + s.height * 0.5); await wait(16); }
      await page.mouse.up();
    }, 1800);
    await move("swatch", () => page.click('.hl-rail-panel .hl-swatch >> nth=1'), 900);
    await move("swatch back", () => page.click('.hl-rail-panel .hl-swatch >> nth=0'), 900);
    await move("size", () => page.click('.hl-rail-panel .hl-size >> nth=1'), 600);
    await move("open the piece", () => page.click(".hl-see"), 1300);
    await move("close the piece", () => page.click(".hl-back"), 1300);
    await move("pan to the tray", () => page.click('.hl-switch-item:has-text("Accessories")'), 1500);
    await move("choose an accessory", () => page.click(".hl-tray-link >> nth=1"), 1200);
    await move("pan back to the rail", () => page.click('.hl-switch-item:has-text("Clothing")'), 1500);
}

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const report = { url, when: new Date().toISOString(), chrome: browser.version() };
try {
  // warm-up, untimed: the GPU process and its shader cache (L-P0AF). A fresh browser compiles the shaders
  // for the hover tag's text and shadow, the detail and the tray the first time each is drawn (an 83 ms frame
  // the first time the tag shows, 17 ms after): every move is run once here, unless --cold asks for that cost.
  const cold = args.includes("--cold");
  report.cold = cold;
  {
    const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await p.goto(url, { waitUntil: "load" });
    await wait(2500);
    if (!cold) await moveSet(p, async (name, act, settle = 1400) => { await act(); await wait(settle); });
    report.renderer = await p.evaluate(() => {
      const gl = document.createElement("canvas").getContext("webgl");
      const ext = gl && gl.getExtension("WEBGL_debug_renderer_info");
      return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unknown";
    });
    await p.close();
  }

  if (only.includes("load")) {
    report.load = {};
    for (const [name, vp, cpu] of [["1440x900", { width: 1440, height: 900, deviceScaleFactor: 1 }, 1], ["390x844", { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, 1], ["390x844 cpu4", { width: 390, height: 844, deviceScaleFactor: 3, isMobile: true, hasTouch: true }, 4]]) {
      const rs = [];
      for (let k = 0; k < runs; k++) {
        const { width, height, ...rest } = vp;
        const ctx = await browser.newContext({ viewport: { width, height }, ...rest });
        await ctx.addInitScript(INIT);
        const page = await ctx.newPage();
        const cdp = await ctx.newCDPSession(page);
        await cdp.send("Network.enable");
        // a new context is a first visit: its cache starts empty. Turning the cache off as well would also stop
        // the page from sharing one download between two uses of the same file, which a visitor never sees.
        await cdp.send("Network.emulateNetworkConditions", FAST_4G);
        if (cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
        const reqs = new Map();
        cdp.on("Network.responseReceived", (e) => reqs.set(e.requestId, { url: e.response.url, type: e.type, mime: e.response.mimeType }));
        cdp.on("Network.loadingFinished", (e) => { const r = reqs.get(e.requestId); if (r) r.bytes = e.encodedDataLength; });
        const t0 = Date.now();
        await page.goto(url, { waitUntil: "load", timeout: 120000 });
        const loadMs = Date.now() - t0;
        await wait(4000); // let late pictures and the first settle finish
        const w = await page.evaluate(() => {
          const P = window.__perf;
          // the LCP the browser would report: its last candidate before input
          const last = P.lcp[P.lcp.length - 1];
          return { lcp: last, candidates: P.lcp.length, cls: P.cls, shifts: P.shifts, front: P.front };
        });
        const list = [...reqs.values()].filter((r) => r.bytes != null);
        const by = {};
        for (const r of list) {
          const t = r.type === "Image" ? "image" : r.type === "Script" ? "script" : r.type === "Stylesheet" ? "css" : r.type === "Font" ? "font" : r.type === "Document" ? "document" : "other";
          by[t] = (by[t] ?? 0) + r.bytes;
        }
        const images = list.filter((r) => r.type === "Image").map((r) => ({ url: r.url.replace(/^https?:\/\/[^/]+/, ""), kb: Math.round(r.bytes / 102.4) / 10 })).sort((a, b) => b.kb - a.kb);
        rs.push({ loadMs, frontMs: Math.round(w.front ?? 0), lcpMs: Math.round(w.lcp?.t ?? 0), lcpEl: w.lcp?.el, lcpUrl: w.lcp?.url?.replace(/^https?:\/\/[^/]+/, ""), cls: Number(w.cls.toFixed(4)), shifts: w.shifts, kb: Object.fromEntries(Object.entries(by).map(([k, v]) => [k, Math.round(v / 102.4) / 10])), images });
        await ctx.close();
      }
      report.load[name] = {
        cpu,
        lcpMs: rs.map((r) => r.lcpMs),
        lcpMedian: median(rs.map((r) => r.lcpMs)),
        frontMs: rs.map((r) => r.frontMs),
        cls: Math.max(...rs.map((r) => r.cls)),
        imageKB: median(rs.map((r) => r.kb.image ?? 0)),
        runs: rs,
      };
      console.log(name, "LCP", report.load[name].lcpMs.join(" / "), "ms; front garment drawn", report.load[name].frontMs.join(" / "), "ms; CLS", report.load[name].cls, "; images", report.load[name].imageKB, "KB; by type", JSON.stringify(rs[0].kb), "; LCP element", rs[0].lcpEl, rs[0].lcpUrl ?? "");
    }
  }

  if (only.includes("moves") || only.includes("idle")) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(INIT);
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: "load" });
    await wait(3000);
    const now = () => page.evaluate(() => performance.now());
    const moves = [];
    const move = async (name, act, settle = 1400) => {
      await page.evaluate(() => window.__perf.sample(true));
      const t0 = await now();
      await act();
      await wait(settle);
      const t1 = await now();
      await page.evaluate(() => window.__perf.sample(false));
      moves.push({ name, t0, t1 });
      await wait(250);
    };
    if (only.includes("moves")) {
      await moveSet(page, move);
    }
    const P = await page.evaluate(() => {
      const W = window.__perf;
      return { deltas: W.deltas, events: W.events, loaf: W.loaf, cls: W.cls };
    });
    // per interaction: the longest of its events (what INP counts)
    const inter = new Map();
    for (const e of P.events) if (e.id) inter.set(e.id, inter.get(e.id) && inter.get(e.id).d >= e.d ? inter.get(e.id) : e);
    report.moves = moves.map((m) => {
      const ds = P.deltas.filter(([t]) => t > m.t0 && t <= m.t1).map(([, d]) => d);
      const ev = [...inter.values()].filter((e) => e.t >= m.t0 - 5 && e.t <= m.t1);
      const lf = P.loaf.filter((e) => e.t >= m.t0 - 5 && e.t <= m.t1);
      return {
        name: m.name,
        frames: ds.length,
        p95: Number(pct(ds, 95).toFixed(1)),
        max: Number(Math.max(0, ...ds).toFixed(1)),
        over50: ds.filter((d) => d >= 50).length,
        inp: ev.length ? Math.max(...ev.map((e) => e.d)) : null,
        events: ev.map((e) => `${e.name} ${e.d} (wait ${e.wait.toFixed(0)}, run ${e.run.toFixed(0)})`),
        loaf: lf.map((e) => `${e.d.toFixed(0)} ms: ${e.scripts.join(", ")}`),
      };
    });
    for (const m of report.moves) console.log(`${m.name.padEnd(40)} frames ${String(m.frames).padStart(3)}  p95 ${String(m.p95).padStart(5)}  max ${String(m.max).padStart(5)}  >=50 ${m.over50}  INP ${m.inp ?? "-"}  ${m.loaf.length ? "LoAF " + m.loaf.join(" | ") : ""}`);
    report.movesCls = P.cls;

    if (only.includes("idle")) {
      // prove the counter counts (L-AA01): a step must request frames
      const c0 = await page.evaluate(() => window.__perf.raf);
      await page.click('.hl-arrow[aria-label="Next piece"]');
      await wait(1500);
      const c1 = await page.evaluate(() => window.__perf.raf);
      await wait(1000);
      const i0 = await page.evaluate(() => window.__perf.raf);
      await wait(3000);
      const i1 = await page.evaluate(() => window.__perf.raf);
      const running = await page.evaluate(() => document.getAnimations().filter((a) => a.playState === "running").map((a) => a.animationName || a.id || "anim"));
      report.idle = { duringStep: c1 - c0, idle3s: i1 - i0, runningAnimations: running };
      console.log("idle: frames requested during a step", c1 - c0, "; in 3 s idle", i1 - i0, "; running animations", running.length);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
}
fs.writeFileSync(path.join(out, report.cold ? "perf-cold.json" : "perf.json"), JSON.stringify(report, null, 1));
console.log("renderer:", report.renderer, "| chrome", report.chrome);
