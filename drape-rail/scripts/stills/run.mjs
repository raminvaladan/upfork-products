#!/usr/bin/env node
// Review stills in installed Chrome from a plain bundle.
//
//   node scripts/stills/run.mjs --out .review/try light:rest dark:detail
//   node scripts/stills/run.mjs --w 390 --h 844 --dpr 3 --out .review/phone light:rest
//   node scripts/stills/run.mjs --p1 --out .review/p1          # every P1 still, desktop and phone
//
// A spec is theme:state[:index]. Closes its server and browser when done.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { startSite } from "./site.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(name);
  if (i < 0) return fallback;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const out = path.resolve(root, opt("--out", ".review/try"));
const dprArg = opt("--dpr", "1");
const width = Number(opt("--w", 1440));
const height = Number(opt("--h", 900));
const p1 = args.includes("--p1");
let jobs = args.filter((a) => !a.startsWith("--")).map((spec) => ({ spec, width, height, dprs: dprArg.split(",").map(Number), phone: width < 700 }));
if (p1) {
  jobs = [];
  for (const theme of ["light", "dark"]) {
    for (const s of ["rest", "hover", "detail", "tray", "tray-chosen"]) jobs.push({ spec: `${theme}:${s}`, width: 1440, height: 900, dprs: [1, 2] });
    for (const s of ["rest", "detail", "guide", "tray", "tray-chosen", "bag"]) jobs.push({ spec: `${theme}:${s}`, width: 390, height: 844, dprs: [1, 3], phone: true });
  }
  jobs.push({ spec: "light:rest", width: 320, height: 568, dprs: [2], phone: true });
}

fs.mkdirSync(out, { recursive: true });
const { port, server } = await startSite(root);
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
let failed = 0;
try {
  for (const job of jobs) {
    for (const dpr of job.dprs) {
      const context = await browser.newContext({
        viewport: { width: job.width, height: job.height }, deviceScaleFactor: dpr,
        ...(job.phone ? { isMobile: true, hasTouch: true } : {}),
      });
      const page = await context.newPage();
      const logs = [];
      page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && logs.push(m.text()));
      page.on("pageerror", (e) => logs.push(`pageerror ${e.message}`));
      page.on("response", (r) => r.status() >= 400 && logs.push(`${r.status()} ${new URL(r.url()).pathname}`));
      const [theme, state, index] = job.spec.split(":");
      await page.goto(`http://127.0.0.1:${port}/?theme=${theme}&state=${state}&index=${index ?? 0}`);
      await page.waitForFunction("window.__done", null, { timeout: 60000 });
      // Phone stills show the screen as a shopper sees it. A full-page capture would draw the sticky pill
      // in the middle of the page, over the name and price, which no phone ever shows. The detail sheet
      // gets a second still, scrolled by most of a screen.
      const name = `${job.width}x${job.height}-${theme}-${state}${index ? `-${index}` : ""}@${dpr}x.png`;
      await page.screenshot({ path: path.join(out, name) });
      if (job.phone && state === "detail") {
        await page.evaluate((h) => window.scrollTo(0, h * 0.8), job.height);
        await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
        await page.screenshot({ path: path.join(out, name.replace("-detail@", "-detail-scrolled@")) });
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      console.log(name, overflow > 0 ? `HORIZONTAL OVERFLOW ${overflow}px` : "", logs.length ? `logs: ${logs.join(" | ")}` : "");
      if (logs.length || overflow > 0) failed++;
      await context.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
process.exitCode = failed ? 1 : 0;
