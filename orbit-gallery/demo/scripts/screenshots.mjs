#!/usr/bin/env node
// The demo's screenshots (demo/screenshots) and its share image (public/og.jpg), taken in the installed Chrome so
// WebGL runs on the real GPU. Start the production preview first (pnpm build && pnpm preview), then:
//
//   node scripts/screenshots.mjs [baseUrl]        default http://localhost:4100
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "screenshots");
const BASE = (process.argv[2] ?? "http://localhost:4100").replace(/\/$/, "");
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
/** The intro takes about 1.6 s once the scene is up; this leaves room for the pictures to load too. */
const SETTLE = 4500;

fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({
  executablePath: fs.existsSync(CHROME) ? CHROME : undefined,
  headless: true,
  args: ["--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"],
});

async function shoot(name, { url = "/", viewport = { width: 1440, height: 900 }, options = {}, before } = {}) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, ...options });
  const page = await context.newPage();
  await page.goto(`${BASE}${url}`, { waitUntil: "load" });
  await page.waitForTimeout(SETTLE);
  const file = path.isAbsolute(name) ? name : path.join(OUT, name);
  if (before) await before(page, file);
  else await page.screenshot({ path: file, type: "jpeg", quality: 88 });
  await context.close();
  console.log(path.relative(ROOT, file));
}

await shoot("01-idle-arc.jpg");
await shoot("02-hover.jpg", {
  before: async (page, file) => {
    await page.mouse.move(820, 330, { steps: 10 });
    await page.waitForTimeout(220);
    await page.screenshot({ path: file, type: "jpeg", quality: 88 });
  },
});
await shoot("03-fast-drag.jpg", {
  before: async (page, file) => {
    await page.mouse.move(1200, 420);
    await page.mouse.down();
    await page.mouse.move(900, 425, { steps: 4 });
    await page.mouse.move(520, 430, { steps: 4 });
    await page.screenshot({ path: file, type: "jpeg", quality: 88 });
    await page.mouse.up();
  },
});
await shoot("04-detail.jpg", {
  before: async (page, file) => {
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(1200);
    await page.mouse.click(720, 400);
    await page.waitForTimeout(1900);
    await page.screenshot({ path: file, type: "jpeg", quality: 88 });
  },
});
await shoot("05-grid.jpg", { url: "/?layout=grid#full" });
await shoot("06-stack.jpg", {
  url: "/?layout=stack#full",
  before: async (page, file) => {
    await page.keyboard.press("ArrowRight");
    await page.waitForTimeout(1500);
    await page.screenshot({ path: file, type: "jpeg", quality: 88 });
  },
});
await shoot("07-light-theme.jpg", { url: "/?theme=light" });
await shoot("08-mobile.jpg", {
  viewport: { width: 390, height: 844 },
  options: { isMobile: true, hasTouch: true, deviceScaleFactor: 3 },
});
await shoot("09-reduced-motion.jpg", { options: { reducedMotion: "reduce" } });

// The share image: 1200 × 630, the idle arc.
await shoot(path.join(ROOT, "public", "og.jpg"), { viewport: { width: 1200, height: 630 } });

await browser.close();
