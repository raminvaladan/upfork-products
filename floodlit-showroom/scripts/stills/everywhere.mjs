#!/usr/bin/env node
// P4's proofs, on the production build, in installed Chrome. Needs `next build` first. Starts its own `next start`
// on a free port, one browser at a time, and closes both when done. Machine load is written beside the results.
//
//   node scripts/stills/everywhere.mjs                 all of it
//   node scripts/stills/everywhere.mjs widths rtl      only those parts
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const out = path.join(root, ".review", "p4");
fs.mkdirSync(out, { recursive: true });
const PORT = 6812;
const BASE = `http://127.0.0.1:${PORT}`;
const parts = process.argv.slice(2);
const want = (name) => parts.length === 0 || parts.includes(name);
const CHROME = { channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--enable-webgl", "--use-gl=angle"] };

const failures = [];
let passed = 0;
const check = (name, ok, extra = "") => {
  if (ok) passed++;
  else failures.push(name);
  console.log(`${ok ? "pass" : "FAIL"}  ${name}${extra ? `: ${extra}` : ""}`);
};
const note = (text) => console.log(`      ${text}`);

const next = spawn(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "start", "-p", String(PORT)], { cwd: root, stdio: "ignore" });
const browser = await chromium.launch(CHROME);

const SIZES = [
  [320, 640],
  [360, 740],
  [390, 844],
  [753, 1000],
  [1024, 768],
  [1280, 630],
  [1440, 900],
  [1920, 1080],
  [2560, 1080],
  [3440, 1440],
];

async function open(url, options = {}) {
  const { width = 1440, height = 900, wait = "ready", ...rest } = options;
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, ...rest });
  const page = await context.newPage();
  const problems = [];
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") problems.push(m.text());
  });
  page.on("pageerror", (e) => problems.push(e.message));
  if (options.noGl) {
    await page.addInitScript(() => {
      // No WebGL anywhere: nothing to hand to a worker either.
      delete HTMLCanvasElement.prototype.transferControlToOffscreen;
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...more) {
        return kind === "webgl2" || kind === "webgl" ? null : real.call(this, kind, ...more);
      };
    });
  }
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
  await page.goto(BASE + url);
  if (wait === "ready") await page.waitForSelector('.fl-body[data-gl="ready"]', { timeout: 90000 });
  if (wait === "none") await page.waitForSelector('.fl-body[data-gl="none"]', { timeout: 30000 });
  await page.waitForTimeout(wait === "ready" ? 600 : 200);
  return { context, page, problems };
}

const noSideScroll = (page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
const rectOf = (page, selector) => page.evaluate((s) => {
  const el = document.querySelector(s);
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x0: r.left, y0: r.top, x1: r.right, y1: r.bottom, w: r.width, h: r.height };
}, selector);

/** Where the room draws the shoe in focus: the shoe's real pixels from the alpha, not its card. */
const panelRoom = (page) => page.evaluate(() => {
  const p = document.querySelector(".fl-panel").getBoundingClientRect();
  return { x0: p.left, y0: p.top, x1: p.right, y1: p.bottom };
});

async function walkUp(page, index) {
  await page.locator(".fl-link").nth(index).locator(".fl-card").click();
  await page.waitForSelector(".fl-focus[data-show]", { timeout: 8000 });
  await page.waitForTimeout(1500);
}

async function buy(page, label) {
  const tile = page.locator('.fl-tile:not([data-out])').first();
  await tile.click();
  await page.locator(".fl-pill").click();
  await page.waitForSelector('.fl-pill[data-state="added"]', { timeout: 4000 });
  check(`${label}: add to bag works`, true);
  await page.locator(".fl-text-button").first().click();
  await page.waitForSelector(".fl-bag[data-open]");
  const lines = await page.locator(".fl-bag-line").count();
  check(`${label}: the bag holds the pair`, lines === 1, `${lines} line`);
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector(".fl-bag[data-open]"));
}

