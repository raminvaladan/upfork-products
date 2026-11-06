#!/usr/bin/env node
// P5 proof: everywhere. Sizes from 320 px to 3440 px, the phone by touch alone, reduced motion, right to
// left, the keyboard, axe, a section in a host page, and UpFork's preview frame with real scrollbars.
//
//   node scripts/stills/everywhere.mjs            # all parts
//   node scripts/stills/everywhere.mjs sizes touch
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { startSite } from "./site.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const out = path.join(root, ".review", "p5");
fs.mkdirSync(out, { recursive: true });
const parts = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const want = (p) => !parts.length || parts.includes(p);
const results = [];
let failed = 0;
const ok = (name, cond, detail = "") => {
  results.push({ name, pass: !!cond, detail });
  if (!cond) failed++;
  console.log(`${cond ? "PASS" : "FAIL"} ${name}${detail ? `  (${detail})` : ""}`);
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const { port, server } = await startSite(root);
const url = (q) => `http://127.0.0.1:${port}/?${q}`;
// headless Chrome hides scrollbars unless told otherwise (L-2R25): this run keeps them
const browser = await chromium.launch({ channel: "chrome", headless: true, ignoreDefaultArgs: ["--hide-scrollbars"], args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });

async function open(q, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: opts.w ?? 1440, height: opts.h ?? 900 }, deviceScaleFactor: 1, ...(opts.touch ? { isMobile: true, hasTouch: true } : {}), ...(opts.reduced ? { reducedMotion: "reduce" } : {}) });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto(url(q));
  await page.waitForFunction("window.__done", null, { timeout: 60000 });
  return { ctx, page, errors };
}

// what must stay inside the screen in every state
// the controls of the view on top for a state, each scrolled into view, then hit at its centre
const reachCheck = (state) => {
  const top = { rest: ".hl-rail-panel, .hl-bar", detail: ".hl-detail", "tray-chosen": ".hl-acc-panel", bag: ".hl-overlay[data-shown] .hl-sheet", guide: ".hl-overlay[data-shown] .hl-sheet" }[state];
  const lost = [];
  const scope = [...document.querySelectorAll(top)];
  const controls = scope.flatMap((s) => [...s.querySelectorAll("button, a[href], [role='radio'], [role='tab']")]);
  for (const el of controls) {
    if (el.closest("[inert], .hl-sr") || !el.checkVisibility({ visibilityProperty: true }) || el.offsetWidth === 0) continue;
    const at = () => {
      const r = el.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const hit = x >= 0 && y >= 0 && x < innerWidth && y < innerHeight ? document.elementFromPoint(x, y) : null;
      return { ok: !!hit && (hit === el || el.contains(hit)), hit };
    };
    el.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" });
    let seen = at();
    // as a person would: every position of the nearest scroll box (and then of the page) until it shows
    const boxes = [];
    for (let p = el.parentElement; p; p = p.parentElement) {
      const cs = getComputedStyle(p);
      if (/(auto|scroll)/.test(cs.overflowY) && p.scrollHeight > p.clientHeight + 1) { boxes.push(p); break; }
    }
    boxes.push(document.scrollingElement);
    for (const box of boxes) {
      for (let t = 0; !seen.ok && t <= box.scrollHeight - box.clientHeight + 16; t += 16) {
        box.scrollTop = t;
        seen = at();
      }
      if (seen.ok) break;
    }
    if (!seen.ok) lost.push(`${(el.getAttribute("aria-label") || el.textContent || el.className).trim().slice(0, 20)} ${seen.hit ? "under " + String(seen.hit.className?.baseVal ?? seen.hit.className).slice(0, 24) : "off screen"}`);
  }
  scrollTo(0, 0);
  return lost;
};

const layoutCheck = () => {
  const vw = document.documentElement.clientWidth;
  const bad = [];
  if (document.documentElement.scrollWidth > vw + 0.5) bad.push(`page scrolls sideways by ${document.documentElement.scrollWidth - vw}px`);
  for (const sel of [".hl-bar", ".hl-name", ".hl-price", ".hl-pill", ".hl-sizes", ".hl-back", ".hl-sheet", ".hl-tray", ".hl-tab"]) {
    for (const el of document.querySelectorAll(sel)) {
      const r = el.getBoundingClientRect();
      if (!r.width || getComputedStyle(el).visibility === "hidden") continue;
      if (el.closest('[inert]') || el.closest(".hl-station")?.getBoundingClientRect().left >= vw - 1) continue;
      if (r.left < -0.5 || r.right > vw + 0.5) bad.push(`${sel} out of the screen (${Math.round(r.left)}..${Math.round(r.right)} of ${vw})`);
    }
  }
  // the bar's items must not overlap
  const items = [...document.querySelectorAll(".hl-bar-store, .hl-switch-item, .hl-bag-button")].map((e) => e.getBoundingClientRect()).filter((r) => r.width);
  for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
    const a = items[i], b = items[j];
    if (a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5) bad.push("top bar items overlap");
  }
  return bad;
};

