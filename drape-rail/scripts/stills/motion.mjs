#!/usr/bin/env node
// P2 proof: filmstrips of the rail moving, in virtual time (one frame per 1/60 s), with three checks on
// every frame of every scenario:
//   1. hooks: every drawn piece's bar point is on the rail line or on the arm (read back from the DOM)
//   2. opaque: no garment layer, nor anything above it, has an opacity under 1
//   3. clear: no garment's box crosses the header or the panel; nor does the hover tag
// It also records the rail position per frame, to show that a step takes 650-800 ms and that a command
// mid-move continues from the current position and speed (no jump).
//
//   node scripts/stills/motion.mjs                   # every scenario, light theme, 1440x900
//   node scripts/stills/motion.mjs --theme dark step chain
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { startSite } from "./site.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  if (i < 0) return fallback;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const theme = opt("--theme", "light");
const W = Number(opt("--w", 1440));
const H = Number(opt("--h", 900));
const out = path.resolve(root, opt("--out", ".review/p2"));
const every = Number(opt("--every", 2));

// Each scenario: a start index, and commands at frame numbers. Commands run in the page.
const SCENARIOS = {
  step: { start: 0, frames: 60, at: { 0: "m.go(1)" } },
  back: { start: 3, frames: 60, at: { 0: "m.go(-1)" } },
  chain: { start: 0, frames: 90, at: { 0: "m.go(1)", 6: "m.go(1)", 12: "m.go(1)" } },
  reverse: { start: 2, frames: 80, at: { 0: "m.go(2)", 14: "m.goTo(1)" } },
  pick: { start: 0, frames: 80, at: { 0: "m.goTo(4)" } },
  flick: { start: 1, frames: 80, drag: true },
  hover: { start: 0, frames: 50, at: { 0: "m.setHover(3)", 28: "m.setHover(null)" } },
  // the endless rail (polish): thirty taps in a row each way, a tap every 100 ms, and a fling across the seam
  // each way. Three more checks on every frame: no piece appears or vanishes mid-rail, no piece jumps, and at
  // rest the queue is full.
  next30: { start: 0, frames: 270, at: Object.fromEntries(Array.from({ length: 30 }, (_, k) => [k * 6, "m.go(1)"])) },
  prev30: { start: 0, frames: 270, at: Object.fromEntries(Array.from({ length: 30 }, (_, k) => [k * 6, "m.go(-1)"])) },
  flingOn: { start: 12, frames: 110, fling: 1 },
  flingBack: { start: 1, frames: 110, fling: -1 },
};
let names = args.filter((a) => !a.startsWith("--"));
if (!names.length) names = Object.keys(SCENARIOS);

