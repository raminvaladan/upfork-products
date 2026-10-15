#!/usr/bin/env node
/**
 * Scripted look at a flow with the installed Chrome: a route, then steps.
 *
 *   node scripts/flow.mjs <route> <out-dir> [--w=1440] [--h=900] [--dark] [--fa] step step …
 *
 * Steps: click=<css|text=…>  dblclick=<css>  type=<text>  key=<Key>  wait=<ms>  shot=<name>  goto=<route>  drag=<css>|dx|dy[|holdMs]
 *        waitfor=<css>  eval=<js expression>  fill=<css>|<value>
 * Prints page console errors and failed steps.
 */
import { chromium } from "playwright-core";
import { existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2);
const flags = {};
const rest = [];
for (const a of args) {
  if (a.startsWith("--")) {
    const [k, v] = a.slice(2).split("=");
    flags[k] = v ?? true;
  } else rest.push(a);
}
const fix = (s) => s.replace(/^[A-Za-z]:[\\/].*?Git[\\/]/, "/");
const [route, outDir, ...steps] = rest.map(fix);
const base = process.env.SOFREH_URL ?? "http://localhost:5701";
const locale = flags.fa ? "fa" : "en";
const urlOf = (r) => (r.startsWith("http") ? r : `${base}/${locale}${r.startsWith("/") ? r : `/${r}`}`);
const chrome = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe"].find((p) => existsSync(p));
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--hide-scrollbars"] });
const context = await browser.newContext({ viewport: { width: Number(flags.w ?? 1440), height: Number(flags.h ?? 900) }, colorScheme: flags.dark ? "dark" : "light", reducedMotion: "reduce" });
const page = await context.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && !m.text().includes("404") && errors.push(m.text().slice(0, 300)));
page.on("pageerror", (e) => errors.push(String(e).slice(0, 300)));
await page.goto(urlOf(route), { waitUntil: "networkidle", timeout: 120_000 });
await page.waitForFunction(() => document.documentElement.dataset.ready === "true", null, { timeout: 30_000 }).catch(() => errors.push("data not ready"));
await page.waitForTimeout(Number(flags.wait ?? 1200));

for (const step of steps) {
  const i = step.indexOf("=");
  const kind = step.slice(0, i);
  const arg = step.slice(i + 1);
  try {
    if (kind === "click") await page.locator(arg).first().click({ timeout: 8000 });
    else if (kind === "dblclick") await page.locator(arg).first().dblclick({ timeout: 8000 });
    else if (kind === "type") await page.keyboard.type(arg, { delay: 20 });
    else if (kind === "key") await page.keyboard.press(arg);
    else if (kind === "wait") await page.waitForTimeout(Number(arg));
    else if (kind === "waitfor") await page.locator(arg).first().waitFor({ timeout: 15000 });
    else if (kind === "goto") {
      await page.goto(urlOf(arg), { waitUntil: "networkidle" });
      await page.waitForTimeout(1200);
    } else if (kind === "fill") {
      const [sel, val] = arg.split("|");
      await page.locator(sel).first().fill(val);
    } else if (kind === "drag") {
      // drag=<css>|dx|dy[|hold]  presses at the element's centre, moves by (dx, dy) in steps, releases.
      const [sel, dx, dy, hold] = arg.split("|");
      const box = await page.locator(sel).first().boundingBox({ timeout: 8000 });
      if (!box) throw new Error(`no box for ${sel}`);
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + Number(dx), y + Number(dy), { steps: 12 });
      if (hold) {
        await page.waitForTimeout(Number(hold));
        await page.screenshot({ path: join(outDir, "drag-hold.png") });
      }
      await page.mouse.up();
      await page.waitForTimeout(450);
    } else if (kind === "eval") console.log(`eval: ${JSON.stringify(await page.evaluate(arg))}`);
    else if (kind === "shot") {
      await page.waitForTimeout(500);
      await page.screenshot({ path: join(outDir, `${arg}.png`), fullPage: !!flags.full });
      console.log(`shot ${arg}`);
    }
    if (kind === "click" || kind === "key") await page.waitForTimeout(450);
  } catch (e) {
    console.log(`step failed: ${step} — ${String(e.message).split("\n")[0]}`);
  }
}
await browser.close();
if (errors.length) console.log(`console errors:\n- ${[...new Set(errors)].join("\n- ")}`);