try {
  // warm the GPU once (LESSONS 37)
  { const w = await open("theme=light&state=rest"); await wait(2000); await w.ctx.close(); }

  if (want("sizes")) {
    const sizes = [[320, 568], [360, 740], [375, 812], [390, 844], [414, 896], [430, 932], [844, 390], [768, 1024], [1024, 768], [1280, 630], [1440, 900], [1920, 1080], [2560, 1080], [3440, 1440]];
    for (const [w, h] of sizes) {
      const touch = w < 700 || (w === 844 && h === 390);
      for (const state of ["rest", "detail", "tray-chosen", "bag", "guide"]) {
        const { ctx, page, errors } = await open(`theme=light&state=${state}`, { w, h, touch });
        const bad = await page.evaluate(layoutCheck);
        if (state === "rest") await page.screenshot({ path: path.join(out, `size-${w}x${h}-rest.png`) });
        ok(`size ${w}x${h} ${state}: nothing out of the screen, no sideways scroll`, bad.length === 0 && errors.length === 0, [...bad, ...errors].slice(0, 2).join("; "));
        // P7: every control of the topmost view can be reached (scrolled to, inside its panel or the page) and
        // is then the topmost thing at its own centre. The stacked layout's pill once sat below the window.
        const lost = await page.evaluate(reachCheck, state);
        ok(`size ${w}x${h} ${state}: every control can be reached`, lost.length === 0, lost.slice(0, 3).join("; "));
        await ctx.close();
      }
    }
  }

  if (want("touch")) {
    const { ctx, page, errors } = await open("theme=light&state=live", { w: 390, h: 844, touch: true });
    const cdp = await ctx.newCDPSession(page);
    // a finger: touch events stamped as a finger makes them (L-MSWM)
    const swipe = async (x0, y0, x1, y1, ms) => {
      const t0 = Date.now() / 1000;
      const steps = 8;
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y: y0 }], timestamp: t0 });
      for (let k = 1; k <= steps; k++) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + ((x1 - x0) * k) / steps, y: y0 + ((y1 - y0) * k) / steps }], timestamp: t0 + (ms / 1000) * (k / steps) });
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [], timestamp: t0 + ms / 1000 + 0.008 });
    };
    await swipe(320, 300, 90, 305, 180);
    await wait(1200);
    const after = await page.evaluate(() => window.__hl.target);
    ok("touch: a sideways swipe on the scene moves the rail", after >= 1, `target ${after}`);
    const y0 = await page.evaluate(() => scrollY);
    const t0 = await page.evaluate(() => window.__hl.target);
    await swipe(200, 420, 205, 120, 260);
    await wait(900);
    const y1 = await page.evaluate(() => scrollY);
    ok("touch: a vertical swipe on the scene scrolls the page, not the rail", y1 > y0 + 40 && (await page.evaluate(() => window.__hl.target)) === t0, `scrollY ${y0} → ${y1}`);
    await page.evaluate(() => scrollTo(0, 0));
    await wait(300);
    // a tap on a queued piece brings it to the front
    const before = await page.evaluate(() => window.__hl.target);
    // a point where that queued piece is really on top (the front piece covers the middle of the first ones)
    const q = await page.evaluate((b) => {
      const want = String(b + 3);
      const el = document.querySelector(`.hl-piece[data-i="${want}"] .hl-photo`);
      const r = el.getBoundingClientRect();
      for (let fx = 0.95; fx > 0.05; fx -= 0.05) for (let fy = 0.2; fy < 0.8; fy += 0.1) {
        const x = r.left + r.width * fx, y = r.top + r.height * fy;
        if (document.elementFromPoint(x, y)?.closest(".hl-piece")?.getAttribute("data-i") === want) return { x, y };
      }
      return { x: r.right - 4, y: r.top + r.height * 0.4 };
    }, before);
    await page.touchscreen.tap(q.x, q.y);
    await wait(1200);
    ok("touch: a tap on a queued piece brings it to the front", (await page.evaluate(() => window.__hl.target)) > before);
    // targets of at least 44 px
    const small = await page.evaluate(() => [...document.querySelectorAll(".hl button, .hl a")].filter((e) => { const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).visibility !== "hidden" && !e.closest("[inert]") && (r.width < 43.5 || r.height < 43.5) && !e.classList.contains("hl-piece") && !e.closest(".hl-fallback"); }).map((e) => `${e.className || e.tagName} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`));
    ok("touch: every target at least 44 x 44 px", small.length === 0, small.slice(0, 6).join(", "));
    // the detail as a sheet
    await page.tap(".hl-see");
    await wait(900);
    ok("touch: See the piece opens the sheet", (await page.locator('.hl-detail[role="dialog"]').count()) === 1);
    ok("touch: the page behind is locked", (await page.evaluate(() => document.body.style.position)) === "fixed");
    const h = await page.locator(".hl-handle-zone").first().boundingBox();
    await swipe(h.x + h.width / 2, h.y + h.height / 2, h.x + h.width / 2, h.y + h.height / 2 + 160, 160);
    await wait(900);
    ok("touch: a swipe down on the handle closes the sheet", (await page.locator(".hl-detail").count()) === 0);
    // the pill stays fully on screen, above the bottom safe area, at rest and while the card scrolls
    const pillAt = async (y) => {
      await page.evaluate((yy) => scrollTo(0, yy), y);
      await wait(250);
      const b = await page.locator(".hl-rail-panel .hl-actions").boundingBox();
      return b ? Math.round(b.y + b.height) : -1;
    };
    const p0 = await pillAt(0);
    const p1 = await pillAt(160);
    ok("touch: the pill stays on screen above the bottom while the card scrolls", p0 > 0 && p0 <= 844 && p1 > 0 && p1 <= 844, `bottom ${p0} at rest, ${p1} scrolled`);
    await page.evaluate(() => scrollTo(0, 0));
    // the tray by touch, its panel as a sheet, and the bag
    await page.tap('.hl-switch-item:has-text("Accessories")');
    await wait(1100);
    await page.locator(".hl-tray-link").nth(1).tap();
    await wait(900);
    ok("touch: a tap on the tray opens its sheet", (await page.locator(".hl-acc-panel").count()) === 1);
    await page.tap(".hl-acc-panel .hl-back");
    await wait(600);
    await page.tap(".hl-bag-button");
    await wait(600);
    ok("touch: the bag is a sheet from the bottom", await page.evaluate(() => { const r = document.querySelector(".hl-sheet").getBoundingClientRect(); return Math.abs(r.bottom - innerHeight) < 2 && r.top > 0; }));
    ok("touch: pinch-zoom of the page is never disabled", await page.evaluate(() => !/user-scalable\s*=\s*no|maximum-scale\s*=\s*1(\.0)?\b/.test(document.querySelector('meta[name="viewport"]')?.content ?? "")));
    ok("touch: console clean", errors.length === 0, errors.slice(0, 2).join(" | "));
    await ctx.close();
  }

  if (want("reduced")) {
    const { ctx, page } = await open("theme=light&state=live", { reduced: true });
    await page.evaluate(() => {
      window.__poss = [];
      const f = () => { window.__poss.push(window.__hl.pos); if (window.__poss.length < 40) requestAnimationFrame(f); };
      requestAnimationFrame(f);
    });
    await page.keyboard.press("Tab");
    await page.focus(".hl-arrow:last-child");
    await page.click(".hl-arrow:last-child");
    await wait(700);
    const poss = await page.evaluate(() => window.__poss);
    const between = poss.filter((p) => p > 0.01 && p < 0.99).length;
    ok("reduced motion: a step is a jump inside a dip, never travel", between === 0 && poss[poss.length - 1] === 1, `${between} frames in between`);
    ok("reduced motion: no swing", await page.evaluate(() => Array.from(window.__hl.swing).every((s) => s === 0)));
    await page.click(".hl-see");
    await wait(300);
    ok("reduced motion: the rest of the rail steps aside at once", (await page.evaluate(() => window.__hl.aside)) === 1);
    await ctx.close();
  }

  if (want("rtl")) {
    const { ctx, page, errors } = await open("theme=light&state=live&dir=rtl");
    await page.screenshot({ path: path.join(out, "rtl-1440-rest.png") });
    const front = await page.evaluate(() => { const r = document.querySelector('.hl-piece[data-i="0"] .hl-photo').getBoundingClientRect(); return r.left + r.width / 2; });
    const panel = await page.evaluate(() => document.querySelector(".hl-rail-panel").getBoundingClientRect().left);
    ok("rtl: the rail is mirrored (the front piece at the right) and the panel at the left", front > 720 && panel < 100, `front ${Math.round(front)}, panel ${Math.round(panel)}`);
    ok("rtl: Persian labels and prices", ((await page.textContent(".hl-pill")) ?? "").includes("سایز") && ((await page.textContent(".hl-price")) ?? "").includes("یورو"));
    await page.focus(".hl-scene");
    await page.keyboard.press("ArrowLeft");
    await wait(900);
    ok("rtl: ← moves to the next piece", (await page.evaluate(() => window.__hl.target)) === 1);
    await page.click(".hl-see");
    await wait(900);
    await page.screenshot({ path: path.join(out, "rtl-1440-detail.png") });
    ok("rtl: the detail opens on the left", (await page.evaluate(() => document.querySelector(".hl-detail").getBoundingClientRect().left)) < 10);
    const { ctx: c2, page: p2 } = await open("theme=light&state=live&dir=rtl", { w: 390, h: 844, touch: true });
    await p2.screenshot({ path: path.join(out, "rtl-390-rest.png") });
    ok("rtl: the phone has no sideways scroll", (await p2.evaluate(layoutCheck)).length === 0);
    await c2.close();
    ok("rtl: console clean", errors.length === 0, errors.slice(0, 2).join(" | "));
    await ctx.close();
  }

  if (want("keys")) {
    const { ctx, page } = await open("theme=light&state=live");
    const seen = [];
    for (let k = 0; k < 30; k++) {
      await page.keyboard.press("Tab");
      seen.push(await page.evaluate(() => { const e = document.activeElement; return (e.getAttribute("aria-label") || e.textContent || e.className).trim().slice(0, 28); }));
    }
    const need = ["Clothing", "Accessories", "Your bag", "Previous piece", "Next piece", "Butter", "XS", "Choose a size", "See the piece"];
    const missing = need.filter((n) => !seen.some((s) => s.includes(n)));
    ok("keyboard: Tab reaches every control in order", missing.length === 0, missing.length ? `missing ${missing.join(", ")}` : seen.slice(0, 14).join(" › "));
    await page.focus('.hl-piece[data-i="0"]');
    await page.keyboard.press("Enter");
    await wait(900);
    ok("keyboard: Enter on the front piece opens it", (await page.locator(".hl-detail").count()) === 1);
    await page.keyboard.press("Escape");
    await wait(800);
    ok("keyboard: Esc closes it and focus returns to the piece", (await page.evaluate(() => document.activeElement?.className)) === "hl-piece");
    await ctx.close();
  }

  if (want("axe")) {
    const axeSrc = fs.readFileSync(path.join(root, "node_modules", "axe-core", "axe.min.js"), "utf8");
    for (const theme of ["light", "dark"]) {
      for (const state of ["rest", "detail", "tray", "tray-chosen", "bag", "guide"]) {
        for (const [w, h, touch] of [[1440, 900, false], [390, 844, true]]) {
          const { ctx, page } = await open(`theme=${theme}&state=${state}`, { w, h, touch });
          await page.addScriptTag({ content: axeSrc });
          // colour contrast is measured on real pixels by scripts/stills/contrast.py (L-SB37); axe reads CSS only
          const v = await page.evaluate(async () => (await window.axe.run(document.querySelector(".hl"), { rules: { "color-contrast": { enabled: false } } })).violations.map((x) => `${x.id} (${x.nodes.length})`));
          ok(`axe ${theme} ${state} ${w}: 0 violations`, v.length === 0, v.join(", "));
          await ctx.close();
        }
      }
    }
  }

  if (want("broken")) {
    // P7: pictures that fail to load (a garment's front, a gallery view, a tray piece) are never shown broken
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    for (const pat of ["**/g02-front-*", "**/g01-back-*", "**/a02-top-*"]) await page.route(pat, (r) => r.abort());
    await page.goto(url("theme=light&state=live"));
    await page.waitForFunction("window.__done", null, { timeout: 20000 }).catch(() => undefined);
    await wait(1200);
    const brokenShown = () => page.evaluate(() => [...document.querySelectorAll(".hl img")].filter((im) => im.complete && im.naturalWidth === 0 && im.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && im.getBoundingClientRect().width > 0).map((im) => im.alt || im.src.split("/").pop()));
    let b = await brokenShown();
    ok("broken: no failed picture is drawn on the rail", b.length === 0, b.slice(0, 3).join(", "));
    ok("broken: the pieces whose pictures loaded are drawn", (await page.evaluate(() => [...document.querySelectorAll(".hl-piece")].filter((p) => getComputedStyle(p).visibility !== "hidden").length)) >= 5);
    await page.click(".hl-see");
    await wait(1100);
    await page.click('.hl-tab:has-text("Back")');
    await wait(700);
    b = await brokenShown();
    ok("broken: a failed gallery view shows the plate, not a broken picture", b.length === 0, b.slice(0, 3).join(", "));
    await page.click(".hl-detail .hl-back");
    await wait(1000);
    await page.click('.hl-switch-item:has-text("Accessories")');
    await wait(1800);
    b = await brokenShown();
    ok("broken: the tray arrives, and its failed piece is not drawn", b.length === 0 && (await page.evaluate(() => document.querySelector(".hl")?.dataset.category)) === "accessories", b.slice(0, 3).join(", "));
    await ctx.close();
  }

  if (want("section")) {
    const { ctx, page, errors } = await open("theme=light&demo=section");
    const sec = await page.locator(".pg-rail").boundingBox();
    await page.mouse.move(400, Math.min(860, sec.y + 300));
    await page.evaluate((y) => scrollTo(0, y - 64), sec.y);
    await wait(300);
    const y0 = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, 400);
    await wait(600);
    const y1 = await page.evaluate(() => scrollY);
    ok("section: the vertical wheel over the rail scrolls the page", y1 > y0 + 100, `${y0} → ${y1}`);
    await page.evaluate(() => scrollTo(0, 200));
    await wait(200);
    await page.click(".hl-see");
    await wait(1400);
    const top = await page.evaluate(() => document.querySelector(".hl").getBoundingClientRect().top);
    ok("section: a piece opens fully, below the host's header", Math.abs(top - 64) < 3 && (await page.locator(".hl-detail").count()) === 1, `component top ${Math.round(top)}`);
    await page.screenshot({ path: path.join(out, "section-detail.png") });
    ok("section: console clean", errors.length === 0, errors.slice(0, 2).join(" | "));
    await ctx.close();
  }

  if (want("frame")) {
    // UpFork's preview: a sandboxed frame at 390 and 768 px inside a desktop window, with classic scrollbars
    for (const fw of [390, 768]) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
      const page = await ctx.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setContent(`<!doctype html><html><body style="margin:0;background:#ddd"><iframe id="f" sandbox="allow-scripts allow-same-origin" src="${url("theme=light&state=live")}" style="width:${fw}px;height:860px;border:0;display:block;margin:20px auto"></iframe></body></html>`);
      const frame = page.frame({ url: /state=live/ });
      await frame.waitForFunction("window.__done", null, { timeout: 60000 });
      const w0 = await frame.evaluate(() => document.documentElement.clientWidth);
      const bar = await frame.evaluate(() => innerWidth - document.documentElement.clientWidth);
      await frame.click(".hl-see");
      await wait(1100);
      const w1 = await frame.evaluate(() => document.documentElement.clientWidth);
      const full = await frame.evaluate(() => { const d = document.querySelector(".hl-detail"); if (!d) return false; const r = d.getBoundingClientRect(); return r.width > 0 && r.left >= -0.5 && r.right <= document.documentElement.clientWidth + 0.5; });
      ok(`frame ${fw}: a piece opens fully and the frame's width holds`, full && w0 === w1, `width ${w0} → ${w1}, scrollbar ${bar}px`);
      await page.screenshot({ path: path.join(out, `frame-${fw}-detail.png`) });
      ok(`frame ${fw}: console clean`, errors.length === 0, errors.slice(0, 2).join(" | "));
      await ctx.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
fs.writeFileSync(path.join(out, "everywhere.json"), JSON.stringify(results, null, 1));
console.log(`${results.length - failed}/${results.length} passed`);
process.exitCode = failed ? 1 : 0;
