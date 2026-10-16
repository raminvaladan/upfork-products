#!/usr/bin/env node
/**
 * The raw screenshots for the store listing, at 2× (1440×900 → 2880×1800; phones at 3×), from a running app.
 * scripts/listing-media.py then turns them into the eight pictures (phone and collage compositions included).
 *
 *   SOFREH_URL=http://localhost:5700 node scripts/listing-shots.mjs [--out=.review/listing/raw] [--only=pos,kds]
 */
import { chromium } from "playwright-core";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const base = process.env.SOFREH_URL ?? "http://localhost:5700";
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1];
const out = arg("out") ?? join(process.cwd(), ".review", "listing", "raw");
const only = arg("only")?.split(",");
mkdirSync(out, { recursive: true });

const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome"].find((p) => existsSync(p));
const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--hide-scrollbars"] });

// Toasts come and go with the live service; they'd cover the corner of every picture.
const HIDE = "[data-sonner-toaster]{display:none!important}";

async function open(path, { locale = "en", dark = false, phone = false, history = false } = {}) {
  const context = await browser.newContext({
    viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 },
    deviceScaleFactor: phone ? 3 : 2,
    colorScheme: dark ? "dark" : "light",
    isMobile: phone,
    hasTouch: phone,
  });
  await context.addInitScript((css) => {
    addEventListener("DOMContentLoaded", () => {
      const s = document.createElement("style");
      s.textContent = css;
      document.head.append(s);
    });
  }, HIDE);
  const page = await context.newPage();
  await page.goto(`${base}/${locale}${path === "/" ? "" : path}`, { waitUntil: "networkidle", timeout: 120_000 });
  if (history) await page.waitForFunction(() => document.documentElement.dataset.history === "ready", null, { timeout: 60_000 });
  await page.waitForFunction(() => !document.querySelector("[data-slot=skeleton]"), null, { timeout: 30_000 }).catch(() => {});
  await page.waitForTimeout(1800);
  return { page, close: () => context.close() };
}

const shot = async (page, name) => {
  await page.waitForTimeout(700);
  await page.screenshot({ path: join(out, `${name}.png`) });
  process.stdout.write(`${name} `);
};

/** Tap dishes on the POS; a dish with options opens its sheet, where the defaults are kept and it's added. */
async function fillTicket(page, dishes, addLabel) {
  for (const name of dishes) {
    await page.getByText(name, { exact: true }).first().click();
    await page.waitForTimeout(500);
    const add = page.getByRole("button", { name: addLabel });
    if (await add.first().isVisible().catch(() => false)) {
      await add.first().click();
      await page.waitForTimeout(500);
    }
  }
  await page.waitForTimeout(900);
}

const SHOTS = {
  hub: async () => {
    const { page, close } = await open("/");
    await shot(page, "hub");
    await close();
  },
  dashboard: async () => {
    const { page, close } = await open("/dashboard", { history: true });
    await shot(page, "dashboard");
    await close();
  },
  pos: async () => {
    const { page, close } = await open("/pos");
    await fillTicket(page, ["Saffron Joojeh Kebab", "Shirazi Salad", "Mint Doogh", "Smoked Brisket Burger"], /^Add to ticket/);
    await shot(page, "pos");
    await close();
  },
  kds: async () => {
    const { page, close } = await open("/kds");
    await shot(page, "kds");
    await close();
  },
  floor: async () => {
    const { page, close } = await open("/floor");
    await shot(page, "floor");
    await close();
  },
  "fa-pos-dark": async () => {
    const { page, close } = await open("/pos", { locale: "fa", dark: true });
    await fillTicket(page, ["جوجه‌کباب زعفرانی", "سالاد شیرازی", "دوغ نعنایی", "برگر بریسکت دودی"], /^افزودن به تیکت/);
    await shot(page, "fa-pos-dark");
    await close();
  },
  guest: async () => {
    const { page, close } = await open("/m/t-04", { phone: true });
    await shot(page, "guest-menu");
    await page.getByText("Saffron Joojeh Kebab", { exact: true }).first().click();
    await page.waitForTimeout(900);
    await shot(page, "guest-dish");
    await page.getByRole("button", { name: /Add to order/ }).click();
    await page.waitForTimeout(600);
    await page.getByText("Mint Doogh", { exact: true }).first().click();
    await page.waitForTimeout(700);
    await page.getByRole("button", { name: /Add to order/ }).click();
    await page.waitForTimeout(600);
    await page.getByRole("button", { name: /View order/ }).click();
    await page.waitForTimeout(700);
    await page.getByPlaceholder("Your name (optional)").fill("Leila");
    await page.getByRole("button", { name: /Place order/ }).click();
    await page.getByText(/Order #\d+/).first().waitFor({ timeout: 15_000 });
    await page.waitForTimeout(800);
    // The team accepts it from the POS's QR inbox, so the tracker shows it cooking.
    const pos = await page.context().newPage();
    await pos.setViewportSize({ width: 1440, height: 900 });
    await pos.goto(`${base}/en/pos`, { waitUntil: "networkidle" });
    await pos.getByRole("button", { name: /QR inbox/ }).first().click();
    await pos.getByRole("button", { name: /Accept & send/ }).first().click();
    await pos.waitForTimeout(1500);
    await pos.close();
    await page.bringToFront();
    // The kitchen starts on it a little under a minute later (the live service runs in real time).
    await page.waitForTimeout(55_000);
    await page.getByText(/Order #\d+/).first().click();
    await page.waitForTimeout(1800);
    await shot(page, "guest-tracker");
    await close();
  },
  more: async () => {
    for (const [name, path, opts] of [
      ["more-reservations", "/reservations", {}],
      ["more-menu", "/menu/items", {}],
      ["more-schedule", "/team/schedule", {}],
      ["more-invoice", "/finance/invoices/inv-cat-4", {}],
      ["more-insights", "/menu/insights", { history: true }],
      ["more-customer", "/customers/cu-001", { history: true }],
    ]) {
      const { page, close } = await open(path, opts);
      await shot(page, name);
      await close();
    }
  },
};

for (const [name, run] of Object.entries(SHOTS)) {
  if (only && !only.includes(name)) continue;
  try {
    await run();
  } catch (e) {
    console.log(`\n${name} failed: ${String(e).slice(0, 300)}`);
  }
}
await browser.close();
console.log(`\n→ ${out}`);
