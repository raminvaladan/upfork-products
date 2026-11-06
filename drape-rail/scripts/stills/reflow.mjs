#!/usr/bin/env node
// V11, "text never reflows in motion": during every move, the layout box (offsetLeft/Top/Width/Height, which
// transforms do not touch) of every visible text and control stays where it was. A text may change while it
// is out of sight (the panel's words swap at opacity 0) and an element may arrive or leave; nothing that can
// be seen may move by layout.
//
//   node scripts/stills/reflow.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { startSite } from "./site.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const out = path.join(root, ".review", "p7");
fs.mkdirSync(out, { recursive: true });
const { port, server } = await startSite(root);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const ok = (name, pass, detail = "") => {
  results.push({ name, pass: !!pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"} ${name}${detail ? "  (" + detail + ")" : ""}`);
};

// in the page: watch every animation frame until stop(), and list what moved by layout while it could be seen
const WATCH = () => {
  const SEL = ".hl p, .hl h1, .hl h2, .hl h3, .hl .hl-name, .hl .hl-price, .hl .hl-eyebrow, .hl .hl-counter, .hl button, .hl a:not(.hl-piece), .hl label, .hl li";
  const boxes = new Map();
  const moved = [];
  let on = true;
  const seen = (el) => el.offsetParent !== null && el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const tick = () => {
    if (!on) return;
    for (const el of document.querySelectorAll(SEL)) {
      if (el.closest(".hl-fallback, .hl-sr, [inert]")) continue;
      // the layout position against the page: offsets summed up the offsetParent chain, so a parent that turns
      // positioned during a move does not count as a move; transforms are not in it
      let x = 0, y = 0;
      for (let p = el; p; p = p.offsetParent) { x += p.offsetLeft; y += p.offsetTop; }
      const box = [x, y, el.offsetWidth, el.offsetHeight].join(",");
      const text = el.textContent;
      const was = boxes.get(el);
      const vis = seen(el);
      // offsets are whole pixels at every level of the chain, and a chain that changes (an animated parent)
      // rounds differently: a move of 1 px is that rounding, not layout (P7, LESSONS 64)
      const far = was && was.box.split(",").some((v, i) => Math.abs(Number(v) - Number(box.split(",")[i])) > 1);
      if (was && vis && was.vis && was.text === text && far) moved.push(`${(el.className || el.tagName).toString().slice(0, 28)} "${text.trim().slice(0, 24)}" ${was.box} → ${box}`);
      boxes.set(el, { box, text, vis });
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  window.__reflow = { stop: () => { on = false; return moved; } };
};

const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
try {
  for (const [w, h, touch] of [[1440, 900, false], [390, 844, true]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...(touch ? { isMobile: true, hasTouch: true } : {}) });
    const page = await ctx.newPage();
    await page.goto(`http://127.0.0.1:${port}/?theme=light&state=live`);
    await page.waitForFunction("window.__done");
    await wait(600);
    const still = () => page.waitForFunction(() => !window.__hl.moving, null, { timeout: 6000 });
    const move = async (name, act, settle) => {
      await page.evaluate(WATCH);
      await act();
      await wait(settle);
      const moved = await page.evaluate(() => window.__reflow.stop());
      ok(`${w}: ${name}: nothing seen moves by layout`, moved.length === 0, moved.slice(0, 3).join(" | "));
    };
    const tap = (sel) => (touch ? page.tap(sel) : page.click(sel));
    await move("a rail step", async () => { await tap('.hl-arrow[aria-label="Next piece"]'); await still(); }, 300);
    await move("three chained steps", async () => { for (let k = 0; k < 3; k++) { await tap('.hl-arrow[aria-label="Next piece"]'); await wait(110); } await still(); }, 300);
    await move("back four", async () => { for (let k = 0; k < 4; k++) { await tap('.hl-arrow[aria-label="Previous piece"]'); await wait(90); } await still(); }, 300);
    await move("a colour", () => tap(".hl-rail-panel .hl-swatch >> nth=1"), 700);
    await move("a size", () => tap(".hl-rail-panel .hl-size >> nth=1"), 400);
    await move("opening a piece", () => tap(".hl-see"), 1300);
    await move("a gallery view", () => tap('.hl-tab:has-text("Back")'), 700);
    await move("closing it", () => tap(".hl-detail .hl-back"), 1300);
    await move("the pan to the tray", () => tap('.hl-switch-item:has-text("Accessories")'), 1800);
    await move("choosing an accessory", () => tap(".hl-tray-link >> nth=2"), 1200);
    await move("the next accessory", () => page.keyboard.press("ArrowRight"), 1000);
    await move("the pan back", () => tap('.hl-switch-item:has-text("Clothing")'), 1800);
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}
fs.writeFileSync(path.join(out, "reflow.json"), JSON.stringify(results, null, 1));
console.log(`${results.filter((x) => x.pass).length}/${results.length} passed`);