try {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(`${BASE}/`)).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  const load = os.loadavg()[0];
  const free = Math.round(os.freemem() / 1048576);
  console.log(`machine at start: ${free} MB free of ${Math.round(os.totalmem() / 1048576)} MB, ${os.cpus().length} threads${load ? `, load ${load}` : ""}`);

  if (want("widths")) {
    for (const [width, height] of SIZES) {
      const { context, page, problems } = await open("/", { width, height });
      const tag = `${width}x${height}`;
      check(`${tag}: no sideways scroll at rest`, await noSideScroll(page));
      const inside = await page.evaluate(() => [...document.querySelectorAll(".fl-card")].every((c) => {
        const r = c.getBoundingClientRect();
        return r.left >= -0.5 && r.right <= window.innerWidth + 0.5;
      }));
      check(`${tag}: every shoe inside the width`, inside);
      await page.screenshot({ path: path.join(out, `w${width}-rest.png`) });

      await walkUp(page, 2);
      check(`${tag}: no sideways scroll in focus`, await noSideScroll(page));
      const title = await rectOf(page, ".fl-title");
      const clipped = await page.evaluate(() => {
        const t = document.querySelector(".fl-title");
        return t.scrollWidth - t.clientWidth;
      });
      check(`${tag}: the title is not cut off`, clipped <= 1 && title.x0 >= 0 && title.x1 <= width + 0.5, `${Math.round(title.x0)}–${Math.round(title.x1)}, over by ${clipped}`);
      const pill = await rectOf(page, ".fl-pill");
      check(`${tag}: the pill is on screen`, pill.y1 <= height + 0.5 && pill.y0 >= 0, `${Math.round(pill.y0)}–${Math.round(pill.y1)} of ${height}`);
      const walkNext = await rectOf(page, ".fl-stage-foot .fl-icon-button:last-child");
      check(`${tag}: the walking buttons are on screen`, walkNext.x1 <= width + 0.5, `next ends at ${Math.round(walkNext.x1)}`);
      const tilesEnd = await page.evaluate(() => Math.max(...[...document.querySelectorAll(".fl-tile")].map((t) => t.getBoundingClientRect().bottom)));
      check(`${tag}: every size is above the button`, tilesEnd <= pill.y0 + 0.5, `sizes end at ${Math.round(tilesEnd)}, button from ${Math.round(pill.y0)}`);
      await page.screenshot({ path: path.join(out, `w${width}-focus.png`) });
      await buy(page, tag);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(1100);
      const back = await page.evaluate(() => document.activeElement?.closest?.(".fl-link")?.getAttribute("href"));
      check(`${tag}: focus returns to the right shoe`, (back ?? "").includes("red-high"), back ?? "nothing");
      check(`${tag}: console clean`, problems.length === 0, problems.slice(0, 2).join(" | "));
      await context.close();
    }
  }

  if (want("counts")) {
    for (const count of [5, 8, 12, 15]) {
      for (const [width, height] of [[1440, 900], [390, 844]]) {
        const { context, page, problems } = await open(`/lab?count=${count}`, { width, height });
        const tag = `${count} shoes at ${width}`;
        check(`${tag}: no sideways scroll`, await noSideScroll(page));
        // An odd last row sits centred under the wall.
        const centred = await page.evaluate(() => {
          const slots = [...document.querySelectorAll(".fl-slot")];
          const rowOf = (s) => Number(getComputedStyle(s).getPropertyValue("--row"));
          const lastRow = Math.max(...slots.map(rowOf));
          const last = slots.filter((s) => rowOf(s) === lastRow).map((s) => s.querySelector(".fl-card").getBoundingClientRect());
          const left = Math.min(...last.map((r) => r.left));
          const right = window.innerWidth - Math.max(...last.map((r) => r.right));
          return Math.abs(left - right) <= 1.5;
        });
        check(`${tag}: the last row is centred`, centred);
        const fits = await page.evaluate(() => [...document.querySelectorAll(".fl-card")].every((c) => {
          const r = c.getBoundingClientRect();
          return r.left >= -0.5 && r.right <= window.innerWidth + 0.5;
        }));
        check(`${tag}: every shoe inside the width`, fits);
        await page.screenshot({ path: path.join(out, `count${count}-${width}.png`) });
        check(`${tag}: console clean`, problems.length === 0, problems.slice(0, 2).join(" | "));
        await context.close();
      }
    }
  }

  if (want("nojs")) {
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      const context = await browser.newContext({ viewport: { width, height }, javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto(`${BASE}/`);
      await page.waitForLoadState("networkidle");
      const links = await page.locator("a.fl-link").count();
      const firstHref = await page.locator("a.fl-link").first().getAttribute("href");
      check(`no JavaScript at ${width}: all ten links are real`, links === 10 && !!firstHref, `${links}, first ${firstHref}`);
      await page.screenshot({ path: path.join(out, `nojs-${width}.png`) });
      const box = await page.locator(".fl-card").first().boundingBox();
      check(`no JavaScript at ${width}: the first shoe has its place`, !!box && box.width > 100 && box.x >= 0, JSON.stringify(box));
      const nat = await page.locator(".fl-poster").first().evaluate((el) => el.complete && el.naturalWidth > 0).catch(() => null);
      note(`first picture loaded: ${nat ?? "could not ask, scripts are off"}`);
      await context.close();
    }
  }

  if (want("nowebgl")) {
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      const { context, page, problems } = await open("/", { width, height, noGl: true, wait: "none" });
      const tag = `no WebGL2 at ${width}`;
      check(`${tag}: the poster wall stays`, await page.locator(".fl-poster").first().isVisible());
      await page.screenshot({ path: path.join(out, `nogl-${width}-rest.png`) });
      await page.locator(".fl-link").nth(2).locator(".fl-card").click();
      await page.waitForSelector(".fl-focus[data-show]", { timeout: 1000 });
      check(`${tag}: buying opens with a plain slide-in`, await page.locator(".fl-flat img").isVisible());
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(out, `nogl-${width}-focus.png`) });
      check(`${tag}: no sideways scroll`, await noSideScroll(page));
      await buy(page, tag);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(200);
      check(`${tag}: focus returns`, ((await page.evaluate(() => document.activeElement?.closest?.(".fl-link")?.getAttribute("href"))) ?? "").includes("red-high"));
      check(`${tag}: console clean`, problems.length === 0, problems.slice(0, 2).join(" | "));
      await context.close();
    }
  }

  if (want("lost")) {
    // The context goes and comes back, in the worker and on the page's own thread.
    for (const [label, url] of [["in the worker", "/"], ["on the page's thread", "/lab?noworker=1"]]) {
      const { context, page, problems } = await open(url);
      await walkUp(page, 2);
      const inWorker = await page.evaluate(() => (window.__workers?.length ?? 0) > 0);
      check(`${label}: it is where it should be`, inWorker === (label === "in the worker"));
      const lose = (method) =>
        page.evaluate(
          ({ method, inWorker }) => {
            if (inWorker) {
              window.__workers[0].postMessage({ type: "call", method, args: [] });
              return;
            }
            const gl = document.querySelector(".fl-canvas").getContext("webgl2");
            window.__lose = window.__lose ?? gl.getExtension("WEBGL_lose_context");
            if (method === "debugLose") window.__lose.loseContext();
            else window.__lose.restoreContext();
          },
          { method, inWorker },
        );
      await lose("debugLose");
      await page.waitForSelector('.fl-body[data-gl="none"]', { timeout: 6000 });
      check(`context lost ${label}: the slide-in view takes over at once`, await page.locator(".fl-flat img").isVisible());
      await page.locator('.fl-tile:not([data-out])').first().click();
      check(`context lost ${label}: buying still works`, (await page.locator('.fl-pill[data-state="ready"]').count()) === 1);
      await lose("debugRestore");
      await page.waitForSelector('.fl-body[data-gl="ready"]', { timeout: 30000 });
      await page.waitForTimeout(1200);
      await page.screenshot({ path: path.join(out, `restored-${inWorker ? "worker" : "main"}.png`) });
      check(`context restored ${label}: still in focus`, page.url().includes("shoe=") || (await page.locator(".fl-focus").count()) === 1);
      const fatal = problems.filter((p) => !/context|WebGL/i.test(p));
      check(`context lost and restored ${label}: nothing else in the console`, fatal.length === 0, fatal.slice(0, 2).join(" | "));
      await context.close();
    }
  }

  if (want("reduced")) {
    const { context, page, problems } = await open("/", { reducedMotion: "reduce" });
    const before = await page.screenshot();
    await page.mouse.move(80, 860);
    await page.waitForTimeout(600);
    await page.mouse.move(40, 840);
    await page.waitForTimeout(400);
    const after = await page.screenshot();
    check("reduced motion: no torch on bare wall", before.equals(after));
    const t0 = Date.now();
    await page.locator(".fl-link").nth(2).locator(".fl-card").click();
    await page.waitForSelector(".fl-focus[data-show]", { timeout: 2000 });
    const took = Date.now() - t0;
    check("reduced motion: no walk, the panel is there", took < 700, `${took} ms by the test's clock`);
    await page.waitForTimeout(600);
    await page.screenshot({ path: path.join(out, "reduced-focus.png") });
    await buy(page, "reduced motion");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(out, "reduced-rest.png") });
    check("reduced motion: console clean", problems.length === 0, problems.slice(0, 2).join(" | "));
    await context.close();
  }

  if (want("touch")) {
    const { context, page, problems } = await open("/", { width: 390, height: 844, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const cdp = await context.newCDPSession(page);
    const swipe = async (x0, y0, x1, y1) => {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y: y0 }] });
      for (let k = 1; k <= 6; k++) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + ((x1 - x0) * k) / 6, y: y0 + ((y1 - y0) * k) / 6 }] });
        await page.waitForTimeout(16);
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    };
    const stickTop = () => page.evaluate(() => document.querySelector(".fl-stick").getBoundingClientRect().top);
    const totalH = await page.evaluate(() => document.documentElement.scrollHeight);
    check("phone: the page really is taller than the window", totalH > 844, `${totalH} px`);
    await page.evaluate(() => window.scrollTo(0, 500));
    await page.waitForTimeout(500);
    check("phone: page scrolled, the stage stays at the top", Math.abs(await stickTop()) < 1, `scrollY ${await page.evaluate(() => scrollY)}`);
    await page.screenshot({ path: path.join(out, "phone-scrolled.png") });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    await page.locator(".fl-link").nth(2).locator(".fl-card").tap();
    await page.waitForSelector(".fl-focus[data-show]", { timeout: 8000 });
    await page.waitForTimeout(1400);
    await page.screenshot({ path: path.join(out, "phone-focus.png") });
    const shoeUrl = page.url();
    await swipe(330, 200, 110, 205);
    await page.waitForTimeout(1500);
    check("phone: swipe sideways walks along", page.url() !== shoeUrl, page.url());
    // A swipe in the panel only scrolls it.
    const inFocus = page.url();
    await swipe(195, 600, 195, 730);
    await page.waitForTimeout(500);
    check("phone: a swipe in the panel does not close the shoe", page.url() === inFocus);
    await swipe(195, 150, 195, 300);
    await page.waitForTimeout(1300);
    check("phone: swipe down steps back", !page.url().includes("shoe="), page.url());
    check("phone: console clean", problems.length === 0, problems.slice(0, 2).join(" | "));
    await context.close();
  }

  if (want("rtl")) {
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      const { context, page, problems } = await open("/lab?rtl=1", { width, height });
      const tag = `RTL at ${width}`;
      const firstRight = await page.evaluate(() => {
        const cards = [...document.querySelectorAll(".fl-card")].map((c) => c.getBoundingClientRect());
        return cards[0].left > cards[1].left;
      });
      check(`${tag}: the wall order mirrors`, firstRight);
      check(`${tag}: no sideways scroll`, await noSideScroll(page));
      await page.screenshot({ path: path.join(out, `rtl-${width}-rest.png`) });
      await walkUp(page, 2);
      const panel = await panelRoom(page);
      if (width >= 700) check(`${tag}: the panel is on the left`, panel.x0 < 10 && panel.x1 < width * 0.6, `${Math.round(panel.x0)}–${Math.round(panel.x1)}`);
      await page.screenshot({ path: path.join(out, `rtl-${width}-focus.png`) });
      if (width >= 700) {
        const url = page.url();
        await page.locator(".fl-back").focus();
        await page.keyboard.press("ArrowLeft");
        await page.waitForTimeout(1200);
        const moved = new URL(page.url()).searchParams.get("shoe");
        const was = new URL(url).searchParams.get("shoe");
        check(`${tag}: the left arrow walks forward`, moved === "mesh-runner" && was === "red-high", `${was} to ${moved}`);
      }
      await buy(page, tag);
      check(`${tag}: console clean`, problems.length === 0, problems.slice(0, 2).join(" | "));
      await context.close();
    }
  }

  if (want("failed")) {
    const { context, page, problems } = await open("/lab?broken=3");
    const hidden = await page.locator(".fl-poster").nth(3).evaluate((el) => getComputedStyle(el).visibility);
    check("one image fails: no broken-image picture", hidden === "hidden", hidden);
    check("one image fails: its caption stays", await page.locator(".fl-caption").nth(3).isVisible());
    check("one image fails: the others are there", await page.locator(".fl-poster").nth(4).evaluate((el) => el.naturalWidth > 0));
    await page.screenshot({ path: path.join(out, "failed-rest.png") });
    await walkUp(page, 3);
    await page.locator('.fl-tile:not([data-out])').first().click();
    check("one image fails: the link and buying still work", (await page.locator('.fl-pill[data-state="ready"]').count()) === 1);
    await page.screenshot({ path: path.join(out, "failed-focus.png") });
    const other = problems.filter((p) => !/404|not-there/.test(p));
    check("one image fails: nothing but the missing file in the console", other.length === 0, other.slice(0, 2).join(" | "));
    await context.close();
  }

  if (want("long")) {
    for (const [width, height] of [[1440, 900], [1024, 768], [390, 844], [320, 640]]) {
      const { context, page } = await open("/lab?long=1", { width, height });
      await walkUp(page, 2);
      const t = await rectOf(page, ".fl-title");
      const over = await page.evaluate(() => {
        const e = document.querySelector(".fl-title");
        return e.scrollWidth - e.clientWidth;
      });
      check(`a long name at ${width}: fits, not cut`, t.x1 <= width + 0.5 && t.x0 >= 0 && over <= 1, `${Math.round(t.x0)}–${Math.round(t.x1)}, font ${await page.locator(".fl-title").evaluate((e) => getComputedStyle(e).fontSize)}`);
      await page.screenshot({ path: path.join(out, `long-${width}.png`) });
      await context.close();
    }
  }

  if (want("views")) {
    const { context, page } = await open("/");
    await walkUp(page, 0);
    const box = await page.evaluate(() => {
      const r = document.querySelector(".fl-panel").getBoundingClientRect();
      return { panel: r.left };
    });
    await page.mouse.move(box.panel * 0.5, 450);
    await page.waitForTimeout(120);
    const over = await page.locator(".fl-canvas").evaluate((c) => c.style.cursor);
    await page.mouse.move(20, 20);
    await page.waitForTimeout(120);
    const off = await page.locator(".fl-canvas").evaluate((c) => c.style.cursor);
    check("zoom cursor only over the shoe", over === "zoom-in" && off === "default", `${over} / ${off}`);
    const views = await page.locator(".fl-view").count();
    if (views > 1) {
      await page.locator(".fl-view").nth(1).click();
      await page.waitForTimeout(800);
      check("views: pressed state follows", (await page.locator(".fl-view").nth(1).getAttribute("aria-pressed")) === "true", `${views} views`);
      await page.screenshot({ path: path.join(out, "view-2.png") });
      await page.locator(".fl-view").first().click();
      await page.waitForTimeout(600);
    }
    await page.mouse.move(box.panel * 0.5, 450);
    await page.mouse.click(box.panel * 0.5, 450);
    await page.waitForTimeout(700);
    await page.screenshot({ path: path.join(out, "zoomed.png") });
    await page.locator(".fl-text-button").count();
    await page.keyboard.press("Escape");
    await page.waitForTimeout(400);
    check("Esc takes zoom off first, the shoe stays open", page.url().includes("shoe="));
    // Tab stays in the dialog.
    const left = [];
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      left.push(await page.evaluate(() => !!document.activeElement?.closest?.(".fl-focus")));
    }
    check("focus stays in the dialog through 40 tabs", left.every(Boolean), `${left.filter(Boolean).length} of 40`);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(1000);
    check("Esc then steps back", !page.url().includes("shoe="));
    await context.close();
  }

  if (want("section")) {
    const { context, page, problems } = await open("/lab?section=1", { width: 1280, height: 800 });
    const h = await rectOf(page, ".fl-body");
    check("section mode: about one screen tall", Math.abs(h.h - 800) < 2, `${Math.round(h.h)} px`);
    await page.evaluate(() => window.scrollTo(0, 1200));
    await page.waitForTimeout(300);
    const y = await page.evaluate(() => scrollY);
    check("section mode: the page scrolls past it", y > 700, `scrollY ${y}`);
    await page.evaluate(() => window.scrollTo(0, 200));
    await page.waitForTimeout(300);
    await page.locator(".fl-link").nth(1).locator(".fl-card").click();
    await page.waitForSelector(".fl-focus[data-show]", { timeout: 8000 });
    await page.waitForTimeout(1500);
    const after = await rectOf(page, ".fl-body");
    check("section mode: focus brings the whole section into view", after.y0 > -2 && after.y1 < 802, `${Math.round(after.y0)}–${Math.round(after.y1)}`);
    await page.screenshot({ path: path.join(out, "section-focus.png") });
    check("section mode: console clean", problems.length === 0, problems.slice(0, 2).join(" | "));
    await context.close();
  }

  if (want("axe")) {
    const axe = fs.readFileSync(path.join(root, "node_modules/axe-core/axe.min.js"), "utf8");
    const run = async (page, label) => {
      await page.evaluate(axe);
      const result = await page.evaluate(async () => {
        const r = await window.axe.run(document, { resultTypes: ["violations"] });
        return r.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.slice(0, 3).map((n) => n.target.join(" ")) }));
      });
      check(`axe, ${label}: no violations`, result.length === 0, result.map((v) => `${v.id} (${v.impact}): ${v.nodes.join(", ")}`).join(" | "));
    };
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      const { context, page } = await open("/", { width, height });
      await run(page, `wall, night, ${width}`);
      await walkUp(page, 2);
      await run(page, `focus, night, ${width}`);
      await page.locator('.fl-tile:not([data-out])').first().click();
      await page.waitForTimeout(350);
      await run(page, `size chosen, night, ${width}`);
      await page.locator(".fl-pill").click();
      await page.waitForSelector('.fl-pill[data-state="added"]');
      await page.locator(".fl-text-button").first().click();
      await page.waitForSelector(".fl-bag[data-open]");
      await page.waitForTimeout(500);
      await run(page, `bag, night, ${width}`);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(400);
      await page.locator(".varsa-switch").click({ force: true });
      await page.waitForTimeout(900);
      await run(page, `focus, day, ${width}`);
      await page.keyboard.press("Escape");
      await page.waitForTimeout(1100);
      await run(page, `wall, day, ${width}`);
      await context.close();
    }
    {
      const { context, page } = await open("/lab?rtl=1");
      await run(page, "wall, RTL");
      await walkUp(page, 2);
      await run(page, "focus, RTL");
      await context.close();
    }
    {
      const { context, page } = await open("/", { noGl: true, wait: "none" });
      await run(page, "wall, no WebGL");
      await page.locator(".fl-link").nth(2).locator(".fl-card").click();
      await page.waitForTimeout(600);
      await run(page, "focus, no WebGL");
      await context.close();
    }
  }

  if (want("contrast")) {
    // Real pixels: the text is made transparent, the page is photographed with everything else as it is, and every
    // pixel behind each line of text is compared with that text's own colour. The worst 1% decides.
    const TEXT = [".fl-eyebrow", ".fl-h1", ".fl-caption-name", ".fl-caption-price", ".fl-hint-fine", ".fl-back-text", ".fl-title", ".fl-series", ".fl-price span", ".fl-price s", ".fl-desc", ".fl-size-head > span:first-child", ".fl-units button", ".fl-view", ".fl-tile", ".fl-pill-label[data-show]", ".fl-reserved", ".fl-text-button", ".fl-details summary", ".fl-bag-title", ".fl-bag-name", ".fl-bag-size", ".fl-bag-price", ".fl-bag-subtotal span", ".fl-bag-subtotal strong", ".fl-checkout", ".fl-bag-demo", ".fl-stepper span", ".varsa-logo", ".varsa-bag"];
    const CONTROLS = [".fl-icon-button", ".fl-tile:not([data-out])", ".fl-stepper"];
    const measure = async (page, state) => {
      const items = await page.evaluate(({ TEXT, CONTROLS }) => {
        const visible = (el) => {
          for (let e = el; e; e = e.parentElement) {
            const c = getComputedStyle(e);
            if (c.visibility === "hidden" || c.display === "none" || Number(c.opacity) < 0.05 || e.inert) return false;
          }
          return true;
        };
        const out = [];
        for (const sel of TEXT) {
          for (const el of document.querySelectorAll(sel)) {
            if (!visible(el)) continue;
            const range = document.createRange();
            range.selectNodeContents(el);
            // Only what can be seen: anything clipped by a scrolling or hiding parent is not on screen.
            let clip = [0, 0, innerWidth, innerHeight];
            for (let e = el; e; e = e.parentElement) {
              const c = getComputedStyle(e);
              if (c.overflowX === "visible" && c.overflowY === "visible") continue;
              const b = e.getBoundingClientRect();
              clip = [Math.max(clip[0], b.left), Math.max(clip[1], b.top), Math.min(clip[2], b.right), Math.min(clip[3], b.bottom)];
            }
            const rects = [...range.getClientRects()]
              .map((r) => [Math.max(r.left, clip[0]), Math.max(r.top, clip[1]), Math.min(r.right, clip[2]), Math.min(r.bottom, clip[3])])
              .filter((r) => r[2] - r[0] > 2 && r[3] - r[1] > 2);
            if (!rects.length || !el.textContent.trim()) continue;
            out.push({ kind: "text", sel, text: el.textContent.trim().slice(0, 24), color: getComputedStyle(el).color, rects });
          }
        }
        // Icons on their own: the back arrow and the walking arrows, against what is behind them.
        for (const el of document.querySelectorAll(".fl-back svg, .fl-icon-button svg")) {
          if (!visible(el)) continue;
          const r = el.getBoundingClientRect();
          if (r.width < 2 || r.bottom < 0 || r.top > innerHeight) continue;
          out.push({ kind: "control", sel: "icon", text: el.parentElement.getAttribute("aria-label") || "back", color: getComputedStyle(el).color, rects: [[r.left, r.top, r.right, r.bottom]] });
        }
        for (const sel of CONTROLS) {
          for (const el of document.querySelectorAll(sel)) {
            if (!visible(el)) continue;
            const r = el.getBoundingClientRect();
            if (r.width < 2 || r.bottom < 0 || r.top > innerHeight) continue;
            out.push({ kind: "control", sel, text: el.getAttribute("aria-label") || el.textContent.trim().slice(0, 12), color: getComputedStyle(el).borderTopColor, rects: [[r.left - 5, r.top + r.height * 0.3, r.left - 2, r.bottom - r.height * 0.3]] });
          }
        }
        return out;
      }, { TEXT, CONTROLS });
      const tag = await page.addStyleTag({ content: ".fl-root *, .varsa *, .fl-root *::after { color: transparent !important; transition: none !important; text-decoration-color: transparent !important; } .fl-root svg *, .varsa svg * { stroke: transparent !important; fill: transparent !important; } .fl-pill-line { opacity: 1; } .fl-tile, .fl-icon-button, .fl-stepper { border-color: transparent !important; }" });
      await page.waitForTimeout(80);
      const shot = (await page.screenshot({ type: "png" })).toString("base64");
      await tag.evaluate((n) => n.remove());
      const result = await page.evaluate(async ({ shot, items }) => {
        const blob = await (await fetch(`data:image/png;base64,${shot}`)).blob();
        const bmp = await createImageBitmap(blob);
        const c = new OffscreenCanvas(bmp.width, bmp.height);
        const g = c.getContext("2d", { willReadFrequently: true });
        g.drawImage(bmp, 0, 0);
        const lin = (v) => {
          const u = v / 255;
          return u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4;
        };
        const lum = (r, g2, b) => 0.2126 * lin(r) + 0.7152 * lin(g2) + 0.0722 * lin(b);
        const parse = (s) => {
          const nums = s.match(/-?[\d.]+/g).map(Number);
          return s.startsWith("color(srgb") ? [nums[0] * 255, nums[1] * 255, nums[2] * 255, nums[3] ?? 1] : [nums[0], nums[1], nums[2], nums[3] ?? 1];
        };
        return items.map((item) => {
          const [cr, cg, cb, ca] = parse(item.color);
          const ratios = [];
          for (const [x0, y0, x1, y1] of item.rects) {
            const X0 = Math.max(0, Math.floor(x0));
            const Y0 = Math.max(0, Math.floor(y0));
            const w = Math.min(bmp.width, Math.ceil(x1)) - X0;
            const h = Math.min(bmp.height, Math.ceil(y1)) - Y0;
            if (w <= 0 || h <= 0) continue;
            const data = g.getImageData(X0, Y0, w, h).data;
            for (let i = 0; i < data.length; i += 4) {
              // A translucent colour lands on the pixel behind it.
              const a = lum(cr * ca + data[i] * (1 - ca), cg * ca + data[i + 1] * (1 - ca), cb * ca + data[i + 2] * (1 - ca));
              const b = lum(data[i], data[i + 1], data[i + 2]);
              ratios.push((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05));
            }
          }
          ratios.sort((p, q) => p - q);
          return { ...item, worst: ratios[Math.floor(ratios.length * 0.01)] ?? 99, least: ratios[0] ?? 99, rects: undefined };
        });
      }, { shot, items });
      let low = 99;
      let lowName = "";
      const bad = [];
      for (const r of result) {
        const need = r.kind === "text" ? 4.5 : 3;
        if (r.kind === "text" && r.worst < low) {
          low = r.worst;
          lowName = `${r.sel} "${r.text}"`;
        }
        if (r.worst < need) bad.push(`${r.sel} "${r.text}" ${r.worst.toFixed(2)}`);
      }
      check(`contrast, ${state}: ${result.length} items`, bad.length === 0, bad.length ? bad.slice(0, 6).join(" | ") : `lowest text ${low.toFixed(2)}, ${lowName}; lowest control ${Math.min(...result.filter((r) => r.kind === "control").map((r) => r.worst), 99).toFixed(2)}`);
    };

    const shoes = ["neon-racer", "court-panel", "red-high", "mesh-runner", "cobalt-runner", "white-trainer", "olive-trail", "black-lace", "lagoon-low", "slate-gym"];
    for (const dayMode of [false, true]) {
      const theme = dayMode ? "day" : "night";
      const { context, page } = await open("/", { width: 1440, height: 900 });
      if (dayMode) {
        await page.locator(".varsa-switch").click();
        await page.waitForTimeout(1200);
      }
      await measure(page, `${theme}, wall at rest`);
      await page.locator(".fl-link").nth(2).locator(".fl-card").hover();
      await page.waitForTimeout(500);
      await measure(page, `${theme}, a shelf lit`);
      await page.mouse.move(5, 5);
      await page.waitForTimeout(500);
      await walkUp(page, 0);
      for (let i = 0; i < shoes.length; i++) {
        await measure(page, `${theme}, focus on ${shoes[i]}`);
        if (i === 0) {
          await page.locator(".fl-pill").click();
          await page.waitForTimeout(250);
          await measure(page, `${theme}, the hint for a size`);
          await page.locator('.fl-tile:not([data-out])').first().click();
          await page.waitForTimeout(250);
          await measure(page, `${theme}, a size chosen, pill ready`);
        }
        if (i < shoes.length - 1) {
          await page.locator(".fl-stage-foot .fl-icon-button").last().click();
          await page.waitForTimeout(1500);
        }
      }
      // Every colour's pill, added and after it.
      for (let i = 0; i < shoes.length; i++) {
        const tile = page.locator('.fl-tile:not([data-out])').first();
        await tile.click();
        await page.locator(".fl-pill").click();
        await page.waitForSelector('.fl-pill[data-state="added"]');
        await page.waitForTimeout(450);
        await measure(page, `${theme}, in the bag, ${shoes[(shoes.length - 1 + i) % shoes.length]}`);
        await page.locator(".fl-stage-foot .fl-icon-button").last().click();
        await page.waitForTimeout(1400);
      }
      await page.locator(".varsa-bag").click();
      await page.waitForTimeout(700);
      await measure(page, `${theme}, the bag open`);
      await context.close();
    }
    {
      const { context, page } = await open("/lab?fail=1");
      await walkUp(page, 2);
      await page.locator('.fl-tile:not([data-out])').first().click();
      await page.locator(".fl-pill").click();
      await page.waitForSelector('.fl-pill[data-state="error"]');
      await page.waitForTimeout(400);
      await measure(page, "night, a rejected add");
      await context.close();
    }
    {
      const { context, page } = await open("/lab?rtl=1");
      await measure(page, "RTL, wall at rest");
      await walkUp(page, 2);
      await measure(page, "RTL, focus");
      await context.close();
    }
    for (const [width, height] of [[390, 844], [1280, 630], [3440, 1440]]) {
      for (const dayMode of [false, true]) {
        const { context, page } = await open("/", { width, height });
        if (dayMode) {
          await page.locator(".varsa-switch").click();
          await page.waitForTimeout(1200);
        }
        const theme = dayMode ? "day" : "night";
        await measure(page, `${theme}, ${width}, wall`);
        await walkUp(page, 2);
        await measure(page, `${theme}, ${width}, focus`);
        await context.close();
      }
    }
    {
      const { context, page } = await open("/", { noGl: true, wait: "none" });
      await measure(page, "no WebGL, wall");
      await page.locator(".fl-link").nth(2).locator(".fl-card").click();
      await page.waitForTimeout(600);
      await measure(page, "no WebGL, focus");
      await context.close();
    }
  }

  if (want("themes")) {
    // Auto follows the host's class, then the system. The server's markup must already be right, before any script.
    for (const scheme of ["light", "dark"]) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: scheme, javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto(`${BASE}/lab?theme=auto`);
      await page.waitForLoadState("load");
      await page.screenshot({ path: path.join(out, `auto-nojs-${scheme}.png`) });
      await context.close();
      const live = await open("/lab?theme=auto", { colorScheme: scheme });
      // This app marks its page dark; a host with no class of its own leaves the choice to the system.
      await live.page.evaluate(() => document.documentElement.classList.remove("dark"));
      await live.page.waitForTimeout(300);
      const name = await live.page.locator(".fl-root").getAttribute("data-fl-theme");
      check(`auto, system ${scheme}: follows the system`, name === (scheme === "dark" ? "night" : "day"), name);
      await walkUp(live.page, 2);
      await buy(live.page, `auto, system ${scheme}`);
      check(`auto, system ${scheme}: console clean`, live.problems.length === 0, live.problems.slice(0, 2).join(" | "));
      await live.context.close();
    }
    {
      const { context, page } = await open("/lab?theme=auto", { colorScheme: "light" });
      await page.evaluate(() => document.documentElement.classList.add("dark"));
      await page.waitForTimeout(300);
      check("auto: the host's dark class beats the system", (await page.locator(".fl-root").getAttribute("data-fl-theme")) === "night");
      await page.evaluate(() => {
        document.documentElement.classList.remove("dark");
        document.documentElement.classList.add("light");
      });
      await page.waitForTimeout(300);
      check("auto: the host's light class", (await page.locator(".fl-root").getAttribute("data-fl-theme")) === "day");
      await context.close();
    }
    for (const [width, height] of [[1440, 900], [390, 844]]) {
      const { context, page, problems } = await open("/", { width, height });
      await page.locator(".varsa-switch").click();
      await page.waitForTimeout(1000);
      await page.screenshot({ path: path.join(out, `day-${width}-rest.png`) });
      await walkUp(page, 5);
      await page.screenshot({ path: path.join(out, `day-${width}-focus.png`) });
      await buy(page, `day at ${width}`);
      check(`day at ${width}: console clean`, problems.length === 0, problems.slice(0, 2).join(" | "));
      await context.close();
    }
    // Buying by finger, on a phone, with real taps.
    {
      const { context, page, problems } = await open("/", { width: 390, height: 844, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
      await page.locator(".fl-link").nth(1).locator(".fl-card").tap();
      await page.waitForSelector(".fl-focus[data-show]", { timeout: 8000 });
      await page.waitForTimeout(1200);
      await page.locator('.fl-tile:not([data-out])').first().tap();
      await page.locator(".fl-pill").tap();
      await page.waitForSelector('.fl-pill[data-state="added"]', { timeout: 4000 });
      await page.locator(".fl-text-button").first().tap();
      await page.waitForSelector(".fl-bag[data-open]");
      check("by finger: a pair goes in the bag", (await page.locator(".fl-bag-line").count()) === 1);
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(out, "phone-bag.png") });
      check("by finger: console clean", problems.length === 0, problems.slice(0, 2).join(" | "));
      await context.close();
    }
  }

  if (want("panel")) {
    // The panel's side of the room, photographed with the words hidden. A neighbour there would be a hard shape.
    for (const [width, height] of SIZES) {
      if (width < 700 || (width < 1100 && height > width * 1.1)) {
        // Stacked: the sheet is solid, so nothing can show through it.
        const { context, page } = await open("/", { width, height });
        await walkUp(page, 0);
        const solid = await page.locator(".fl-panel").evaluate((p) => getComputedStyle(p).backgroundColor);
        const alpha = solid.includes("/") || solid.startsWith("rgba") ? Number(solid.match(/[\d.]+/g).pop()) : 1;
        check(`stacked at ${width}x${height}: the sheet is solid`, alpha === 1, solid);
        await context.close();
        continue;
      }
      for (const dayMode of [false, true]) {
        const { context, page } = await open("/", { width, height });
        if (dayMode) {
          await page.locator(".varsa-switch").click();
          await page.waitForTimeout(1000);
        }
        await walkUp(page, 0);
        let worst = 0;
        let at = "";
        for (let i = 0; i < 10; i++) {
          const panel = await panelRoom(page);
          const tag = await page.addStyleTag({ content: ".fl-focus { visibility: hidden !important; } .varsa-header { visibility: hidden !important; }" });
          await page.waitForTimeout(60);
          const shot = (await page.screenshot()).toString("base64");
          await tag.evaluate((n) => n.remove());
          const range = await page.evaluate(async ({ shot, panel }) => {
            const bmp = await createImageBitmap(await (await fetch(`data:image/png;base64,${shot}`)).blob());
            const c = new OffscreenCanvas(bmp.width, bmp.height);
            const g = c.getContext("2d", { willReadFrequently: true });
            g.drawImage(bmp, 0, 0);
            const d = g.getImageData(Math.floor(panel.x0), Math.floor(panel.y0), Math.floor(panel.x1 - panel.x0), Math.floor(panel.y1 - panel.y0)).data;
            const hist = new Uint32Array(256);
            let n = 0;
            for (let k = 0; k < d.length; k += 4) {
              hist[Math.round(0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2])]++;
              n++;
            }
            let lo = 0;
            let hi = 255;
            for (let seen = 0; seen < n * 0.001; lo++) seen += hist[lo];
            for (let seen = 0; seen < n * 0.001; hi--) seen += hist[hi];
            return hi - lo;
          }, { shot, panel });
          if (range > worst) {
            worst = range;
            at = await page.locator(".fl-title").innerText();
          }
          await page.locator(".fl-stage-foot .fl-icon-button").last().click();
          await page.waitForTimeout(1300);
        }
        check(`no neighbour behind the panel, ${width}x${height}, ${dayMode ? "day" : "night"}`, worst <= 48, `widest range ${worst} levels, on ${at}`);
        await context.close();
      }
    }
  }

  if (want("title")) {
    // The large title against the shoe's own opaque pixels, for every shoe, through the same maths the room uses.
    const esbuild = await import("esbuild");
    const entry = path.join(out, "maths-entry.ts");
    fs.writeFileSync(entry, `export { layoutWall, SHOE_Z } from ${JSON.stringify(path.join(root, "registry/floodlit/layout.ts").replaceAll("\\", "/"))};\nexport { focusFrame, focalLength } from ${JSON.stringify(path.join(root, "registry/floodlit/camera.ts").replaceAll("\\", "/"))};\nexport { varsaShoes } from ${JSON.stringify(path.join(root, "registry/varsa/demo/varsa-data.ts").replaceAll("\\", "/"))};\n`);
    const bundled = path.join(out, "maths.mjs");
    esbuild.buildSync({ entryPoints: [entry], bundle: true, format: "esm", platform: "node", outfile: bundled, logLevel: "silent" });
    const { layoutWall, focusFrame, focalLength, SHOE_Z, varsaShoes } = await import(`file:///${bundled.replaceAll("\\", "/")}?${Date.now()}`);
    const shapes = varsaShoes.map((s) => ({ aspect: s.photo.width / s.photo.height, baseline: s.photo.baseline, contact: s.photo.contact }));
    for (const [width, height] of SIZES) {
      const { context, page } = await open("/", { width, height });
      await walkUp(page, 0);
      const layout = layoutWall(width, shapes);
      let hits = 0;
      let on = "";
      for (let i = 0; i < 10; i++) {
        const name = await page.locator(".fl-title").innerText();
        const index = varsaShoes.findIndex((s) => s.name === name);
        const frame = focusFrame(layout.slots[index], width, height, false, 72);
        const k = focalLength(width) / (frame.pose.z - SHOE_Z);
        const card = layout.slots[index].card;
        const screen = {
          x0: width / 2 + (card.x - frame.pose.x) * k + (frame.pose.shiftX * width) / 2,
          y0: height / 2 + (card.y - frame.pose.y) * k - (frame.pose.shiftY * height) / 2,
          w: card.w * k,
          h: card.h * k,
        };
        const n = await page.evaluate(async ({ src, screen }) => {
          const title = document.querySelector(".fl-title");
          const range = document.createRange();
          range.selectNodeContents(title);
          const rects = [...range.getClientRects()];
          const img = new Image();
          img.src = src;
          await img.decode();
          const c = new OffscreenCanvas(Math.ceil(screen.w), Math.ceil(screen.h));
          const g = c.getContext("2d", { willReadFrequently: true });
          g.drawImage(img, 0, 0, c.width, c.height);
          const d = g.getImageData(0, 0, c.width, c.height).data;
          let count = 0;
          for (const r of rects) {
            for (let y = Math.floor(r.top); y < r.bottom; y += 2) {
              for (let x = Math.floor(r.left); x < r.right; x += 2) {
                const u = Math.floor(x - screen.x0);
                const v = Math.floor(y - screen.y0);
                if (u < 0 || v < 0 || u >= c.width || v >= c.height) continue;
                if (d[(v * c.width + u) * 4 + 3] > 128) count++;
              }
            }
          }
          return count;
        }, { src: varsaShoes[index].photo.src, screen });
        if (n > hits) {
          hits = n;
          on = name;
        }
        await page.locator(".fl-stage-foot .fl-icon-button").last().click();
        await page.waitForTimeout(1200);
      }
      check(`the title clears the shoe, ${width}x${height}, all ten`, hits === 0, hits ? `${hits} samples over ${on}` : "");
      await context.close();
    }
  }

  if (want("jump")) {
    // Two photographs of the same moment, one with the posters and one with the canvas, for jump.py to compare.
    const jump = path.join(out, "jump");
    fs.mkdirSync(jump, { recursive: true });
    const sheet = [];
    for (const [width, height, scroll] of [[1440, 900, 0], [1920, 1080, 0], [1280, 630, 0], [1024, 768, 0], [753, 1000, 0], [390, 844, 0], [390, 844, 420]]) {
      const { context, page } = await open("/", { width, height });
      if (scroll) {
        await page.evaluate((y) => window.scrollTo(0, y), scroll);
        await page.waitForTimeout(500);
      }
      await page.addStyleTag({ content: ".fl-caption, .fl-hint, .fl-heading, .varsa-header { visibility: hidden !important; } .fl-canvas, .fl-poster, .fl-shelf { transition: none !important; }" });
      await page.waitForTimeout(100);
      const name = `${width}x${height}-${scroll}`;
      await page.screenshot({ path: path.join(jump, `${name}-canvas.png`) });
      await page.addStyleTag({ content: ".fl-canvas { opacity: 0 !important; } .fl-poster { opacity: 1 !important; } .fl-shelf { opacity: 0 !important; } .fl-root { background: #808080 !important; }" });
      await page.waitForTimeout(100);
      await page.screenshot({ path: path.join(jump, `${name}-poster.png`) });
      const cards = await page.evaluate(() => [...document.querySelectorAll(".fl-card")].map((c) => {
        const r = c.getBoundingClientRect();
        return [r.left, r.top, r.right, r.bottom];
      }));
      sheet.push({ name, width, height, cards });
      await context.close();
    }
    fs.writeFileSync(path.join(jump, "sheet.json"), JSON.stringify(sheet));
    note("now run scripts/stills/jump.py");
  }

} finally {
  await browser.close();
  next.kill();
}
console.log(`\n${passed} passed, ${failures.length} failed`);
for (const f of failures) console.log(`  FAILED: ${f}`);
if (failures.length) process.exitCode = 1;
