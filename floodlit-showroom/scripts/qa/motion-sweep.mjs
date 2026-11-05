// Every phone and tablet size, moving: the site's preview frame on a computer (mouse and wheel, real scrollbars) and
// the demo page on touch screens (taps, swipes, finger scrolls). Each move is photographed back to back from the moment
// it starts, every still named by its true time since then, so the middle of every move can be looked at, not only
// the ends (a recorded video's frame times proved too loose to line up with the steps).
//   node scripts/qa/motion-sweep.mjs <preview.html> <pictures' public folder> <out-dir> [case ...]
import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const [preview, pictures, out = "motion-sweep", ...only] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const POLICY =
  "sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox; frame-ancestors *; default-src 'none'; " +
  "script-src 'unsafe-inline'; worker-src blob:; style-src 'unsafe-inline' https:; img-src * data: blob:; " +
  "media-src * data: blob:; font-src * data:; connect-src * data:; form-action 'none'";
const types = { ".html": "text/html", ".webp": "image/webp", ".png": "image/png" };
const server = createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (url.pathname === "/preview.html") {
    res.writeHead(200, { "content-type": "text/html", "content-security-policy": POLICY });
    return res.end(readFileSync(preview));
  }
  if (url.pathname === "/site.html") {
    const w = Number(url.searchParams.get("w"));
    const h = Number(url.searchParams.get("h"));
    const src = `/preview.html?demo=default&theme=${url.searchParams.get("theme")}`;
    res.writeHead(200, { "content-type": "text/html" });
    return res.end(`<!doctype html><body style="margin:0;background:#fafafa"><div style="position:relative;height:${h}px;margin-top:40px">
<iframe id="f" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" src="${src}" style="position:absolute;top:0;left:50%;transform:translateX(-50%);width:${w}px;height:${h}px;border:0;border-left:1px solid #ddd;border-right:1px solid #ddd;box-sizing:border-box"></iframe></div></body>`);
  }
  const file = path.join(pictures, decodeURIComponent(url.pathname));
  if (existsSync(file) && statSync(file).isFile()) {
    res.writeHead(200, { "content-type": types[path.extname(file)] ?? "application/octet-stream", "access-control-allow-origin": "*" });
    return res.end(readFileSync(file));
  }
  res.writeHead(404);
  res.end();
}).listen(6702);

// name, kind, frame or window size, theme
const CASES = [
  ["site-phone", "site", 390, 765, "dark"],
  ["site-phone-short", "site", 390, 600, "light"],
  ["site-tablet", "site", 768, 900, "light"],
  ["phone", "touch", 390, 844, "dark"],
  ["phone-small", "touch", 360, 640, "light"],
  ["tablet-tall", "touch", 820, 1180, "dark"],
  ["tablet-wide", "touch", 1180, 820, "light"],
].filter((c) => !only.length || only.includes(c[0]));

const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  ignoreDefaultArgs: ["--hide-scrollbars"],
  args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--enable-webgl", "--use-gl=angle"],
});
let failed = 0;
const summary = [];
const check = (tag, name, ok, extra = "") => {
  if (!ok) failed++;
  const line = `${ok ? "pass" : "FAIL"}  ${tag}: ${name}${extra ? `: ${extra}` : ""}`;
  summary.push(line);
  console.log(line);
};

