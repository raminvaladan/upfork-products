#!/usr/bin/env node
/**
 * The demo hub's screen gallery: real screenshots of the running app, saved as WebP in public/screens/.
 *
 *   pnpm dev            # or pnpm start (then SOFREH_URL=http://localhost:5700)
 *   pnpm screenshots    # node scripts/screenshots.mjs [--only=pos,kds]
 *
 * Each shot opens a fresh page, waits for the sample data (and the 120-day history where a page needs it),
 * lets the motion settle and captures the viewport at 2× before resizing to 1600 px wide.
 */
import { chromium } from "playwright-core";
import sharp from "sharp";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const base = process.env.SOFREH_URL ?? "http://localhost:5701";
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7).split(",");
const out = join(process.cwd(), "public", "screens");
mkdirSync(out, { recursive: true });

/** name, path, viewport, options */
const SHOTS = [
  { name: "dashboard", path: "/en/dashboard", w: 1440, h: 900, history: true },
  { name: "pos", path: "/en/pos", w: 1440, h: 900 },
  { name: "kds", path: "/en/kds", w: 1440, h: 900, dark: true },
  { name: "floor", path: "/en/floor", w: 1440, h: 900 },
  { name: "reservations", path: "/en/reservations", w: 1440, h: 900, history: true },
  { name: "guest-menu", path: "/en/m/t-04", w: 390, h: 844 },
  { name: "board", path: "/en/display/board", w: 1440, h: 900, dark: true },
  { name: "customer-display", path: "/en/display/customer", w: 1280, h: 800 },
  { name: "login", path: "/en/login", w: 1440, h: 900 },
  { name: "dashboard-fa", path: "/fa/dashboard", w: 1440, h: 900, history: true },
  { name: "schedule", path: "/en/team/schedule", w: 1440, h: 900, history: true },
  { name: "settings", path: "/en/settings/receipts", w: 1440, h: 900 },
];

const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome"].find((p) => existsSync(p));
const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--hide-scrollbars"] });

for (const s of SHOTS.filter((x) => !only || only.includes(x.name))) {
  const context = await browser.newContext({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: 2, colorScheme: s.dark ? "dark" : "light", reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(`${base}${s.path}`, { waitUntil: "networkidle", timeout: 180_000 });
  if (s.history) await page.waitForFunction(() => document.documentElement.dataset.history === "ready", null, { timeout: 90_000 }).catch(() => console.warn(`  ${s.name}: history not ready`));
  await page.waitForTimeout(2500);
  // Hide the demo toasts so they don't sit on top of the gallery.
  await page.addStyleTag({ content: "[data-sonner-toaster]{display:none!important}" });
  const png = await page.screenshot({ type: "png" });
  await sharp(png).resize({ width: Math.min(1600, s.w * 2) }).webp({ quality: 80 }).toFile(join(out, `${s.name}.webp`));
  console.log(`saved public/screens/${s.name}.webp`);
  await context.close();
}
await browser.close();
