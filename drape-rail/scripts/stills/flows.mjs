#!/usr/bin/env node
// P3 and P4 proof: every buying flow driven by real clicks and keys in installed Chrome, each step asserted,
// plus real-time filmstrips of opening, closing and the pan to the tray, with the opacity and clearance
// checks on every captured frame.
//
//   node scripts/stills/flows.mjs                 # light, 1440x900
//   node scripts/stills/flows.mjs --theme dark
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { startSite } from "./site.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  return i < 0 ? fallback : args[i + 1];
};
const theme = opt("--theme", "light");
const W = Number(opt("--w", 1440));
const H = Number(opt("--h", 900));
const out = path.resolve(root, opt("--out", ".review/p3"));
fs.mkdirSync(out, { recursive: true });

const { port, server } = await startSite(root);
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const results = [];
let failed = 0;
const ok = (name, cond, detail = "") => {
  results.push({ name, pass: !!cond, detail });
  if (!cond) failed++;
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail ? `  (${detail})` : ""}`);
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let videoStart = 0;
const windows = [];
let videoPath = null;

// every frame: no garment or accessory layer under opacity 1 (bottom layer of a crossfade), nothing in the
// scene across the header
const frameCheck = () => {
  const bad = [];
  const header = document.querySelector(".hl-bar").getBoundingClientRect();
  for (const el of document.querySelectorAll(".hl-piece")) {
    if (getComputedStyle(el).visibility === "hidden") continue;
    for (let n = el.querySelector(".hl-photo img:first-child"); n && !n.classList.contains("hl"); n = n.parentElement) {
      if (Number(getComputedStyle(n).opacity) < 1) bad.push(`see-through ${n.className || n.tagName}`);
    }
    const r = el.querySelector(".hl-photo").getBoundingClientRect();
    if (r.width && r.top < header.bottom - 0.5 && r.bottom > header.bottom) bad.push("piece over the header");
  }
  for (const img of document.querySelectorAll(".hl-tray-img")) {
    for (let n = img; n && !n.classList.contains("hl"); n = n.parentElement) if (Number(getComputedStyle(n).opacity) < 1) bad.push(`tray see-through ${n.className}`);
  }
  return bad;
};

// Real-time filmstrips from back-to-back CDP captures (much quicker than full screenshots), and
// the checks run inside the page on every animation frame of the same window.
async function filmstrip(page, name, action, ms = 1000) {
  const dir = path.join(out, `${theme}-${name}`);
  fs.mkdirSync(dir, { recursive: true });
  await page.evaluate((src) => {
    const check = new Function(`return (${src})()`);
    window.__checks = [];
    window.__checking = true;
    const loop = () => {
      if (!window.__checking) return;
      window.__checks.push(...check());
      window.__checkFrames = (window.__checkFrames ?? 0) + 1;
      requestAnimationFrame(loop);
    };
    window.__checkFrames = 0;
    requestAnimationFrame(loop);
  }, frameCheck.toString());
  // nothing captures during the move (a capture blocks a 3D page); the run is filmed as a video instead, and
  // the strip is cut from it afterwards by scripts/stills/strip.py
  const t0 = Date.now() - videoStart;
  await action();
  await wait(ms);
  windows.push({ name: `${theme}-${name}`, from: t0 / 1000, to: (Date.now() - videoStart) / 1000 });
  const { checks, n } = await page.evaluate(() => {
    window.__checking = false;
    return { checks: window.__checks, n: window.__checkFrames };
  });
  ok(`${name}: ${n} animation frames checked, all opaque and clear of the header`, checks.length === 0 && n >= 10, checks.slice(0, 3).join("; "));
}

try {
  // a fresh browser pays a one-time warm-up of its GPU on the first 3D page (1 to 5 s of stalled frames here):
  // load the page once, untimed, so the checks below see the page as a returning shopper does
  {
    const warm = await browser.newContext({ viewport: { width: W, height: H } });
    const wp = await warm.newPage();
    await wp.goto(`http://127.0.0.1:${port}/?theme=${theme}&state=live`);
    await wp.waitForFunction("window.__done");
    await wait(2500);
    await warm.close();
  }
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, recordVideo: { dir: path.join(out, "video"), size: { width: W / 2, height: H / 2 } } });
  const page = await ctx.newPage();
  videoStart = Date.now();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const base = `http://127.0.0.1:${port}/?theme=${theme}&state=live`;
  await page.goto(base);
  await page.waitForFunction("window.__done");

  // the queue answers the pointer: a hovered piece turns out with a tag, the panel stays on the front piece (V7)
  const spot = await page.evaluate(() => {
    const want = "3";
    const r = document.querySelector(`.hl-piece[data-i="${want}"] .hl-photo`).getBoundingClientRect();
    for (let fx = 0.9; fx > 0.1; fx -= 0.04) for (let fy = 0.25; fy < 0.75; fy += 0.1) {
      const x = r.left + r.width * fx, y = r.top + r.height * fy;
      if (document.elementFromPoint(x, y)?.closest(".hl-piece")?.getAttribute("data-i") === want) return { x, y };
    }
    return null;
  });
  ok("queue: a queued piece can be pointed at", !!spot);
  if (spot) {
    await page.mouse.move(spot.x, spot.y);
    await wait(500);
    ok("queue: hover tags the piece and the panel stays on the front piece", (await page.evaluate(() => getComputedStyle(document.querySelector(".hl-tag")).visibility)) === "visible" && ((await page.textContent(".hl-rail-panel .hl-name")) ?? "").includes("Lofta"), await page.textContent(".hl-tag"));
    await page.mouse.click(spot.x, spot.y);
    await page.waitForFunction(() => !window.__hl.moving, null, { timeout: 5000 });
    ok("queue: a click on it brings it to the front in one move", (await page.evaluate(() => window.__hl.target)) === 3);
    await page.click('.hl-arrow[aria-label="Previous piece"]');
    await page.click('.hl-arrow[aria-label="Previous piece"]');
    await page.click('.hl-arrow[aria-label="Previous piece"]');
    await page.waitForFunction(() => !window.__hl.moving, null, { timeout: 5000 });
    await page.mouse.move(5, 500);
    await wait(300);
  }

  // the endless rail (polish): no arrow is ever disabled, Previous from the first piece is the last, Next from the
  // last is the first, Home and End go to the first and the last, and the counter follows
  const counter = () => page.evaluate(() => document.querySelector(".hl-rail-panel .hl-counter")?.textContent?.trim());
  const settled = () => page.waitForFunction(() => !window.__hl.moving, null, { timeout: 5000 });
  ok("loop: no arrow disabled on the first piece", (await page.locator('.hl-rail-panel .hl-arrow[aria-disabled="true"]').count()) === 0);
  await page.click('.hl-arrow[aria-label="Previous piece"]');
  await settled();
  await wait(350);
  ok("loop: Previous from the first piece is the last", (await counter()) === "14 / 14", await counter());
  ok("loop: no arrow disabled on the last piece", (await page.locator('.hl-rail-panel .hl-arrow[aria-disabled="true"]').count()) === 0);
  await page.click('.hl-arrow[aria-label="Next piece"]');
  await settled();
  await wait(350);
  ok("loop: Next from the last piece is the first", (await counter()) === "1 / 14", await counter());
  await page.keyboard.press("End");
  await settled();
  await wait(350);
  ok("loop: End goes to the last piece, one step back", (await counter()) === "14 / 14" && Math.abs((await page.evaluate(() => window.__hl.pos))) <= 1.001, await counter());
  await page.keyboard.press("Home");
  await settled();
  await wait(350);
  ok("loop: Home goes to the first piece", (await counter()) === "1 / 14", await counter());
  await page.mouse.move(5, 500);

  // opening, as a filmstrip
  await filmstrip(page, "open", () => page.click(".hl-see"), 1000);
  ok("open: the detail is a dialog", await page.locator('.hl-detail[role="dialog"]').count());
  ok("open: the URL names the piece", page.url().includes("piece=lofta-cropped-puffer"), page.url());
  ok("open: focus is on Back to the rail", (await page.evaluate(() => document.activeElement?.className)) === "hl-back");
  await page.waitForFunction(() => !window.__hl.moving, null, { timeout: 5000 });
  ok("open: the queue has left (only the front piece is drawn)", (await page.evaluate(() => [...document.querySelectorAll(".hl-piece")].filter((e) => getComputedStyle(e).visibility !== "hidden").length)) === 1);

  // gallery
  await page.click('.hl-tab:has-text("Back")');
  await wait(450);
  ok("gallery: Back shows the back", (await page.getAttribute(".hl-g-img:not([data-out])", "alt"))?.includes("back"));
  await page.click('.hl-tab:has-text("Up close")');
  await wait(450);
  const fr = await page.locator(".hl-gallery-frame").boundingBox();
  await page.mouse.click(fr.x + fr.width * 0.5, fr.y + fr.height * 0.45);
  await wait(250);
  ok("zoom: a click on the close-up zooms in", await page.locator(".hl-gallery-frame[data-zoom]").count());
  await page.keyboard.press("Escape");
  await wait(100);
  ok("Esc: closes the zoom first, the detail stays", (await page.locator(".hl-gallery-frame[data-zoom]").count()) === 0 && (await page.locator(".hl-detail").count()) === 1);

  // colour
  await page.click('.hl-detail .hl-swatch:has-text("Ice")');
  await wait(600);
  const front = await page.evaluate(() => [...document.querySelectorAll('.hl-piece[data-i="0"] .hl-photo-img')].pop()?.getAttribute("src"));
  ok("colour: the front piece crossfades to ice", front?.includes("g01b"), front);

  // sizes and the pill
  await page.locator(".hl-detail .hl-size", { hasText: /^M/ }).click({ force: true }); // aria-disabled, yet focusable on purpose
  ok("sold out: M explains itself", ((await page.textContent(".hl-detail .hl-size-note")) ?? "").includes("sold out"));
  await page.locator(".hl-detail .hl-size", { hasText: /^S/ }).click();
  ok("pill: Add to bag once a size is chosen", ((await page.textContent(".hl-detail .hl-pill")) ?? "").includes("Add to bag"));
  await page.click(".hl-detail .hl-pill");
  await wait(150);
  const mid = await page.textContent(".hl-detail .hl-pill");
  await wait(700);
  ok("pill: In your bag after adding", ((await page.textContent(".hl-detail .hl-pill")) ?? "").includes("In your bag"), `mid: ${mid}`);
  ok("bag: the count is 1", ((await page.textContent(".hl-bag-count")) ?? "").includes("1"));

  // size guide
  await page.click('.hl-detail .hl-link:has-text("Size guide")');
  await wait(500);
  ok("size guide: a sheet", await page.locator('.hl-overlay[data-kind="guide"][data-shown]').count());
  await page.click('.hl-units button:has-text("in")');
  ok("size guide: inches", ((await page.textContent(".hl-table tbody tr td")) ?? "").trim() === "41", await page.textContent(".hl-table tbody tr td"));
  await page.keyboard.press("Escape");
  await wait(420);
  ok("Esc: closes the size guide, the detail stays", (await page.locator('.hl-overlay[data-kind="guide"]').count()) === 0 && (await page.locator(".hl-detail").count()) === 1);

  // closing, as a filmstrip
  await filmstrip(page, "close", () => page.keyboard.press("Escape"), 900);
  ok("Esc: closes the detail", (await page.locator(".hl-detail").count()) === 0);
  ok("close: the URL is clean again", !page.url().includes("piece="), page.url());
  ok("close: focus returns to the piece", (await page.evaluate(() => document.activeElement?.className)) === "hl-piece");

  // browser back
  await page.click(".hl-see");
  await wait(800);
  await page.goBack();
  await wait(800);
  ok("browser back: closes the detail", (await page.locator(".hl-detail").count()) === 0);

  // the bag
  await page.click(".hl-bag-button");
  await wait(500);
  ok("bag: a sheet with one line", (await page.locator(".hl-bag-line").count()) === 1);
  await page.click('.hl-qty button[aria-label="One more"]');
  ok("bag: quantity 2, subtotal doubles", ((await page.textContent(".hl-subtotal")) ?? "").includes("298"), await page.textContent(".hl-subtotal"));
  await page.click('.hl-bag-line .hl-link');
  ok("bag: removed, empty", ((await page.textContent(".hl-sheet")) ?? "").includes("Nothing in your bag"));
  await page.keyboard.press("Escape");
  await wait(450);

  // wear it with: from the detail to the tray, the piece chosen
  await page.click(".hl-see");
  await wait(800);
  await filmstrip(page, "wear-with-pan", () => page.click('.hl-wear-item:has-text("Tolva")'), 1500);
  ok("wear it with: the tray, with the sunglasses chosen", ((await page.textContent(".hl-acc-panel .hl-name")) ?? "").includes("Tolva"));
  ok("wear it with: the category switched", (await page.getAttribute(".hl", "data-category")) === "accessories");
  const before = await page.evaluate(() => [...document.querySelectorAll(".hl-tray-piece")].findIndex((e) => e.hasAttribute("data-chosen")));
  await page.keyboard.press("ArrowRight");
  await wait(300);
  const after = await page.evaluate(() => [...document.querySelectorAll(".hl-tray-piece")].findIndex((e) => e.hasAttribute("data-chosen")));
  const count = await page.locator(".hl-tray-piece").count();
  ok("tray: → chooses the next piece", after === (before + 1) % count, `${before} → ${after}`);
  ok("tray: the chosen piece stays lifted and marked", (await page.locator(".hl-tray-piece[data-chosen]").count()) === 1);
  await page.keyboard.press("Escape");
  await wait(500);
  ok("tray: Esc closes the panel", (await page.locator(".hl-acc-panel").count()) === 0);
  const trayBox = await page.locator(".hl-tray").boundingBox();
  ok("tray: about 60% of a 1440 px window", Math.abs(trayBox.width / W - 0.6) < 0.08, `${(trayBox.width / W * 100).toFixed(1)}%`);
  const third = page.locator(".hl-tray-link").nth(2);
  await third.hover();
  await wait(400);
  ok("tray: hover lifts the piece and tags it", (await page.locator(".hl-tray-piece[data-hover]").count()) === 1 && ((await page.textContent(".hl-tray-tag")) ?? "").includes("€"), await page.textContent(".hl-tray-tag"));
  await third.click();
  await wait(700);
  await page.goBack();
  await wait(600);
  ok("tray: browser back closes the panel", (await page.locator(".hl-acc-panel").count()) === 0);
  await filmstrip(page, "pan-back", () => page.click('.hl-switch-item:has-text("Clothing")'), 1100);
  ok("pan: back to the rail", (await page.getAttribute(".hl", "data-category")) === "clothing");

  // deep link
  await page.goto(`http://127.0.0.1:${port}/?theme=${theme}&state=live&piece=dunmo-boxy-leather-jacket`);
  await page.waitForFunction("window.__done");
  await wait(300);
  ok("deep link: opens the piece", ((await page.textContent(".hl-detail .hl-name")) ?? "").includes("Dunmo"));

  // a rejected add keeps the size and says so
  await page.goto(`http://127.0.0.1:${port}/?theme=${theme}&state=live&fail=1`);
  await page.waitForFunction("window.__done");
  await page.locator(".hl-rail-panel .hl-size", { hasText: /^S/ }).click();
  await page.click(".hl-rail-panel .hl-pill");
  await wait(800);
  ok("failed add: the message, the size kept", ((await page.textContent(".hl-rail-panel .hl-pill")) ?? "").includes("Could not add") && (await page.locator('.hl-rail-panel .hl-size[aria-checked="true"]').count()) === 1);

  ok("console: no errors", errors.length === 0, errors.slice(0, 3).join(" | "));
  const video = page.video();
  await ctx.close();
  videoPath = video ? await video.path() : null;
} finally {
  await browser.close();
  server.close();
}
fs.writeFileSync(path.join(out, `${theme}-flows.json`), JSON.stringify({ results, video: videoPath, windows }, null, 1));
console.log(`${results.length - failed}/${results.length} passed`);
process.exitCode = failed ? 1 : 0;