fs.mkdirSync(out, { recursive: true });
const { port, server } = await startSite(root);
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const report = {};
let failed = 0;
try {
  for (const name of names) {
    const sc = SCENARIOS[name];
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    await page.goto(`http://127.0.0.1:${port}/?theme=${theme}&state=rest&index=${sc.start}`);
    await page.waitForFunction("window.__done");
    // an endless rail loads the rest of its pieces once the page has loaded: start when every piece is ready, as a
    // shopper's first fast run of steps would (virtual time outruns the network otherwise)
    await page.waitForFunction(() => {
      const pieces = document.querySelectorAll(".hl-piece").length;
      const imgs = [...document.querySelectorAll(".hl-piece .hl-photo img")];
      return new Set(imgs.map((i) => i.closest(".hl-piece"))).size === pieces && imgs.every((i) => i.complete && i.naturalWidth > 0);
    }, null, { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(300);
    await page.evaluate(() => {
      const m = window.__hl;
      m.stop();
      m.manual = true;
    });
    const dir = path.join(out, `${theme}-${name}`);
    fs.mkdirSync(dir, { recursive: true });
    const frames = [];
    const problems = [];
    for (let f = 0; f <= sc.frames; f++) {
      const cmd = sc.at?.[f];
      if (cmd) await page.evaluate((c) => { const m = window.__hl; new Function("m", c)(m); }, cmd);
      if (sc.fling) {
        // a long drag of three pieces over 20 frames across the seam, then a hard flick (thrown three more)
        await page.evaluate(([f, d]) => {
          const m = window.__hl;
          if (f === 0) window.__drag0 = m.pos;
          if (f <= 20) m.drag(window.__drag0 + d * (f / 20) * 3, d * (3 / 20) * 60);
          if (f === 21) m.release(d * 16);
        }, [f, sc.fling]);
      }
      if (sc.drag) {
        // a finger drags two pieces' worth to the left over 14 frames, then flicks and lifts
        await page.evaluate((f) => {
          const m = window.__hl;
          if (f === 0) window.__drag0 = m.pos;
          if (f <= 14) m.drag(window.__drag0 + (f / 14) * 1.6, (1.6 / 14) * 60);
          if (f === 15) m.release(4.2);
        }, f);
      }
      const probe = await page.evaluate((dt) => {
        const m = window.__hl;
        m.frame(dt);
        const g = window.__hlG;
        const painted = window.__hlPainted;
        const bad = [];
        const rad = (30 * Math.PI) / 180;
        const header = document.querySelector(".hl-bar").getBoundingClientRect();
        const panel = document.querySelector(".hl-panel, .hl-detail");
        // the panel's text starts at its padding: the wall runs on under the panel's own box
        // only where the panel stands beside the room (wide): on a phone the card is below the scene
        const wide = document.querySelector(".hl")?.getAttribute("data-mode") === "wide";
        const panelLeft = panel && wide ? panel.getBoundingClientRect().left + parseFloat(getComputedStyle(panel).paddingLeft) : Infinity;
        const pieces = [...document.querySelectorAll(".hl-piece")];
        for (const p of painted) {
          if (!p.visible) continue;
          const el = pieces[p.i];
          // 1. read the bar point back from the DOM's own transform
          const mt = /translate3d\(([-\d.]+)px, ([-\d.]+)px, ([-\d.]+)px\)/.exec(el.style.transform);
          const x = Number(mt[1]), y = Number(mt[2]), z = Number(mt[3]);
          const offY = Math.abs(y - g.railY);
          const onArm = Math.abs(x - g.front.x) < 0.02 && z <= g.front.z + 0.02 && z >= g.armRoot.z - 0.02;
          // distance from the rail's line in plan: the line through the arm's root at 30 degrees from the wall
          const dx = x - g.armRoot.x, dz = z - g.armRoot.z;
          const offRail = Math.abs(dx * Math.sin(rad) + dz * Math.cos(rad));
          if (offY > 0.02 || (!onArm && offRail > 0.02)) bad.push(`hook off: piece ${p.i} y ${offY.toFixed(3)} rail ${offRail.toFixed(3)}`);
          // 2. opacity of the garment's layers and everything above them
          for (let n = el.querySelector(".hl-photo img:first-child"); n && n !== document.body; n = n.parentElement) {
            const o = Number(getComputedStyle(n).opacity);
            if (o < 1) bad.push(`see-through: piece ${p.i} ${n.className || n.tagName} ${o}`);
          }
          // 3. boxes clear of the header and the panel
          const r = el.querySelector(".hl-photo").getBoundingClientRect();
          if (r.width > 0 && r.bottom > header.bottom && r.top < header.bottom - 0.5) bad.push(`header: piece ${p.i} top ${r.top.toFixed(1)}`);
          if (r.width > 0 && r.right > panelLeft + 0.5 && r.left < panelLeft) bad.push(`panel: piece ${p.i} right ${r.right.toFixed(1)} > ${panelLeft.toFixed(1)}`);
        }
        // the endless rail: a piece shows or goes only at the left exit or in the far end's tone; between two frames
        // a drawn piece moves no further than the rail did; at rest the queue is full
        const prev = window.__prevPaint;
        const moved = window.__prevPos == null ? 0 : Math.abs(m.pos - window.__prevPos);
        if (prev && !m.aside) {
          for (const p of painted) {
            const q = prev[p.i];
            if (!q) continue;
            // past an edge: off the frame at the left, or past the last place drawn, in the wall's tone
            const beyond = (u) => u < -0.5 + 1e-6 || u > g.visible + 0.25 - 1e-6;
            if (p.visible && !q.visible && !beyond(q.u)) bad.push(`pop in: piece ${p.i} from u ${q.u.toFixed(2)} to ${p.u.toFixed(2)}`);
            if (!p.visible && q.visible && !beyond(p.u)) bad.push(`pop out: piece ${p.i} from u ${q.u.toFixed(2)} to ${p.u.toFixed(2)}`);
            if (p.visible && q.visible && Math.abs(p.u - q.u) > moved + 0.01) bad.push(`jump: piece ${p.i} u ${q.u.toFixed(2)} -> ${p.u.toFixed(2)}`);
          }
        }
        window.__prevPaint = painted.map((p) => ({ visible: p.visible, u: p.u }));
        window.__prevPos = m.pos;
        const queued = painted.filter((p) => p.visible && p.u >= 0.9).length;
        const atRest = Math.abs(m.pos - m.target) < 0.001 && Math.abs(m.vel) < 0.001 && !m.dragging;
        const fullQueue = Math.min(Math.floor(g.visible + 0.25), painted.length - 1);
        if (m.loop && atRest && queued < fullQueue) bad.push(`queue not full at rest: ${queued} of ${fullQueue}`);
        const tag = document.querySelector(".hl-tag");
        if (tag && getComputedStyle(tag).visibility !== "hidden") {
          const r = tag.getBoundingClientRect();
          if (r.right > panelLeft + 0.5) bad.push(`tag crosses the panel ${r.right.toFixed(1)}`);
        }
        return { pos: m.pos, vel: m.vel, target: m.target, swing: Math.max(...Array.from(m.swing, (_, i) => Math.abs(m.swingOf(i)))), queued, index: m.shownIndex, bad };
      }, 1 / 60);
      frames.push({ f, t: +(f / 60).toFixed(4), pos: +probe.pos.toFixed(5), vel: +probe.vel.toFixed(4), target: probe.target, swing: +probe.swing.toFixed(3), queued: probe.queued, index: probe.index });
      for (const b of probe.bad) problems.push(`f${f} ${b}`);
      if (f % every === 0) await page.screenshot({ path: path.join(dir, `f${String(f).padStart(3, "0")}.png`), clip: { x: 0, y: 0, width: W, height: H } });
    }
    // continuity: the largest jump in position between frames, against the largest speed seen
    let jump = 0;
    let vmax = 0;
    for (let k = 1; k < frames.length; k++) {
      jump = Math.max(jump, Math.abs(frames[k].pos - frames[k - 1].pos));
      vmax = Math.max(vmax, Math.abs(frames[k].vel));
    }
    // a step's duration: from the command to within 0.02 of a piece of the target, for good
    let settled = null;
    for (let k = frames.length - 1; k >= 0; k--) {
      if (Math.abs(frames[k].pos - frames[k].target) > 0.02) {
        settled = k + 1 < frames.length ? frames[k + 1].t : null;
        break;
      }
    }
    report[name] = { frames: frames.length, settledAt_s: settled, maxJumpPerFrame: +jump.toFixed(4), maxSpeedPerFrame: +(vmax / 60).toFixed(4), maxSwingDeg: Math.max(...frames.map((x) => x.swing)), problems: problems.length, firstProblems: problems.slice(0, 6) };
    fs.writeFileSync(path.join(dir, "frames.json"), JSON.stringify(frames, null, 1));
    console.log(name, JSON.stringify(report[name]));
    if (problems.length) failed++;
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}
fs.writeFileSync(path.join(out, `${theme}-report.json`), JSON.stringify(report, null, 1));
process.exitCode = failed ? 1 : 0;
