// P3 proofs in installed Chrome on a production build: the journey there and back, frame by frame.
//   node scripts/qa/journey.mjs [base-url] [out-dir] [--headed]
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const base = args[0] ?? "http://localhost:6700";
const out = args[1] ?? "qa-output";
const headed = process.argv.includes("--headed");
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: !headed, args: ["--disable-background-timer-throttling"] });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();
const problems = [];
page.on("console", (m) => {
  if (["error", "warning"].includes(m.type())) problems.push(`${m.type()}: ${m.text()}`);
});
page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));

const percentile = (list, p) => {
  const sorted = [...list].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] ?? 0;
};

/** One sample per frame: where the shoe is, and how much of the wall can be seen. */
const installProbe = () =>
  page.evaluate(() => {
    const probe = (window.__j = { frames: [], running: false, shift: 0, clickAt: 0 });
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) if (!e.hadRecentInput) probe.shift += e.value;
    }).observe({ type: "layout-shift", buffered: false });
    document.addEventListener("click", (e) => (probe.clickAt = e.timeStamp), true);
    document.addEventListener("keydown", (e) => (probe.clickAt = e.timeStamp), true);
    let last = performance.now();
    const tick = (now) => {
      if (probe.running) {
        const shoe = document.querySelector(".pw-dshoe");
        const rect = shoe?.getBoundingClientRect();
        const bg = document.querySelector(".pw-detail-bg");
        const slots = [...document.querySelectorAll(".pw-wall > .pw-slot")].filter((s) => s.dataset.slug !== probe.slug);
        const seen = slots.reduce((sum, s) => sum + Number(getComputedStyle(s).opacity), 0) / Math.max(1, slots.length);
        const cover = bg ? Number(getComputedStyle(bg).opacity) : 0;
        const source = document.querySelector(`.pw-slot[data-slug="${probe.slug}"]`);
        probe.frames.push({
          now,
          dt: now - last,
          width: rect?.width ?? 0,
          bottom: rect?.bottom ?? 0,
          x: rect ? rect.left + rect.width / 2 : 0,
          strength: seen * (1 - cover),
          // The strongest of the stage's own controls: back, previous and next, the views.
          controls: Math.max(0, ...[...document.querySelectorAll(".pw-back, .pw-nav, .pw-views")].map((el) => Number(getComputedStyle(el).opacity))),
          away: source?.dataset.away === "true",
          open: !!shoe,
          scrollY: window.scrollY,
        });
      }
      last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });

const startSampling = (slug) =>
  page.evaluate((s) => {
    window.__j.frames = [];
    window.__j.slug = s;
    window.__j.running = true;
    window.__j.shift = 0;
  }, slug);

const stopSampling = () =>
  page.evaluate(() => {
    window.__j.running = false;
    return { frames: window.__j.frames, clickAt: window.__j.clickAt, shift: window.__j.shift };
  });

