#!/usr/bin/env node
// Proofs of motion, in installed Chrome on the real GPU, from a minified bundle.
//
//   node scripts/stills/motion.mjs pacing        real time: walk up, along, back, hover; prints the numbers
//   node scripts/stills/motion.mjs interrupt     real time: commands in mid-walk; looks for any snap
//   node scripts/stills/motion.mjs shimmer       frame by frame: crops of slab edges into .review/p2/shimmer
//
// Closes its server and browser when it is done.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { startSite } from "./site.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const mode = process.argv[2] ?? "pacing";
const { port, server } = await startSite(root);
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--enable-webgl", "--use-gl=angle"],
});

const sleep = (page, ms) => page.waitForTimeout(ms);
const stats = (values) => {
  const a = [...values].sort((x, y) => x - y);
  const at = (p) => a[Math.min(a.length - 1, Math.floor(p * a.length))];
  return { n: a.length, median: +at(0.5).toFixed(2), p95: +at(0.95).toFixed(2), max: +a[a.length - 1].toFixed(2) };
};

/** GPU time of each frame of a walk, from the GPU's own timer, stepped by hand so every frame is measured. */
async function gpuTimes(page, command, frames = 90) {
  return page.evaluate(
    async ({ command, frames }) => {
      const gl = document.getElementById("room").getContext("webgl2");
      const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
      if (!ext) return null;
      if (command) window.__room[command.name](...command.args);
      const queries = [];
      for (let i = 0; i < frames; i++) {
        const q = gl.createQuery();
        gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
        window.__advance(16.7);
        gl.endQuery(ext.TIME_ELAPSED_EXT);
        queries.push(q);
        await new Promise((r) => requestAnimationFrame(r));
      }
      const out = [];
      for (const q of queries) {
        for (let tries = 0; tries < 200 && !gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE); tries++) await new Promise((r) => requestAnimationFrame(r));
        if (gl.getParameter(ext.GPU_DISJOINT_EXT)) continue;
        out.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
        gl.deleteQuery(q);
      }
      return out;
    },
    { command, frames },
  );
}

/** Reads the log of frames since a mark. */
async function take(page, from) {
  return page.evaluate((f) => window.__log.slice(f), from);
}
const mark = (page) => page.evaluate(() => window.__log.length);

/** How a walk went: when the camera first moved, when it arrived, how far past it went. */
function walkReport(frames, t0, zEnd) {
  const z0 = frames[0].pose.z;
  const span = Math.log(z0 - 24) - Math.log(zEnd - 24);
  const progress = (f) => (Math.log(z0 - 24) - Math.log(f.pose.z - 24)) / span;
  let arrived = null;
  for (let i = frames.length - 1; i >= 0; i--) {
    if (Math.abs(progress(frames[i]) - 1) > 0.005) {
      arrived = frames[Math.min(i + 1, frames.length - 1)].t - t0;
      break;
    }
  }
  const peak = Math.max(...frames.map(progress));
  return { walkMs: arrived === null ? null : Math.round(arrived), overshootPct: +((peak - 1) * 100).toFixed(2) };
}

