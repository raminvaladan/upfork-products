#!/usr/bin/env node
/**
 * Captures a product page frame by frame on a virtual clock, for the reels' monitors and phones.
 *
 * The page's own time is ours: requestAnimationFrame, performance.now and Date.now are replaced before any of its
 * code runs, CSS and Web Animations are paused and stepped by hand, and canvas drawing is kept on the main thread
 * (no OffscreenCanvas worker) so its clock is ours too. Each output frame is two 60 fps steps, so a page that adapts
 * its quality to the frame rate sees a steady 60 and keeps its best. Nothing depends on how fast this machine is.
 *
 *   node capture.mjs --url=http://localhost:4810 --size=1600x925 --seconds=10.5 --warmup=4 \
 *        --script=instagram/02-infall/act.mjs --out=instagram/02-infall/product [--dark] [--at=0,3,6]
 *
 * The script module may export:
 *   prepare({ context, url })  run in Node before the page loads (sign in through the API, set cookies);
 *   setup()   run in the page once, after loading;
 *   act(t)    run in the page before each step with the time in seconds (scrolling, say);
 *   pointer   { start: [x, y], steps: [{ at, to, dur, click, optional }] }: a drawn pointer that glides to each
 *             target at `at` seconds (over `dur`, default 0.55 s) and clicks it if `click` (`click: 2` double-clicks). `to` is [x, y], or
 *             { text, exact }, { role, name } (name a regular expression) or { css }, found when the move starts;
 *             an `optional` step whose target isn't on the page is skipped. Real mouse events go with it, so hovers
 *             and clicks happen in the page, and its positions are saved for the camera to follow. A step can also
 *             type: { at, type: "words", cps } types them a key at a time; { at, press: "Escape" } presses one key;
 *             { at, down: true } and { at, up: true } hold and release the button, for a drag between them;
 *             { at, wheel: dy, dur } rolls the wheel where the pointer is.
 *             `look: "touch"` draws a fingertip instead of the arrow, for a phone: it shows where the finger rests,
 *             presses or drags, and is lifted (hidden) while it travels to its next place. The mouse events are the
 *             same, so a hover still shows what a resting finger would.
 *
 * Videos and audio play on the virtual clock as well (play() marks them playing; every step seeks them on).
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { chromium, CHROME } from "./tools.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const FPS = 30, STEPS = 2, DT = 1 / (FPS * STEPS);

const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const url = arg("url");
const [W, H] = arg("size", "1600x925").split("x").map(Number);
const seconds = Number(arg("seconds", "10"));
const warmup = Number(arg("warmup", "3"));
const out = resolve(here, arg("out"));
const at = arg("at");
const dark = process.argv.includes("--dark");
const scale = Number(arg("scale", "1"));
const script = await import(pathToFileURL(resolve(here, arg("script"))).href);

const VIRTUAL_TIME = `(() => {
  try { delete HTMLCanvasElement.prototype.transferControlToOffscreen; } catch {}
  const realRAF = window.requestAnimationFrame.bind(window);
  const t0 = Date.now();
  let now = 0, id = 0, queue = new Map();
  window.requestAnimationFrame = (cb) => { queue.set(++id, cb); return id; };
  window.cancelAnimationFrame = (i) => { queue.delete(i); };
  performance.now = () => now;
  Date.now = () => t0 + Math.round(now);
  // events carry our time too, read once when they're first looked at: drag velocity from event.timeStamp then
  // matches the pointer's real speed on our clock, and a flick carries as far as it should
  Object.defineProperty(Event.prototype, "timeStamp", {
    configurable: true,
    get() { if (this.__vts === undefined) this.__vts = now; return this.__vts; },
  });
  // timers with a delay run on our clock (a mock stream's word-by-word pace, a toast's timeout); zero-delay ones,
  // which code uses to yield, stay real
  const realST = window.setTimeout.bind(window), realCT = window.clearTimeout.bind(window), realCI = window.clearInterval.bind(window);
  const timers = new Map();
  let tid = 1e7;
  window.setTimeout = (fn, ms, ...args) => {
    if (!(Number(ms) > 0) || typeof fn !== "function") return realST(fn, ms, ...args);
    timers.set(++tid, { at: now + Number(ms), fn, args });
    return tid;
  };
  window.setInterval = (fn, ms, ...args) => {
    const every = Math.max(1, Number(ms) || 0);
    timers.set(++tid, { at: now + every, fn, args, every });
    return tid;
  };
  window.clearTimeout = (i) => { if (!timers.delete(i)) realCT(i); };
  window.clearInterval = (i) => { if (!timers.delete(i)) realCI(i); };
  const runTimers = () => {
    for (let guard = 0; guard < 1000; guard++) {
      let due = null;
      for (const [i, t] of timers) if (t.at <= now && (!due || t.at < due[1].at)) due = [i, t];
      if (!due) return;
      const [i, t] = due;
      if (t.every) t.at += t.every; else timers.delete(i);
      try { t.fn(...t.args); } catch (e) { console.error(e); }
    }
  };
  // video and audio play on our clock too: play() only marks them playing, and each step seeks them on
  const M = HTMLMediaElement.prototype, realPause = M.pause;
  M.play = function () {
    if (!this.__vtPlaying) { this.__vtPlaying = true; this.dispatchEvent(new Event("play")); this.dispatchEvent(new Event("playing")); }
    return Promise.resolve();
  };
  M.pause = function () {
    realPause.call(this);
    if (this.__vtPlaying) { this.__vtPlaying = false; this.dispatchEvent(new Event("pause")); }
  };
  Object.defineProperty(M, "paused", { configurable: true, get() { return !this.__vtPlaying; } });
  const media = () => document.querySelectorAll("video, audio");
  const tick = (ms) => {
    now += ms;
    for (const a of document.getAnimations()) {
      if (a.__vtDone) continue;
      if (!a.__vt) { a.__vt = 1; a.pause(); }
      try { a.currentTime = (Number(a.currentTime) || 0) + ms; } catch {}
      // a paused animation never finishes on its own: one that has run its length is finished by hand, so its
      // onfinish, its finished promise and transitionend come on our clock (a flight's landing hangs on them, say)
      const end = a.effect?.getComputedTiming().endTime;
      if (Number.isFinite(end) && a.currentTime >= end) { a.__vtDone = 1; try { a.finish(); } catch {} }
    }
    for (const v of media()) {
      if (!v.__vtSeen) { v.__vtSeen = 1; if (v.autoplay) v.__vtPlaying = true; realPause.call(v); }
      if (v.__vtPlaying && v.readyState >= 1 && v.duration > 0) {
        let t = v.currentTime + ms / 1000;
        if (t >= v.duration) t = v.loop ? t % v.duration : v.duration;
        v.currentTime = t;
        v.dispatchEvent(new Event("timeupdate"));
      }
    }
    runTimers();
    const run = queue; queue = new Map();
    for (const cb of run.values()) { try { cb(now); } catch (e) { console.error(e); } }
  };
  // a step is drawn once every seek has landed and two real frames have painted
  const flush = async () => {
    const seeking = [...media()].filter((v) => v.seeking);
    if (seeking.length) await Promise.all(seeking.map((v) => new Promise((r) => { v.addEventListener("seeked", r, { once: true }); setTimeout(r, 600); })));
    await new Promise((r) => realRAF(() => realRAF(r)));
  };
  window.__vt = { tick, flush, now: () => now };
})();`;

// The drawn pointer: a classic arrow, a press that dips it, and a ring that spreads from each click. With the touch
// look, a fingertip: a soft disc that is there only while the finger is on the glass (`shown`), and presses in.
function drawPointer([x, y, press, ring, rx, ry, look, shown]) {
  let c = document.getElementById("__reel-pointer");
  if (look === "touch") {
    if (!c) {
      c = document.createElement("div");
      c.id = "__reel-pointer";
      c.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;z-index:2147483647;pointer-events:none";
      c.innerHTML =
        '<i style="position:absolute;left:0;top:0;width:52px;height:52px;margin:-26px 0 0 -26px;border-radius:50%;border:2.5px solid rgba(20,20,22,.4);opacity:0"></i>' +
        '<b style="position:absolute;left:0;top:0;width:40px;height:40px;margin:-20px 0 0 -20px;border-radius:50%;background:radial-gradient(circle at 50% 45%,rgba(255,255,255,.62),rgba(236,236,238,.42) 62%,rgba(210,210,214,.34));box-shadow:0 0 0 1.5px rgba(20,20,22,.28),0 3px 10px rgba(0,0,0,.22);opacity:0"></b>';
      document.documentElement.append(c);
    }
    c.style.transform = `translate(${x}px, ${y}px)`;
    const d = c.querySelector("b");
    d.style.opacity = String(shown);
    d.style.transform = `scale(${(0.88 + 0.12 * shown) * (1 - 0.16 * press)})`;
    d.style.filter = press > 0 ? `brightness(${1 - 0.12 * press})` : "none";
    const r = c.querySelector("i");
    r.style.opacity = ring > 0 && ring < 1 ? String(0.8 * (1 - ring)) : "0";
    r.style.transform = `translate(${rx - x}px, ${ry - y}px) scale(${0.5 + 0.8 * ring})`;
    return;
  }
  if (!c) {
    c = document.createElement("div");
    c.id = "__reel-pointer";
    c.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;z-index:2147483647;pointer-events:none";
    c.innerHTML =
      '<i style="position:absolute;left:0;top:0;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;border:3px solid rgba(20,20,22,.45);box-shadow:0 0 0 2px rgba(255,255,255,.55) inset;opacity:0"></i>' +
      '<svg width="34" height="34" viewBox="0 0 24 24" style="position:absolute;left:-5.7px;top:-3.5px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.35));transform-origin:5.7px 3.5px"><path d="M4 2.5 L4 19.5 L8.6 15.3 L11.6 21.6 L14.5 20.3 L11.6 14.1 L17.8 14.1 Z" fill="#141416" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    document.documentElement.append(c);
  }
  c.style.transform = `translate(${x}px, ${y}px)`;
  c.querySelector("svg").style.transform = `scale(${1 - 0.14 * press})`;
  const r = c.querySelector("i");
  r.style.opacity = ring > 0 && ring < 1 ? String(0.9 * (1 - ring)) : "0";
  r.style.transform = `translate(${rx - x}px, ${ry - y}px) scale(${0.35 + 0.9 * ring})`;
}

const browser = await chromium.launch({
  executablePath: CHROME,
  // no smooth scrolling: a wheel step's small deltas are the smoothness, on our clock
  args: ["--force-color-profile=srgb", "--enable-gpu-rasterization", "--ignore-gpu-blocklist", "--disable-smooth-scrolling"],
});
const context = await browser.newContext({
  viewport: { width: W, height: H },
  deviceScaleFactor: scale,
  colorScheme: dark ? "dark" : "light",
  reducedMotion: "no-preference",
});
await context.addInitScript(VIRTUAL_TIME);
const page = await context.newPage();
page.on("console", (m) => m.type() === "error" && console.log("page:", m.text()));
// a script's prepare({ context, url }) runs before the page loads: signing in through the API, say, so the
// recording starts inside the app
if (script.prepare) await script.prepare({ context, url });
await page.goto(url, { waitUntil: "load" });
if (script.setup) await page.evaluate(script.setup);

// pointer state, advanced on the virtual clock
const P = script.pointer;
const pos = { x: P?.start?.[0] ?? W * 0.7, y: P?.start?.[1] ?? H * 0.6 };
let move = null, next = 0, down = null, lastClick = null, held = false;
// the touch look's finger: on the glass or lifted, since when ([t, on]); it fades in 0.1 s and out 0.15 s
const TOUCH = P?.look === "touch";
let finger = [-1, false];
const lift = (t, on) => { if (finger[1] !== on) finger = [t, on]; };
const shown = (t) => {
  const k = t - finger[0];
  return finger[1] ? Math.min(1, k / 0.1) : Math.max(0, 1 - k / 0.15);
};
const wheels = [];
const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
const find = (to) => {
  const all = to.text ? page.getByText(to.text, { exact: to.exact ?? true })
    : to.role ? page.getByRole(to.role, { name: new RegExp(to.name) })
    : page.locator(to.css);
  return to.last ? all.last() : all.first();
};
// keys typed on the clock: a step { at, type: "words", cps } types them one by one, { at, press: "Escape" } presses one
const keys = [];
async function pointerAt(t) {
  if (!P) return null;
  while (keys.length && t >= keys[0].t - 1e-9) {
    const k = keys.shift();
    if (k.press) await page.keyboard.press(k.press);
    else await page.keyboard.type(k.ch);
  }
  while (next < P.steps.length && t >= P.steps[next].at - 1e-9) {
    const s = P.steps[next++];
    // { at, down: true } holds the button where the pointer is, { at, up: true } lets go: a drag between them
    if (s.down) { await page.mouse.down(); held = true; lift(s.at, true); continue; }
    // { at, wheel: dy, dur } rolls the wheel where the pointer is, eased over `dur`
    if (s.wheel) { wheels.push({ t0: s.at, t1: s.at + (s.dur ?? 0.7), dy: s.wheel, done: 0 }); continue; }
    if (s.up) { await page.mouse.up(); held = false; lift(s.at + 0.05, false); continue; }
    if (s.type !== undefined || s.press) {
      if (s.press) keys.push({ t: s.at, press: s.press });
      else [...s.type].forEach((ch, i) => keys.push({ t: s.at + i / (s.cps ?? 9), ch }));
      keys.sort((a, b) => a.t - b.t);
      continue;
    }
    let target = Array.isArray(s.to) ? { x: s.to[0], y: s.to[1] } : null;
    if (!target) {
      const box = await find(s.to).boundingBox().catch(() => null);
      if (box && box.width > 0) target = { x: box.x + box.width / 2 + (s.dx ?? 0), y: box.y + box.height / 2 + (s.dy ?? 0) };
      else if (!s.optional) console.log(`pointer: no target for step at ${s.at}s`, JSON.stringify(s.to));
    }
    if (target) {
      move = { from: { ...pos }, to: target, t0: s.at, t1: s.at + (s.dur ?? 0.55), click: s.click === 2 ? 2 : !!s.click };
      // a finger travels lifted, unless it is dragging or stays where it is
      if (!held && Math.hypot(target.x - pos.x, target.y - pos.y) > 4) lift(s.at, false);
    }
  }
  if (move) {
    const k = ease(Math.min(1, Math.max(0, (t - move.t0) / (move.t1 - move.t0))));
    const dx = move.to.x - move.from.x, dy = move.to.y - move.from.y, len = Math.hypot(dx, dy);
    const arc = Math.sin(Math.PI * k) * Math.min(60, 0.12 * len); // a slight curve, as a hand moves
    pos.x = move.from.x + dx * k + (len ? (-dy / len) * arc : 0);
    pos.y = move.from.y + dy * k + (len ? (dx / len) * arc : 0);
    await page.mouse.move(pos.x, pos.y);
    if (t >= move.t1 - 1e-9) {
      // it lands where it was going; a tap lifts it again a moment after
      if (!held) { lift(t, true); if (move.click) finger.lift = t + 0.3; }
      if (move.click === 2) { await page.mouse.dblclick(pos.x, pos.y); lastClick = { t, x: pos.x, y: pos.y }; }
      else if (move.click) { await page.mouse.down(); down = t; lastClick = { t, x: pos.x, y: pos.y }; }
      move = null;
    }
  }
  if (down !== null && t - down >= 0.09) { await page.mouse.up(); down = null; }
  if (finger.lift !== undefined && t >= finger.lift && !held) { const at = finger.lift; finger = [at, false]; }
  for (const w of wheels) {
    if (t < w.t0 || w.done === w.dy) continue;
    const want = Math.round(w.dy * ease(Math.min(1, (t - w.t0) / (w.t1 - w.t0))));
    if (want !== w.done) { await page.mouse.wheel(0, want - w.done); w.done = want; }
  }
  const since = lastClick ? t - lastClick.t : 99;
  const press = held ? 1 : since < 0.09 ? since / 0.09 : since < 0.26 ? 1 - (since - 0.09) / 0.17 : 0;
  return [pos.x, pos.y, press, lastClick ? Math.min(1, since / 0.5) : 0, lastClick?.x ?? 0, lastClick?.y ?? 0, P.look, TOUCH ? shown(t) : 1];
}

const track = [];
// A click that reloads the page (a language switch, say) takes the page's context away mid-step: wait for the new
// page, give it its setup again (its own clock starts over from the init script) and carry on.
const inPage = async (fn, arg) => {
  try {
    return await page.evaluate(fn, arg);
  } catch (e) {
    if (!/Execution context was destroyed|navigat|Cannot find context/i.test(e.message)) throw e;
    await page.waitForLoadState("load").catch(() => {});
    if (script.setup) await page.evaluate(script.setup).catch(() => {});
    return null;
  }
};
const step = async (t, record) => {
  const p = await pointerAt(t);
  if (script.act) await inPage(script.act, t);
  if (p) await inPage(drawPointer, p);
  if (record && p) track.push([Math.round(p[0] * scale), Math.round(p[1] * scale)]);
  await inPage(() => window.__vt?.flush());
  await inPage((ms) => window.__vt?.tick(ms), DT * 1000);
  await inPage(() => window.__vt?.flush());
};

// let the page load, compile and run its entrance on the virtual clock, holding the script's first pose
for (let i = 0; i < warmup * FPS * STEPS; i++) {
  if (script.act) await page.evaluate(script.act, 0);
  if (P) await page.evaluate(drawPointer, [pos.x, pos.y, 0, 0, 0, 0, P.look, TOUCH ? 0 : 1]);
  await page.evaluate(() => window.__vt.flush());
  await page.evaluate((ms) => window.__vt.tick(ms), DT * 1000);
  await page.evaluate(() => window.__vt.flush());
  if (i % 30 === 0) await new Promise((r) => setTimeout(r, 30)); // real time for async work (shader compiles, fetches)
}

if (at) {
  mkdirSync(out, { recursive: true });
  let t = 0;
  for (const target of at.split(",").map(Number)) {
    while (t < target - 1e-6) { await step(t, false); t += DT; }
    await page.screenshot({ path: join(out, `at-${target}.jpg`), type: "jpeg", quality: 90 });
  }
} else {
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  const n = Math.round(seconds * FPS), started = Date.now();
  for (let f = 0; f < n; f++) {
    for (let s = 0; s < STEPS; s++) await step((f * STEPS + s) * DT, s === STEPS - 1);
    await page.screenshot({ path: join(out, `${String(f + 1).padStart(4, "0")}.jpg`), type: "jpeg", quality: 92 });
    if (f % 60 === 0) console.log(`frame ${f}/${n} (${((Date.now() - started) / 1000).toFixed(0)} s)`);
  }
  writeFileSync(join(out, "frames.json"), JSON.stringify({ count: n, fps: FPS, width: W * scale, height: H * scale, scale, pointer: P ? track : null }));
  console.log(`${n} frames in ${((Date.now() - started) / 1000).toFixed(0)} s → ${out}`);
}
await browser.close();
