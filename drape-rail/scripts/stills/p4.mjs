#!/usr/bin/env node
// P4 stills: the tray at rest, with a piece under the pointer, and with a piece chosen; both themes, 1x and 2x.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { startSite } from "./site.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const out = path.join(root, ".review", "p4");
fs.mkdirSync(out, { recursive: true });
const { port, server } = await startSite(root);
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
try {
  for (const theme of ["light", "dark"]) {
    for (const dpr of [1, 2]) {
      const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: dpr });
      const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:${port}/?theme=${theme}&state=tray`);
      await page.waitForFunction("window.__done");
      await page.screenshot({ path: path.join(out, `1440x900-${theme}-tray@${dpr}x.png`) });
      const width = await page.evaluate(() => document.querySelector(".hl-tray").getBoundingClientRect().width / innerWidth);
      await page.locator(".hl-tray-link").nth(4).hover();
      await new Promise((r) => setTimeout(r, 450));
      await page.screenshot({ path: path.join(out, `1440x900-${theme}-tray-hover@${dpr}x.png`) });
      await page.locator(".hl-tray-link").nth(3).click();
      await new Promise((r) => setTimeout(r, 900));
      await page.mouse.move(5, 300);
      await new Promise((r) => setTimeout(r, 300));
      await page.screenshot({ path: path.join(out, `1440x900-${theme}-tray-chosen@${dpr}x.png`) });
      console.log(theme, dpr, "tray width share", width.toFixed(3));
      await ctx.close();
    }
  }
} finally {
  await browser.close();
  server.close();
}
