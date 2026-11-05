#!/usr/bin/env node
// The whole buying path on the production build, in installed Chrome. Needs `next build` first.
// Starts its own `next start` on a free port, and closes it and the browser when done.
//
//   node scripts/stills/buy.mjs
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const out = path.join(root, ".review", "p3");
fs.mkdirSync(out, { recursive: true });
const PORT = 6811;
const next = spawn(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "start", "-p", String(PORT)], { cwd: root, stdio: "ignore" });
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--enable-webgl", "--use-gl=angle"] });
const results = [];
const check = (name, ok, extra = "") => {
  results.push(ok);
  console.log(`${ok ? "pass" : "FAIL"}  ${name}${extra ? `: ${extra}` : ""}`);
};

try {
  for (let i = 0; i < 40; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/`);
      if (r.ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const problems = [];
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") problems.push(m.text());
  });
  page.on("pageerror", (e) => problems.push(e.message));
  await page.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
  });

  await page.goto(`http://127.0.0.1:${PORT}/`);
  await page.waitForSelector('.fl-body[data-gl="ready"]', { timeout: 60000 });
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(out, "1-rest.png") });

  // Hover, then walk up by clicking a real link.
  const link = page.locator(".fl-link").nth(2);
  await link.locator(".fl-card").hover();
  await page.waitForTimeout(350);
  await page.screenshot({ path: path.join(out, "2-hover.png") });
  // When the panel starts to enter, timed inside the page from the click itself.
  await page.evaluate(() => {
    window.__panelAt = null;
    window.__clickAt = null;
    document.addEventListener("click", () => { window.__clickAt = performance.now(); }, { capture: true, once: true });
    new MutationObserver(() => {
      if (window.__panelAt === null && document.querySelector(".fl-focus[data-show]")) window.__panelAt = performance.now();
    }).observe(document.querySelector(".fl-body"), { subtree: true, childList: true, attributes: true, attributeFilter: ["data-show"] });
  });
  await link.locator(".fl-card").click();
  await page.waitForTimeout(1900);
  const panelMs = await page.evaluate(() => window.__panelAt - window.__clickAt);
  check("panel enters only once the path is clear, at about 55% of the walk", panelMs > 550 && panelMs < 950, `${Math.round(panelMs)} ms after the click`);
  await page.screenshot({ path: path.join(out, "3-focus.png") });
  check("url carries the shoe", page.url().includes("shoe=red-high"), page.url());
  const pillBox0 = await page.locator(".fl-pill").boundingBox();
  const footBox0 = await page.locator(".fl-reserved").boundingBox();

  // needs-size.
  check("pill says choose your size", (await page.locator(".fl-pill").getAttribute("data-state")) === "needs-size");
  await page.locator(".fl-pill").click();
  await page.waitForTimeout(250);
  check("a click moves focus to the tiles", await page.evaluate(() => document.activeElement?.classList.contains("fl-tile")));
  check("hint in the reserved line", (await page.locator(".fl-reserved").textContent())?.includes("Choose a size"));
  await page.screenshot({ path: path.join(out, "4-needs-size.png") });

  // Sold out is not selectable.
  const out39 = page.locator(".fl-tile", { hasText: "39" }).first();
  check("sold out size is aria-disabled", (await out39.getAttribute("aria-disabled")) === "true");
  await out39.click({ force: true });
  check("sold out size does not select", (await out39.getAttribute("aria-checked")) === "false");

  // Low stock and ready.
  await page.locator(".fl-tile", { hasText: "42" }).first().click();
  check("low stock in the reserved line", (await page.locator(".fl-reserved").textContent())?.includes("Only 2 left"));
  check("pill is ready", (await page.locator(".fl-pill").getAttribute("data-state")) === "ready");
  await page.screenshot({ path: path.join(out, "5-ready.png") });

  // Adding, with a double click ignored.
  await page.locator(".fl-pill").dblclick();
  await page.waitForTimeout(220);
  check("pill is adding", (await page.locator(".fl-pill").getAttribute("data-state")) === "adding");
  await page.screenshot({ path: path.join(out, "6-adding.png") });
  await page.locator('.fl-pill[data-state="added"]').waitFor({ timeout: 2000 });
  check("pill is added", true);
  await page.screenshot({ path: path.join(out, "7-added.png") });
  check("double click added one pair", (await page.locator(".varsa-count").textContent()) === "1", await page.locator(".varsa-count").textContent());
  await page.waitForTimeout(2600);
  check("pill becomes add another", (await page.locator(".fl-pill").getAttribute("data-state")) === "another");
  const pillBox1 = await page.locator(".fl-pill").boundingBox();
  const footBox1 = await page.locator(".fl-reserved").boundingBox();
  check("nothing moved around the pill", JSON.stringify(pillBox0) === JSON.stringify(pillBox1) && JSON.stringify(footBox0) === JSON.stringify(footBox1));

  // Walk along: the size carries over.
  await page.locator(".fl-pill").focus();
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(1100);
  check("arrow walks to the next shoe", page.url().includes("shoe=mesh-runner"), page.url());
  check("your size stays chosen", (await page.locator('.fl-tile[data-on]').textContent()) === "42" && (await page.locator(".fl-your-size").count()) === 1);
  await page.screenshot({ path: path.join(out, "8-along.png") });

  // The bag: motion, not one frame.
  await page.locator(".varsa-bag").click();
  await page.waitForTimeout(120);
  const midBag = await page.locator(".fl-bag-panel").evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m41);
  check("bag is sliding at 120 ms, not there in one frame", midBag > 2, `offset ${Math.round(midBag)} px`);
  await page.waitForTimeout(600);
  await page.screenshot({ path: path.join(out, "9-bag.png") });
  check("bag holds the line", (await page.locator(".fl-bag-line").count()) === 1);
  await page.locator(".fl-stepper button").nth(1).click();
  check("stepper adds", (await page.locator(".varsa-count").textContent()) === "2");

  // Esc: bag first, then focus, and focus returns to the right shoe.
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  check("first Esc closes the bag and stays in focus", (await page.locator(".fl-focus").count()) === 1 && (await page.locator(".fl-bag[data-open]").count()) === 0);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(1300);
  check("second Esc goes back to the wall", (await page.locator(".fl-focus").count()) === 0);
  check("focus returns to that shoe's link", await page.evaluate(() => document.activeElement?.textContent?.includes("Oskana")), await page.evaluate(() => document.activeElement?.className));
  check("url is clean again", !page.url().includes("shoe="), page.url());

  // Browser back reopens; deep link opens with no walk.
  await page.goBack();
  await page.waitForTimeout(1500);
  check("browser back returns to the shoe", (await page.locator(".fl-focus").count()) === 1);
  await page.goBack();
  await page.waitForTimeout(1200);
  await page.goto(`http://127.0.0.1:${PORT}/?shoe=lagoon-low`);
  await page.waitForSelector('.fl-body[data-gl="ready"]');
  await page.waitForTimeout(400);
  check("deep link opens in focus", (await page.locator(".fl-focus[data-show]").count()) === 1);
  await page.screenshot({ path: path.join(out, "10-deep-link.png") });

  // Day.
  await page.locator(".varsa-switch").click();
  await page.waitForTimeout(1100);
  await page.screenshot({ path: path.join(out, "11-day-focus.png") });
  await page.locator(".varsa-bag").click();
  await page.waitForTimeout(700);
  await page.screenshot({ path: path.join(out, "12-day-bag-empty.png") });

  const cls = await page.evaluate(() => window.__cls);
  check("layout shift", cls <= 0.01, cls.toFixed(4));

  // A rejected promise.
  await page.goto(`http://127.0.0.1:${PORT}/lab?fail=1`);
  await page.waitForSelector('.fl-body[data-gl="ready"]');
  await page.waitForTimeout(500);
  await page.locator(".fl-link").nth(1).locator(".fl-card").click();
  await page.waitForTimeout(1600);
  await page.locator(".fl-tile", { hasText: "42" }).first().click();
  await page.locator(".fl-pill").click();
  await page.waitForTimeout(800);
  check("rejected promise shows the error", (await page.locator(".fl-pill").getAttribute("data-state")) === "error");
  check("reason in the reserved line", (await page.locator(".fl-reserved").textContent())?.includes("did not answer"));
  check("size stays chosen after an error", (await page.locator('.fl-tile[data-on]').count()) === 1);
  await page.screenshot({ path: path.join(out, "13-error.png") });
  await page.locator(".fl-pill").click();
  await page.waitForTimeout(800);
  check("try again works", (await page.locator(".fl-pill").getAttribute("data-state")) === "added");

  const real = problems.filter((p) => !p.includes("favicon"));
  check("console clean", real.length === 0, real.slice(0, 4).join(" | ").slice(0, 300));
} finally {
  await browser.close();
  next.kill();
}
const failed = results.filter((r) => !r).length;
console.log(`${results.length - failed} of ${results.length} passed`);
process.exit(failed ? 1 : 0);
