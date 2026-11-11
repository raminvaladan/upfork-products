#!/usr/bin/env node
// Contrast on real pixels (L-SB37): for each state, a screenshot with every text made transparent, plus each
// text element's box and colour. scripts/stills/contrast.py then measures each text against the worst 1% of
// the pixels behind it: 4.5:1 for text, 3:1 for large text and for the edges of controls.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { startSite } from "./site.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
// one folder per look when HL_LOOK is set (polish: the three looks)
const out = path.join(root, ".review", process.env.HL_LOOK ? `contrast-${process.env.HL_LOOK}` : "contrast");
fs.mkdirSync(out, { recursive: true });
const { port, server } = await startSite(root);
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const jobs = [];
for (const theme of ["light", "dark"]) {
  for (const state of ["rest", "hover", "detail", "guide", "tray", "tray-chosen", "bag"]) jobs.push({ theme, state, w: 1440, h: 900 });
  for (const state of ["rest", "detail", "tray-chosen", "bag"]) jobs.push({ theme, state, w: 390, h: 844, touch: true });
}
const index = [];
try {
  for (const j of jobs) {
    const ctx = await browser.newContext({ viewport: { width: j.w, height: j.h }, ...(j.touch ? { isMobile: true, hasTouch: true } : {}) });
    const page = await ctx.newPage();
    await page.goto(`http://127.0.0.1:${port}/?theme=${j.theme}&state=${j.state}`);
    await page.waitForFunction("window.__done");
    await new Promise((r) => setTimeout(r, 500));
    const texts = await page.evaluate(() => {
      const outT = [];
      const walker = document.createTreeWalker(document.querySelector(".hl"), NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (!n.textContent.trim()) continue;
        const el = n.parentElement;
        if (!el || el.closest(".hl-sr, [aria-hidden='true'] .hl-sr, .hl-fallback, [inert]")) continue;
        const cs = getComputedStyle(el);
        if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) === 0) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        for (const r of range.getClientRects()) {
          if (r.width < 2 || r.height < 2 || r.right < 0 || r.bottom < 0 || r.left > innerWidth || r.top > innerHeight) continue;
          // only text a shopper can see: under a modal's scrim it is covered and out of use
          const hit = document.elementFromPoint(Math.min(innerWidth - 1, r.left + r.width / 2), Math.min(innerHeight - 1, r.top + r.height / 2));
          if (!hit || !(hit === el || el.contains(hit) || hit.contains(el))) continue;
          outT.push({ text: n.textContent.trim().slice(0, 30), x: r.left, y: r.top, w: r.width, h: r.height, color: cs.color, size: parseFloat(cs.fontSize), weight: Number(cs.fontWeight) });
        }
      }
      return outT;
    });
    await page.addStyleTag({ content: "*{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;caret-color:transparent!important;text-decoration-color:transparent!important}" });
    await new Promise((r) => setTimeout(r, 100));
    const name = `${j.w}x${j.h}-${j.theme}-${j.state}`;
    await page.screenshot({ path: path.join(out, `${name}-bg.png`) });
    fs.writeFileSync(path.join(out, `${name}.json`), JSON.stringify(texts));
    index.push(name);
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}
fs.writeFileSync(path.join(out, "index.json"), JSON.stringify(index));
console.log(index.length, "states captured");