for (const [tag, kind, w, h, theme] of CASES) {
  const site = kind === "site";
  const size = site ? { width: 1000, height: h + 80 } : { width: w, height: h };
  const context = await browser.newContext({
    viewport: size,
    hasTouch: !site,
    isMobile: !site && w < 1000,
    deviceScaleFactor: site ? 1 : 2,
  });
  const page = await context.newPage();
  const problems = [];
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type()) && !m.text().startsWith("Failed to load resource")) problems.push(m.text().slice(0, 200));
  });
  page.on("pageerror", (e) => problems.push(`pageerror: ${e.message.slice(0, 200)}`));
  const started = Date.now();
  const steps = [];
  const mark = (name) => steps.push({ name, at: (Date.now() - started) / 1000 });
  await page.goto(site ? `http://localhost:6702/site.html?w=${w}&h=${h}&theme=${theme}` : `http://localhost:6702/preview.html?demo=default&theme=${theme}`);
  const frame = site ? await (await page.waitForSelector("#f")).contentFrame() : page.mainFrame();
  const ready = await frame.waitForSelector('.fl-body[data-gl="ready"]', { timeout: 60000 }).then(() => true).catch(() => false);
  check(tag, "the room runs", ready);
  // Long tasks on the room's own thread, from here on.
  await frame.evaluate(() => {
    window.__long = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) window.__long.push(Math.round(e.duration));
    }).observe({ type: "longtask", buffered: false });
    // Each touch: how long the finger was down by the events' own clocks, how late the handlers ran, and where it began.
    // When the tap that opened a shoe came, and when its panel showed, by the page's own clock.
    window.__tapAt = null;
    window.__showAt = null;
    addEventListener("click", () => { if (!document.querySelector(".fl-focus")) { window.__tapAt = performance.now(); window.__showAt = null; } }, true);
    new MutationObserver(() => { if (window.__showAt == null && window.__tapAt != null && document.querySelector(".fl-focus[data-show]")) window.__showAt = performance.now(); }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-show"] });
    window.__touches = [];
    let start = null;
    addEventListener("touchstart", (e) => { start = { t: e.timeStamp, ran: performance.now(), on: e.target.className?.baseVal ?? e.target.className }; }, { capture: true, passive: true });
    addEventListener("touchend", (e) => { if (start) window.__touches.push({ down: Math.round(e.timeStamp - start.t), late: Math.round(performance.now() - e.timeStamp), handled: Math.round(performance.now() - start.ran), on: String(start.on).slice(0, 40) }); start = null; }, { capture: true, passive: true });
    addEventListener("touchcancel", () => { window.__touches.push({ cancelled: true }); start = null; }, { capture: true, passive: true });
  });
  const cdp = await context.newCDPSession(page);
  const box = site ? await (await page.$("#f")).boundingBox() : { x: 0, y: 0, width: w, height: h };
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  // A finger's drag. Each event carries the time a real finger would have given it, 16 ms apart: on a busy machine
  // the dispatch itself is slow, and without these stamps a 0.3 s swipe arrives as a 1.5 s drag.
  const touchDrag = async (x0, y0, x1, y1, ms = 260) => {
    const n = Math.max(6, Math.round(ms / 16));
    const t0 = Date.now() / 1000;
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y: y0 }], timestamp: t0 });
    for (let i = 1; i <= n; i++) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + ((x1 - x0) * i) / n, y: y0 + ((y1 - y0) * i) / n }], timestamp: t0 + (i * ms) / n / 1000 });
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [], timestamp: t0 + (ms + 16) / 1000 });
  };
  const scrollBy = async (dy) => {
    if (site) {
      await page.mouse.move(cx, cy);
      for (let i = 0; i < 6; i++) {
        await page.mouse.wheel(0, dy / 6);
        await page.waitForTimeout(30);
      }
    } else {
      await touchDrag(cx, cy + dy / 2, cx, cy - dy / 2, 320);
    }
  };
  const tap = async (locator) => {
    if (site) await locator.click();
    else await locator.tap();
  };
  const stateOf = () =>
    frame.evaluate(() => ({
      focus: !!document.querySelector(".fl-focus"),
      show: !!document.querySelector(".fl-focus[data-show]"),
      bag: !!document.querySelector(".fl-body[data-bag]"),
      title: document.querySelector(".fl-title")?.textContent ?? null,
      scroll: Math.round(scrollY),
      width: Math.round(document.querySelector(".fl-body").getBoundingClientRect().width),
    }));
  // Stills from the moment a move starts, as fast as the browser gives them, for about 1.3 s.
  const burst = async (name, action) => {
    const t0 = Date.now();
    await action();
    while (Date.now() - t0 < 1300) {
      const t = Date.now() - t0;
      await page.screenshot({ path: path.join(out, `${tag}~${name}~${String(t).padStart(4, "0")}.jpg`), type: "jpeg", quality: 70, clip: site ? box : undefined });
    }
  };
  const until = async (test, limit = 3000) => {
    const t = Date.now();
    while (Date.now() - t < limit) {
      if (test(await stateOf())) return Date.now() - t;
      await page.waitForTimeout(50);
    }
    return -1;
  };

  await page.waitForTimeout(1000);
  const width0 = (await stateOf()).width;
  mark("scroll down");
  await burst("scroll", () => scrollBy(320));
  mark("scroll up");
  await scrollBy(-320);
  await page.waitForTimeout(900);

  mark("open");
  const openAt = Date.now();
  await burst("open", () => tap(frame.locator(".fl-link").nth(2).locator(".fl-card")));
  await until((s) => s.show);
  void openAt;
  const shown = await frame.evaluate(() => (window.__showAt != null && window.__tapAt != null ? Math.round(window.__showAt - window.__tapAt) : -1));
  check(tag, "a tap opens the shoe, panel and all", shown >= 0 && shown < 1600, shown < 0 ? "no panel in 3 s" : `panel at ${shown} ms`);
  check(tag, "the width holds", (await stateOf()).width === width0, `${width0} then ${(await stateOf()).width}`);
  await page.waitForTimeout(900);

  mark("walk along");
  const walkAlong = async () => {
  if (site) await tap(frame.locator(".fl-stage-foot .fl-icon-button").last());
  else {
    // Over the shoe, not the panel: stacked, the shoe is above the sheet; side by side, it is on the left.
    const stackedView = await frame.evaluate(() => document.querySelector(".fl-body").hasAttribute("data-stack"));
    const [from, to] = stackedView ? [0.75, 0.2] : [0.5, 0.08];
    await touchDrag(box.x + box.width * from, box.y + box.height * 0.3, box.x + box.width * to, box.y + box.height * 0.3, 200);
  }
  };
  await burst("along", walkAlong);
  const along = await until((s) => s.title && s.title !== "Korvel high-top" && s.show);
  check(tag, site ? "next walks along" : "a swipe walks along", along >= 0, along < 0 ? "still on the same shoe" : `${along} ms`);
  await page.waitForTimeout(1000);

  mark("back");
  await tap(frame.locator(".fl-stage-foot .fl-icon-button").first());
  await page.waitForTimeout(1100);

  mark("bag");
  const tile = frame.locator(".fl-tile:not([data-out])").first();
  await tap(tile);
  await tap(frame.locator(".fl-pill"));
  const added = await frame.waitForSelector('.fl-pill[data-state="added"]', { timeout: 4000 }).then(() => true).catch(() => false);
  check(tag, "a pair goes in the bag", added);
  await page.waitForTimeout(400);
  mark("bag open");
  await burst("bag-open", () => tap(frame.locator(".varsa-bag")));
  const bagOpen = await until((s) => s.bag, 2000);
  check(tag, "the bag opens", bagOpen >= 0);
  await page.waitForTimeout(900);
  mark("bag close");
  await burst("bag-close", () => page.keyboard.press("Escape"));
  await until((s) => !s.bag, 2000);
  await page.waitForTimeout(800);

  mark("close");
  await burst("close", async () => {
    if (site) await page.keyboard.press("Escape");
    else await touchDrag(box.x + box.width / 2, box.y + box.height * 0.2, box.x + box.width / 2, box.y + box.height * 0.2 + 160, 220);
  });
  const closed = await until((s) => !s.focus, 3000);
  check(tag, site ? "Esc closes" : "a swipe down closes", closed >= 0);
  await page.waitForTimeout(1200);
  const end = await stateOf();
  check(tag, "the wall answers afterwards", !end.focus && end.width === width0, `width ${end.width}`);
  mark("scroll after");
  await scrollBy(320);
  await page.waitForTimeout(800);
  const after = await stateOf();
  if (w < 700) check(tag, "the page scrolls again", after.scroll > 0, `scrollY ${after.scroll}`);
  mark("end");

  const long = await frame.evaluate(() => window.__long);
  const touches = await frame.evaluate(() => window.__touches);
  if (touches.length) console.log(`info  ${tag}: touches ${JSON.stringify(touches)}`);
  check(tag, "console clean", problems.length === 0, problems.slice(0, 2).join(" | "));
  console.log(`info  ${tag}: long tasks ${long.length}, the longest ${Math.max(0, ...long)} ms`);
  writeFileSync(path.join(out, `${tag}.steps.json`), JSON.stringify({ tag, w, h, steps, long, touches }, null, 1));
  await context.close();
}
await browser.close();
server.close();
writeFileSync(path.join(out, "summary.txt"), summary.join("\n") + "\n");
if (failed) process.exitCode = 1;