const report = {};
const viewsOnly = process.argv.includes("--views");
const save = () => writeFileSync(join(out, "journey.json"), JSON.stringify(report, null, 1));
const load = async (path = "/") => {
  await page.goto(base + path, { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  await installProbe();
};

function summariseOpen(data, slotRect) {
  const frames = data.frames.filter((f) => f.open);
  const full = frames.at(-1)?.width ?? 0;
  const firstMove = frames.find((f) => Math.abs(f.bottom - frames[0].bottom) + Math.abs(f.x - frames[0].x) > 0.3);
  let landed = frames.at(-1);
  for (let i = frames.length - 1; i > 0; i--) {
    if (Math.abs(frames[i].width - frames[i - 1].width) + Math.abs(frames[i].bottom - frames[i - 1].bottom) > 0.2) {
      landed = frames[i];
      break;
    }
  }
  // How close to full size, against how much of the wall still shows.
  const start = slotRect.width;
  let worst = 0;
  for (const f of frames) {
    const grown = (f.width - start) / Math.max(1, full - start);
    if (grown > 0.7) worst = Math.max(worst, f.strength);
  }
  const dts = data.frames.map((f) => f.dt);
  // While the wall can still be seen, the controls must not sit over it.
  const overWall = frames.filter((f) => f.strength > 0.02);
  return {
    controlsOverWall: +Math.max(0, ...overWall.map((f) => f.controls)).toFixed(3),
    controlsAtEnd: +(frames.at(-1)?.controls ?? 0).toFixed(3),
    firstFrameAfterClickMs: +(frames[0]?.now - data.clickAt).toFixed(1),
    firstMoveAfterClickMs: firstMove ? +(firstMove.now - data.clickAt).toFixed(1) : null,
    travelMs: +(landed.now - frames[0].now).toFixed(0),
    startWidth: +frames[0].width.toFixed(1),
    expectedStartWidth: +start.toFixed(1),
    fullWidth: +full.toFixed(1),
    worstWallStrengthWhileLarge: +worst.toFixed(3),
    p95: +percentile(dts, 0.95).toFixed(1),
    longFrames50: dts.filter((d) => d >= 50).length,
    worst: +Math.max(...dts).toFixed(1),
    cls: +data.shift.toFixed(4),
  };
}

function summariseClose(data) {
  const frames = data.frames.filter((f) => f.open);
  const start = frames[0];
  const end = frames.at(-1);
  let worst = 0;
  const full = start.width;
  const small = end.width;
  for (const f of frames) {
    const grown = (f.width - small) / Math.max(1, full - small);
    if (grown > 0.7) worst = Math.max(worst, f.strength);
  }
  const dts = data.frames.map((f) => f.dt);
  const overWall = frames.filter((f) => f.strength > 0.02);
  return {
    controlsOverWall: +Math.max(0, ...overWall.map((f) => f.controls)).toFixed(3),
    closeMs: +(end.now - start.now).toFixed(0),
    worstWallStrengthWhileLarge: +worst.toFixed(3),
    wallStrengthAtLanding: +end.strength.toFixed(3),
    slotEmptyUntilLanding: frames.every((f) => f.away),
    p95: +percentile(dts, 0.95).toFixed(1),
    longFrames50: dts.filter((d) => d >= 50).length,
    worst: +Math.max(...dts).toFixed(1),
    cls: +data.shift.toFixed(4),
  };
}

const slotOf = async (index) => {
  const slot = page.locator(".pw-wall > .pw-slot").nth(index);
  const slug = await slot.getAttribute("data-slug");
  const box = await slot.locator(".pw-stage").boundingBox();
  return { slot, slug, box };
};

// ---------- There and back, twice, so the first open is measured as well as a later one.
await load();
for (const [round, index] of viewsOnly ? [] : [
  ["first", 0],
  ["second", 3],
]) {
  const { slot, slug, box } = await slotOf(index);
  const scrollBefore = await page.evaluate(() => window.scrollY);
  await startSampling(slug);
  await slot.locator(".pw-link").click({ position: { x: box.width / 2, y: box.height / 2 } });
  await page.waitForTimeout(1500);
  const opened = await stopSampling();
  report[`open-${round}`] = summariseOpen(opened, box);
  report[`open-${round}`].url = new URL(page.url()).search;
  report[`open-${round}`].focusOn = await page.evaluate(() => document.activeElement?.className);
  await page.screenshot({ path: join(out, `detail-${round}.png`) });

  await startSampling(slug);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1100);
  const closed = await stopSampling();
  report[`close-${round}`] = summariseClose(closed);
  report[`close-${round}`].url = new URL(page.url()).search;
  report[`close-${round}`].focusBackOn = await page.evaluate(() => document.activeElement?.closest?.(".pw-slot")?.dataset.slug ?? document.activeElement?.tagName);
  report[`close-${round}`].expected = slug;
  report[`close-${round}`].scrollMoved = (await page.evaluate(() => window.scrollY)) - scrollBefore;
  report[`close-${round}`].wallInert = await page.evaluate(() => document.querySelector("section.pw-root")?.hasAttribute("inert"));
}

// ---------- Frames around the middle of the journey, for the eye.
if (!viewsOnly) {
  const { slot, slug, box } = await slotOf(2);
  await startSampling(slug);
  await slot.locator(".pw-link").click({ position: { x: box.width / 2, y: box.height / 2 } });
  for (const at of [120, 200, 200]) {
    await page.waitForTimeout(at);
    await page.screenshot({ path: join(out, `journey-${at}-${Date.now() % 1000}.png`) });
  }
  await page.waitForTimeout(800);
  await stopSampling();
  await page.keyboard.press("Escape");
  await page.waitForTimeout(800);
}

// ---------- A real link stays a real link.
if (!viewsOnly) {
  const { slot } = await slotOf(1);
  const [popup] = await Promise.all([
    context.waitForEvent("page", { timeout: 4000 }).catch(() => null),
    slot.locator(".pw-link").click({ modifiers: ["Control"] }),
  ]);
  report.ctrlClickOpensTab = !!popup;
  report.ctrlClickLeftWallClosed = (await page.locator(".pw-detail").count()) === 0;
  await popup?.close();
}

// ---------- Browser back, reload, deep link.
if (!viewsOnly) {
  const { slot, slug, box } = await slotOf(1);
  await slot.locator(".pw-link").click({ position: { x: box.width / 2, y: box.height / 2 } });
  await page.waitForTimeout(900);
  const openUrl = new URL(page.url()).search;
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  const afterReload = await page.locator(".pw-detail").count();
  const heading = await page.locator(".pw-dname").textContent().catch(() => null);
  await page.screenshot({ path: join(out, "deep-link.png") });
  report.deepLink = { openUrl, afterReload, heading, slug, transform: await page.evaluate(() => getComputedStyle(document.querySelector(".pw-dshoe")).transform) };
  await page.keyboard.press("Escape");
  await page.waitForTimeout(800);
  report.deepLink.closedByEsc = (await page.locator(".pw-detail").count()) === 0;
  report.deepLink.urlAfterEsc = new URL(page.url()).search;
  report.deepLink.focusBack = await page.evaluate(() => document.activeElement?.closest?.(".pw-slot")?.dataset.slug ?? document.activeElement?.tagName);

  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const again = await slotOf(4);
  await again.slot.locator(".pw-link").click({ position: { x: again.box.width / 2, y: again.box.height / 2 } });
  await page.waitForTimeout(900);
  await page.goBack();
  await page.waitForTimeout(900);
  report.browserBack = {
    closed: (await page.locator(".pw-detail").count()) === 0,
    url: new URL(page.url()).search,
    focusBack: await page.evaluate(() => document.activeElement?.closest?.(".pw-slot")?.dataset.slug ?? document.activeElement?.tagName),
    expected: again.slug,
  };
  await page.goForward();
  await page.waitForTimeout(800);
  report.browserForwardOpens = (await page.locator(".pw-detail").count()) === 1;
  await page.keyboard.press("Escape");
  await page.waitForTimeout(800);
}

// ---------- Previous and next.
if (!viewsOnly) {
  const { slot, box } = await slotOf(0);
  await slot.locator(".pw-link").click({ position: { x: box.width / 2, y: box.height / 2 } });
  await page.waitForTimeout(900);
  const names = [await page.locator(".pw-dname").textContent()];
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(160);
  await page.screenshot({ path: join(out, "walk-on.png") });
  await page.waitForTimeout(500);
  names.push(await page.locator(".pw-dname").textContent());
  const img = await page.locator(".pw-dcam .pw-img").first().getAttribute("src");
  await page.keyboard.press("ArrowLeft");
  await page.waitForTimeout(600);
  names.push(await page.locator(".pw-dname").textContent());
  await page.locator(".pw-nav-next").click();
  await page.waitForTimeout(600);
  names.push(await page.locator(".pw-dname").textContent());
  const url = new URL(page.url()).search;
  await page.keyboard.press("Escape");
  await page.waitForTimeout(900);
  report.prevNext = {
    names,
    url,
    secondImage: img,
    focusBack: await page.evaluate(() => document.activeElement?.closest?.(".pw-slot")?.dataset.slug ?? document.activeElement?.tagName),
    awayLeft: await page.evaluate(() => document.querySelectorAll('.pw-slot[data-away="true"]').length),
    strays: await page.evaluate(() => document.querySelectorAll(".pw-dshoe").length),
  };
}

// ---------- Views and zoom: sharpness at this screen's real pixels.
for (const dpr of process.argv.includes("--quick") ? [] : [1, 2]) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: dpr });
  const p = await ctx.newPage();
  await p.goto(base + "/", { waitUntil: "networkidle" });
  await p.waitForTimeout(500);
  const shoes = [];
  // The five shoes with views, and one of each smaller source. On a dense screen, one of each size.
  // On this 7.7 GB laptop a long run of 2000 px pictures once ended in "Page crashed" with 1 GB free;
  // twelve round trips on their own showed no growth (leak.mjs), so each shoe gets its own page load.
  const picks = dpr === 1
    ? ["korrel-court-high", "tarnel-studio-trainer", "brask-court-low", "halder-gym-trainer", "vensa-mesh-runner", "vensa-tempo-runner", "tarnel-everyday-knit"]
    : ["korrel-court-high", "vensa-tempo-runner", "tarnel-everyday-knit"];
  for (const i of picks) {
    await p.goto(base + "/", { waitUntil: "networkidle" });
    await p.waitForTimeout(300);
    const slot = p.locator(`.pw-wall > .pw-slot[data-slug="${i}"]`);
    await slot.scrollIntoViewIfNeeded();
    await p.waitForTimeout(150);
    const box = await slot.locator(".pw-stage").boundingBox();
    await slot.locator(".pw-link").click({ position: { x: box.width / 2, y: box.height / 2 } });
    await p.waitForTimeout(1050);
    const row = { name: await p.locator(".pw-dname").textContent(), views: [] };
    const buttons = p.locator(".pw-view");
    const n = await buttons.count();
    for (let v = 0; v < n; v++) {
      await buttons.nth(v).click();
      await p.waitForTimeout(720);
      await p.screenshot({ path: join(out, `view-${dpr}x-${i}-${v}.png`) });
      row.views.push(
        await p.evaluate(() => {
          const cam = document.querySelector(".pw-dcam");
          const large = cam.querySelector(".pw-dlarge");
          const rect = cam.getBoundingClientRect();
          return {
            label: document.querySelector('.pw-view[aria-pressed="true"] .pw-view-label')?.textContent,
            pixelsPerDot: +(large.naturalWidth / (rect.width * devicePixelRatio)).toFixed(2),
            natural: large.naturalWidth,
          };
        }),
      );
    }
    await buttons.nth(0).click().catch(() => undefined);
    await p.waitForTimeout(650);
    const cam = await p.locator(".pw-dcam").boundingBox();
    const cursors = await p.evaluate(() => ({ shoe: getComputedStyle(document.querySelector(".pw-dcam")).cursor, stage: getComputedStyle(document.querySelector(".pw-dview")).cursor }));
    await p.mouse.move(cam.x + cam.width * 0.5, cam.y + cam.height * 0.5);
    await p.mouse.down();
    await p.mouse.up();
    await p.waitForTimeout(700);
    await p.mouse.move(cam.x + cam.width * 0.3, cam.y + cam.height * 0.4, { steps: 6 });
    await p.waitForTimeout(500);
    row.zoom = await p.evaluate(() => {
      const c = document.querySelector(".pw-dcam");
      const large = c.querySelector(".pw-dlarge");
      const rect = c.getBoundingClientRect();
      return { pixelsPerDot: +(large.naturalWidth / (rect.width * devicePixelRatio)).toFixed(2), natural: large.naturalWidth, zoomed: c.dataset.zoomed };
    });
    row.cursors = cursors;
    if (row.zoom.zoomed) await p.screenshot({ path: join(out, `zoom-${dpr}x-${i}.png`) });
    await p.keyboard.press("Escape");
    await p.waitForTimeout(row.zoom.zoomed ? 650 : 900);
    row.escClosesZoomFirst = !row.zoom.zoomed || (await p.locator(".pw-detail").count()) === 1;
    if (row.zoom.zoomed) {
      await p.keyboard.press("Escape");
      await p.waitForTimeout(800);
    }
    row.closes = (await p.locator(".pw-detail").count()) === 0;
    shoes.push(row);
    report[`views-${dpr}x`] = shoes;
    save();
    console.error(`${dpr}x ${i} ${row.name} z=${row.zoom.pixelsPerDot} ${row.zoom.zoomed ?? "no zoom"}`);
  }
  await ctx.close();
}

// ---------- A short window: 1280×630, the height left with toolbars at 125%.
if (!viewsOnly) {
  await page.setViewportSize({ width: 1280, height: 630 });
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const { slot, box } = await slotOf(0);
  await slot.locator(".pw-link").click({ position: { x: box.width / 2, y: box.height / 2 } });
  await page.waitForTimeout(1100);
  await page.screenshot({ path: join(out, "short-1280x630.png") });
  report.short = await page.evaluate(() => {
    const s = document.querySelector(".pw-dshoe").getBoundingClientRect();
    const v = document.querySelector(".pw-dview").getBoundingClientRect();
    const r = document.querySelector(".pw-rail").getBoundingClientRect();
    const i = document.querySelector(".pw-dcam .pw-img").getBoundingClientRect();
    return { shoeTop: i.top, viewTop: v.top, soleBottom: s.bottom, railTop: r.top, fits: i.top >= v.top };
  });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(700);
}

report.problems = problems;
writeFileSync(join(out, "journey.json"), JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
await browser.close();
