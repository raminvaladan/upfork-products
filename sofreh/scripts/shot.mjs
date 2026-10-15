#!/usr/bin/env node
/**
 * One review screenshot with the installed Chrome (what real users see — the bundled Chromium can differ).
 *
 *   node scripts/shot.mjs <path-or-url> <out.png> [--w=1440] [--h=900] [--dark] [--fa] [--wait=1500] [--full] [--click=<css>] [--history]
 *
 * <path> like "/dashboard" uses http://localhost:5701/en (or /fa with --fa). --history waits for the 120-day
 * history to finish building. Prints console errors from the page.
 */
import { chromium } from "playwright-core";
import { existsSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";

const args = process.argv.slice(2);
const flags = Object.fromEntries(args.filter((a) => a.startsWith("--")).map((a) => {
  const [k, v] = a.slice(2).split("=");
  return [k, v ?? true];
}));
const positional = args.filter((a) => !a.startsWith("--"));
// Git Bash rewrites "/dashboard" into "C:/Program Files/Git/dashboard": undo that.
const target = positional[0]?.replace(/^[A-Za-z]:[\/].*?Git[\/]/, "/");
const out = positional[1];
if (!target || !out) {
  console.error("usage: node scripts/shot.mjs <path-or-url> <out.png> [--w=1440] [--h=900] [--dark] [--fa] [--wait=1500] [--full]");
  process.exit(1);
}
const base = process.env.SOFREH_URL ?? "http://localhost:5701";
const url = target.startsWith("http") ? target : `${base}/${flags.fa ? "fa" : "en"}${target.startsWith("/") ? target : `/${target}`}`;
const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"].find((p) => existsSync(p));

const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--hide-scrollbars"] });
const context = await browser.newContext({
  viewport: { width: Number(flags.w ?? 1440), height: Number(flags.h ?? 900) },
  deviceScaleFactor: Number(flags.scale ?? 1),
  colorScheme: flags.dark ? "dark" : "light",
  reducedMotion: "reduce",
});
const page = await context.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text().slice(0, 300)));
page.on("pageerror", (e) => errors.push(String(e).slice(0, 300)));
await page.goto(url, { waitUntil: "networkidle", timeout: 120_000 });
if (flags.history) {
  await page.waitForFunction(() => document.documentElement.dataset.history === "ready", null, { timeout: 60_000 }).catch(() => errors.push("history not ready in 60s"));
}
await page.waitForTimeout(Number(flags.wait ?? 1500));
if (typeof flags.click === "string") {
  await page.click(flags.click).catch((e) => errors.push(`click failed: ${e.message}`));
  await page.waitForTimeout(800);
}
mkdirSync(dirname(out), { recursive: true });
await page.screenshot({ path: out, fullPage: !!flags.full });
await browser.close();
console.log(`saved ${out}`);
if (errors.length) console.log(`console errors:\n- ${errors.join("\n- ")}`);