try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  const manual = mode === "shimmer" || mode === "filmstrip";
  const dpr = mode === "shimmer" ? 2 : 1;
  if (dpr !== 1) {
    await page.close();
    await context.close();
  }
  const ctx2 = dpr !== 1 ? await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: dpr }) : context;
  const p = dpr !== 1 ? await ctx2.newPage() : page;
  if (dpr !== 1) {
    p.on("console", (m) => {
      if (m.type() === "error" || m.type() === "warning") errors.push(m.text());
    });
    p.on("pageerror", (e) => errors.push(e.message));
  }
  await p.goto(`http://127.0.0.1:${port}/live.html?${manual ? "manual=1" : ""}`);
  await p.waitForFunction("window.__ready", null, { timeout: 120000 });
  console.log("renderer", await p.evaluate("window.__renderer"));

  if (mode === "gpu") {
    const sizes = [[1440, 900, 1], [1920, 1080, 1], [390, 844, 2]];
    for (const [width, height, deviceScaleFactor] of sizes) {
      const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor });
      const page = await context.newPage();
      await page.goto(`http://127.0.0.1:${port}/live.html?manual=1`);
      await page.waitForFunction(() => window.__ready === true);
      for (let i = 0; i < 40; i++) await page.evaluate(() => window.__advance(16.7));
      const walk = await gpuTimes(page, { name: "open", args: [2] });
      const along = await gpuTimes(page, { name: "step", args: [1] }, 60);
      const back = await gpuTimes(page, { name: "close", args: [] }, 60);
      if (!walk) {
        console.log("no GPU timer in this browser");
      } else {
        console.log(`${width}x${height} at ${deviceScaleFactor}x: walk up`, stats(walk), "along", stats(along), "back", stats(back));
      }
      await context.close();
    }
  }
  if (mode === "pacing") {
    await sleep(p, 900);
    // Idle: after the still is built, nothing draws.
    let m = await mark(p);
    await sleep(p, 1000);
    console.log("idle: frames drawn in 1 s at rest", (await take(p, m)).length);

    // Hover: rise, overshoot and fall of the strip.
    m = await mark(p);
    const hoverT = await p.evaluate(() => {
      window.__levels = [];
      const t0 = performance.now();
      const room = window.__room;
      room.hover(2);
      const rec = () => {
        window.__levels.push([performance.now() - t0, room.levels()[2]]);
        if (performance.now() - t0 < 1300) requestAnimationFrame(rec);
      };
      requestAnimationFrame(rec);
      setTimeout(() => room.hover(-1), 650);
      return t0;
    });
    await sleep(p, 1400);
    const lv = await p.evaluate(() => window.__levels);
    const rise = lv.find(([, v]) => v >= 0.95);
    const peak = Math.max(...lv.map(([, v]) => v));
    const fall = lv.find(([t, v]) => t > 650 && v <= 0.05);
    console.log("hover: reaches 95% at", rise && Math.round(rise[0]), "ms, peak", peak.toFixed(3), ", down to 5% in", fall && Math.round(fall[0] - 650), "ms");
    void hoverT;
    await sleep(p, 500);

    // Walk up.
    m = await mark(p);
    const walk = await p.evaluate(() => {
      const t0 = performance.now();
      window.__room.open(2);
      return { t0, levelNow: window.__room.levels()[2] };
    });
    console.log("click: strip level in the same task", walk.levelNow);
    await sleep(p, 1900);
    let frames = await take(p, m);
    let moving = frames.filter((f) => f.moving);
    const zEnd = frames[frames.length - 1].pose.z;
    console.log("walk up:", walkReport(moving, walk.t0, zEnd), "first frame after", Math.round(moving[0].t - walk.t0), "ms", "frame ms", stats(moving.slice(1).map((f) => f.dt)));
    const movedAt = moving.find((f) => Math.abs(f.pose.z - moving[0].pose.z) > 0.5);
    console.log("camera visibly moving after", Math.round(movedAt.t - walk.t0), "ms; draw calls per frame", moving[5].drawCalls);
    const stillAfter = frames.filter((f) => !f.moving).length;
    console.log("still frames after arriving", stillAfter);
    m = await mark(p);
    await sleep(p, 700);
    console.log("idle in focus: frames drawn in 0.7 s", (await take(p, m)).length);

    // Walk along, then across rows.
    for (const [label, by, target] of [["along", 1, 3], ["along wrap and row change", 2, 5]]) {
      m = await mark(p);
      const t0 = await p.evaluate(([b]) => {
        const t = performance.now();
        const room = window.__room;
        for (let i = 0; i < 1; i++) room.open((room.focused + b) % 10);
        return t;
      }, [by]);
      await sleep(p, 1300);
      frames = (await take(p, m)).filter((f) => f.moving);
      const x0 = frames[0].pose.x;
      const x1 = frames[frames.length - 1].pose.x;
      const y1 = frames[frames.length - 1].pose.y;
      const arrived = frames.find((f) => Math.hypot(f.pose.x - x1, f.pose.y - y1) < 1);
      const zs = frames.map((f) => f.pose.z);
      console.log(label, "to", target, ": arrives", Math.round(arrived.t - t0), "ms; passes", Math.round(Math.abs(x1 - x0)), "px; z start", Math.round(zs[0]), "peak", Math.round(Math.max(...zs)), "end", Math.round(zs[zs.length - 1]), "frame ms", stats(frames.slice(1).map((f) => f.dt)));
    }

    // Back.
    m = await mark(p);
    const tb = await p.evaluate(() => {
      const t = performance.now();
      window.__room.close();
      return t;
    });
    await sleep(p, 1600);
    frames = (await take(p, m)).filter((f) => f.moving);
    const zb = frames[frames.length - 1].pose.z;
    const backArrive = frames.find((f) => Math.abs(f.pose.z - zb) < zb * 0.003);
    console.log("back: arrives", Math.round(backArrive.t - tb), "ms; frame ms", stats(frames.slice(1).map((f) => f.dt)));
  }

  if (mode === "interrupt") {
    await sleep(p, 800);
    const m = await mark(p);
    await p.evaluate(async () => {
      const room = window.__room;
      const wait = (ms) => new Promise((r) => setTimeout(r, ms));
      room.open(2);
      await wait(420);
      room.close();
      await wait(260);
      room.open(7);
      await wait(380);
      room.step(1);
      await wait(250);
      room.step(1);
      await wait(150);
      room.close();
      await wait(1500);
    });
    await sleep(p, 300);
    const frames = (await take(p, m)).filter((f) => f.moving);
    // A snap is a sudden change of speed. Measure speed in screen terms and look at its largest jump per frame.
    let worstV = 0;
    let worstA = 0;
    let lastV = null;
    const jumps = [];
    const start = frames[0].t;
    for (let i = 1; i < frames.length; i++) {
      const a = frames[i - 1].pose;
      const b = frames[i].pose;
      const dt = Math.max(1, frames[i].dt) / 16.67;
      const k = 1296 / (b.z - 24);
      const v = [(b.x - a.x) * k / dt, (b.y - a.y) * k / dt, (Math.log(b.z - 24) - Math.log(a.z - 24)) * 900 / dt];
      const speed = Math.hypot(...v);
      worstV = Math.max(worstV, speed);
      if (lastV) {
        const change = Math.hypot(v[0] - lastV[0], v[1] - lastV[1], v[2] - lastV[2]);
        worstA = Math.max(worstA, change);
        jumps.push([Math.round(frames[i].t - start), +change.toFixed(1), +speed.toFixed(1)]);
      }
      lastV = v;
    }
    console.log("frames", frames.length, "fastest screen motion per 60 Hz frame", worstV.toFixed(1), "px; largest change of that between frames", worstA.toFixed(1), "px");
    console.log("frame ms", stats(frames.slice(1).map((f) => f.dt)));
    console.log("commands at 0, 420, 680, 1060, 1310, 1460 ms; largest changes [ms, change, speed]:", JSON.stringify(jumps.sort((a, b) => b[1] - a[1]).slice(0, 8)));
  }

  if (mode === "filmstrip") {
    const out = path.join(root, ".review", "p2", "film");
    fs.mkdirSync(out, { recursive: true });
    await p.evaluate(() => {
      for (let i = 0; i < 40; i++) window.__advance(16.67);
      window.__room.open(Number(new URLSearchParams(location.search).get("shoe") ?? 7));
    });
    for (let i = 0; i <= 84; i++) {
      await p.evaluate(() => window.__advance(16.67));
      if (i % 12 === 0) await p.screenshot({ path: path.join(out, `f${String(i).padStart(3, "0")}.png`) });
    }
    // The torch and the small look-around, at rest in focus.
    await p.evaluate(() => {
      for (let i = 0; i < 80; i++) window.__advance(16.67);
      window.__room.pointer(1250, 180);
      for (let i = 0; i < 120; i++) window.__advance(16.67);
    });
    await p.screenshot({ path: path.join(out, "look-right.png") });
    await p.evaluate(() => {
      window.__room.pointer(60, 800);
      for (let i = 0; i < 120; i++) window.__advance(16.67);
    });
    await p.screenshot({ path: path.join(out, "look-left.png") });
    console.log("film in", out);
  }

  if (mode === "shimmer") {
    const out = path.join(root, ".review", "p2", "shimmer");
    fs.mkdirSync(out, { recursive: true });
    // Let the page reach rest.
    await p.evaluate(() => {
      for (let i = 0; i < 40; i++) window.__advance(16.67);
    });
    await p.evaluate(() => window.__room.open(7));
    // Frame by frame through the walk, at 60 Hz. Crop around the slab's right end at each frame, so the crop follows it.
    const shots = [];
    let fixed = null;
    for (let i = 0; i < 90; i++) {
      await p.evaluate(() => window.__advance(16.67));
      const rect = await p.evaluate(() => window.__room.shelfRect(7));
      if (i % 2 === 0 || i > 70) {
        const clip = fixed ?? { x: Math.max(0, Math.round(rect.x1 - 70)), y: Math.max(0, Math.round(rect.y1 - 34)), width: 140, height: 56 };
        clip.x = Math.min(clip.x, 1440 - clip.width);
        clip.y = Math.min(clip.y, 900 - clip.height);
        // For the settle the crop stands still, so what changes in it is the picture and not the rounding.
        if (i === 75) fixed = clip;
        const file = path.join(out, `f${String(i).padStart(3, "0")}.png`);
        await p.screenshot({ path: file, clip });
        shots.push(file);
      }
    }
    console.log("crops", shots.length, "in", out);
  }

  console.log("console problems:", errors.length ? errors.slice(0, 6) : "none");
} finally {
  await browser.close();
  server.close();
}
