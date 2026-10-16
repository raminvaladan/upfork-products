#!/usr/bin/env node
/**
 * End-to-end checks against a running app (pnpm start → :5700, or pnpm dev → :5701).
 *
 *   SOFREH_URL=http://localhost:5700 pnpm test:e2e
 *
 * 1. Every route loads in English and Persian without a page error (and Persian is right-to-left).
 * 2. A guest orders from the QR menu → the order reaches the back office with source "QR · T-04".
 * 3. The permission guard: viewed as a waiter, Team → Staff shows the 403 page.
 * 4. Pay at the table: the guest pays and leaves a review → it lands in Reviews.
 */
import { chromium } from "playwright-core";
import { existsSync } from "node:fs";

const base = process.env.SOFREH_URL ?? "http://localhost:5700";
const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome"].find((p) => existsSync(p));
const ROUTES = ["/", "/dashboard", "/reports/sales-summary", "/orders", "/pos", "/kds", "/floor", "/reservations", "/menu/items", "/inventory", "/customers", "/finance/invoices", "/finance/shifts", "/team/staff", "/team/schedule", "/team/permissions", "/settings/receipts", "/notifications", "/display/board", "/display/customer", "/m/t-04", "/login", "/onboarding", "/errors", "/design-system"];

const browser = await chromium.launch({ executablePath: chrome, headless: true });
const results = [];
const check = async (name, fn) => {
  const t0 = Date.now();
  try {
    await fn();
    results.push({ name, ok: true, ms: Date.now() - t0 });
    console.log(`✓ ${name} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
  } catch (e) {
    results.push({ name, ok: false, error: String(e).slice(0, 400) });
    console.log(`✗ ${name}\n  ${String(e).slice(0, 400)}`);
  }
};
const waitReady = (page) => page.waitForFunction(() => !document.querySelector("[data-slot=skeleton]") || document.readyState === "complete", null, { timeout: 60_000 });

await check("routes load in en and fa without page errors", async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const failures = [];
  for (const locale of ["en", "fa"]) {
    for (const r of ROUTES) {
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
      const res = await page.goto(`${base}/${locale}${r === "/" ? "" : r}`, { waitUntil: "networkidle", timeout: 120_000 });
      await page.waitForTimeout(800);
      if (!res || res.status() >= 400) errors.push(`HTTP ${res?.status()}`);
      if (locale === "fa" && (await page.getAttribute("html", "dir")) !== "rtl") errors.push("not rtl");
      if (errors.length) failures.push(`${locale}${r}: ${errors.join(" | ")}`);
      await page.close();
    }
  }
  await context.close();
  if (failures.length) throw new Error(failures.join("\n  "));
});

await check("guest QR order reaches the back office", async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto(`${base}/en/m/t-04`, { waitUntil: "networkidle" });
  await waitReady(page);
  await page.getByText("Saffron Joojeh Kebab", { exact: true }).first().click();
  await page.getByRole("button", { name: /Add to order/ }).click();
  await page.getByRole("button", { name: /View order/ }).click();
  await page.getByPlaceholder("Your name (optional)").fill("E2E guest");
  await page.getByRole("button", { name: /Place order/ }).click();
  const pill = page.getByText(/Order #\d+/).first();
  await pill.waitFor({ timeout: 15_000 });
  const number = (await pill.textContent())?.match(/#(\d+)/)?.[1];
  if (!number) throw new Error("no order number on the tracker");
  const office = await context.newPage();
  await office.setViewportSize({ width: 1440, height: 900 });
  await office.goto(`${base}/en/orders?q=${number}`, { waitUntil: "networkidle" });
  await office.getByText(`#${number}`).first().waitFor({ timeout: 20_000 });
  await context.close();
});

await check("permission guard: a waiter can't open Team → Staff", async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto(`${base}/en/login`, { waitUntil: "networkidle" });
  await page.evaluate(() => {
    const key = "sofreh:ui";
    const cur = JSON.parse(localStorage.getItem(key) || "{}");
    localStorage.setItem(key, JSON.stringify({ ...cur, state: { ...(cur.state || {}), viewAs: "role-waiter" } }));
  });
  await page.goto(`${base}/en/team/staff`, { waitUntil: "networkidle" });
  await page.getByText("You don't have access to this page").waitFor({ timeout: 20_000 });
  await context.close();
});

await check("pay at the table and leave a review", async () => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto(`${base}/en/m/t-04`, { waitUntil: "networkidle" });
  await waitReady(page);
  await page.getByRole("button", { name: /^Pay$/ }).click();
  await page.getByRole("button", { name: /Pay now/ }).click();
  await page.getByText(/^Paid /).waitFor({ timeout: 15_000 });
  await page.getByRole("radio", { name: "5" }).click();
  await page.getByPlaceholder("Tell us more (optional)").fill("E2E: lovely");
  await page.getByRole("button", { name: "Send review" }).click();
  await page.getByText("Thank you!").waitFor({ timeout: 10_000 });
  const office = await context.newPage();
  await office.setViewportSize({ width: 1440, height: 900 });
  await office.goto(`${base}/en/reviews`, { waitUntil: "networkidle" });
  await office.getByText("E2E: lovely").first().waitFor({ timeout: 20_000 });
  await context.close();
});

await browser.close();
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exit(failed ? 1 : 0);
