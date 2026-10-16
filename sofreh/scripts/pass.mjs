#!/usr/bin/env node
/**
 * Screenshot pass over every route, for review: viewport shots in English light, Persian light, English dark and
 * phone width, plus a list of page errors. Writes .review/pass/<mode>/<name>.png and .review/pass/errors.txt.
 *
 *   node scripts/pass.mjs [--modes=en,fa,dark,phone] [--only=dashboard,pos]
 */
import { chromium } from "playwright-core";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const base = process.env.SOFREH_URL ?? "http://localhost:5701";
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1]?.split(",");
const modes = arg("modes") ?? ["en", "fa", "dark", "phone"];
const only = arg("only");

export const ROUTES = [
  ["hub", "/"],
  ["dashboard", "/dashboard"],
  ["reports", "/reports"],
  ["report-sales", "/reports/sales-summary"],
  ["report-customers", "/reports/customers"],
  ["orders", "/orders"],
  ["pos", "/pos"],
  ["kds", "/kds"],
  ["floor", "/floor"],
  ["reservations", "/reservations"],
  ["menu-items", "/menu/items"],
  ["menu-item", "/menu/items/saffron-joojeh"],
  ["menu-categories", "/menu/categories"],
  ["menu-modifiers", "/menu/modifiers"],
  ["menu-combos", "/menu/combos"],
  ["menu-promotions", "/menu/promotions"],
  ["menu-insights", "/menu/insights"],
  ["inventory", "/inventory"],
  ["recipes", "/inventory/recipes"],
  ["suppliers", "/inventory/suppliers"],
  ["purchase-orders", "/inventory/purchase-orders"],
  ["waste", "/inventory/waste"],
  ["count", "/inventory/count"],
  ["customers", "/customers"],
  ["customer", "/customers/cu-001"],
  ["loyalty", "/loyalty"],
  ["reviews", "/reviews"],
  ["invoices", "/finance/invoices"],
  ["invoice", "/finance/invoices/inv-cat-4"],
  ["payments", "/finance/payments"],
  ["shifts", "/finance/shifts"],
  ["staff", "/team/staff"],
  ["staff-profile", "/team/staff/st-sara"],
  ["schedule", "/team/schedule"],
  ["timeclock", "/team/timeclock"],
  ["roles", "/team/roles"],
  ["permissions", "/team/permissions"],
  ["settings-store", "/settings/store"],
  ["settings-ordering", "/settings/ordering"],
  ["settings-hours", "/settings/hours"],
  ["settings-security", "/settings/security"],
  ["notifications", "/notifications"],
  ["board", "/display/board"],
  ["customer-display", "/display/customer"],
  ["guest-menu", "/m/t-04"],
  ["kiosk", "/kiosk"],
  ["login", "/login"],
  ["register", "/register"],
  ["pin", "/pin"],
  ["lock", "/lock"],
  ["onboarding", "/onboarding"],
  ["errors", "/errors"],
  ["not-found", "/no-such-page"],
  ["design-system", "/design-system"],
  ["art", "/art"],
];

const MODES = {
  en: { locale: "en", w: 1440, h: 900 },
  fa: { locale: "fa", w: 1440, h: 900 },
  dark: { locale: "en", w: 1440, h: 900, dark: true },
  phone: { locale: "en", w: 390, h: 844, mobile: true },
};

const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome"].find((p) => existsSync(p));
const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--hide-scrollbars"] });
const report = [];
for (const m of modes) {
  const mode = MODES[m];
  const dir = join(process.cwd(), ".review", "pass", m);
  mkdirSync(dir, { recursive: true });
  const context = await browser.newContext({ viewport: { width: mode.w, height: mode.h }, colorScheme: mode.dark ? "dark" : "light", reducedMotion: "reduce", isMobile: !!mode.mobile, hasTouch: !!mode.mobile });
  for (const [name, path] of ROUTES.filter(([n]) => !only || only.includes(n))) {
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e).slice(0, 240)));
    page.on("console", (c) => c.type() === "error" && !/Failed to load resource|404|favicon|script tag/.test(c.text()) && errors.push(c.text().slice(0, 240)));
    try {
      const res = await page.goto(`${base}/${mode.locale}${path === "/" ? "" : path}`, { waitUntil: "networkidle", timeout: 120_000 });
      if (res && res.status() >= 400 && name !== "not-found") errors.push(`HTTP ${res.status()}`);
      // Wait for the store and the 120-day history to load (skeletons gone), then let animations settle.
      // (/design-system, /errors and /art show skeletons on purpose.)
      if (["design-system", "errors", "art"].includes(name)) await page.waitForTimeout(2500);
      else await page.waitForFunction(() => !document.querySelector("[data-slot=skeleton]"), null, { timeout: 30_000 }).catch(() => errors.push("still loading after 30 s"));
      await page.waitForTimeout(1200);
      await page.screenshot({ path: join(dir, `${name}.png`) });
    } catch (e) {
      errors.push(`load failed: ${String(e).slice(0, 160)}`);
    }
    if (errors.length) report.push(`[${m}] ${name}: ${errors.join(" | ")}`);
    process.stdout.write(`${m}/${name}${errors.length ? " !" : ""}  `);
    await page.close();
  }
  await context.close();
}
await browser.close();
writeFileSync(join(process.cwd(), ".review", "pass", "errors.txt"), report.join("\n") + "\n");
console.log(`\n${report.length} pages with errors — .review/pass/errors.txt`);
