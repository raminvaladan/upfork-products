#!/usr/bin/env node
// The controls' states sheet (polish): every control in each of its states, captured from the real component in
// installed Chrome by real hovers, presses and keyboard focus. Writes one PNG per theme and look and a JSON of the
// crops, which states_sheet.py lays out.
//
//   node scripts/stills/states.mjs --out .review/states [--look a] [--theme light]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import { startSite } from "./site.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2);
const opt = (n, f) => { const i = args.indexOf(n); return i < 0 ? f : args[i + 1]; };
const out = path.resolve(root, opt("--out", ".review/states"));
const looks = opt("--look", "a").split(",");
const themes = opt("--theme", "light,dark").split(",");
fs.mkdirSync(out, { recursive: true });

const { port, server } = await startSite(root);
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  for (const look of looks) for (const theme of themes) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
    const page = await ctx.newPage();
    const shots = [];
    let n = 0;
    const open = async (q = "") => {
      await page.goto(`http://127.0.0.1:${port}/?theme=${theme}&state=live&look=${look}${q}`);
      await page.waitForFunction("window.__done");
      await page.mouse.move(2, 890);
      await wait(200);
    };
    // one crop of an element (or a box round several), in one state
    const shot = async (control, state, sel, act) => {
      const loc = page.locator(sel).first();
      await loc.scrollIntoViewIfNeeded().catch(() => {});
      if (act) await act(loc);
      await wait(260);
      const b = await loc.boundingBox();
      if (!b) return;
      const pad = 12;
      const file = path.join(out, `${look}-${theme}-${String(n++).padStart(3, "0")}.png`);
      await page.screenshot({ path: file, clip: { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), width: b.width + 2 * pad, height: b.height + 2 * pad } });
      shots.push({ control, state, file });
      // a press is released away from the control, so it never clicks
      await page.mouse.move(2, 890);
      await page.mouse.up().catch(() => {});
      await page.evaluate(() => document.activeElement instanceof HTMLElement && document.activeElement.blur());
      await wait(120);
    };
    const hover = (loc) => loc.hover();
    const press = async (loc) => { await loc.hover(); await page.mouse.down(); };
    const focus = async (loc) => { await page.keyboard.press("Shift"); await loc.focus(); };
    const disable = (loc) => loc.evaluate((e) => e.setAttribute("aria-disabled", "true"));

    await open();
    const pill = ".hl-rail-panel .hl-pill";
    await shot("Primary button", "rest: an invitation", pill);
    await shot("Primary button", "hover", pill, hover);
    await shot("Primary button", "pressed", pill, press);
    await shot("Primary button", "keyboard focus", pill, focus);
    const size = (t) => page.locator(".hl-rail-panel .hl-size", { hasText: new RegExp(`^${t}$`) });
    await shot("Size", "rest", ".hl-rail-panel .hl-size >> nth=1");
    await shot("Size", "hover", ".hl-rail-panel .hl-size >> nth=1", hover);
    await shot("Size", "pressed", ".hl-rail-panel .hl-size >> nth=1", press);
    await shot("Size", "keyboard focus", ".hl-rail-panel .hl-size >> nth=1", focus);
    await shot("Size", "sold out, struck", ".hl-rail-panel .hl-size[data-out]");
    await size("S").click();
    await wait(200);
    await shot("Size", "chosen", ".hl-rail-panel .hl-size[aria-checked=\"true\"]");
    await shot("Primary button", "ready, with the price", pill);
    await page.click(pill);
    await wait(900);
    await shot("Primary button", "added: the confirmation on the button", pill);
    await shot("Bag", "with a count", ".hl-bag-button");
    await shot("Bag", "hover", ".hl-bag-button", hover);
    await shot("Bag", "keyboard focus", ".hl-bag-button", focus);
    await shot("Colour", "rest", ".hl-rail-panel .hl-swatch >> nth=1");
    await shot("Colour", "hover", ".hl-rail-panel .hl-swatch >> nth=1", hover);
    await shot("Colour", "keyboard focus", ".hl-rail-panel .hl-swatch >> nth=1", focus);
    await shot("Colour", "chosen", ".hl-rail-panel .hl-swatch[aria-checked=\"true\"]");
    await shot("Arrows and counter", "rest", ".hl-rail-panel .hl-counter-row");
    await shot("Arrows and counter", "hover on next", ".hl-rail-panel .hl-arrows", async () => page.hover('.hl-rail-panel .hl-arrow[aria-label="Next piece"]'));
    await shot("Arrows and counter", "pressed", ".hl-rail-panel .hl-arrows", async () => { await page.hover('.hl-rail-panel .hl-arrow[aria-label="Next piece"]'); await page.mouse.down(); });
    await shot("Arrows and counter", "keyboard focus", ".hl-rail-panel .hl-arrows", async () => { await page.keyboard.press("Shift"); await page.focus('.hl-rail-panel .hl-arrow[aria-label="Next piece"]'); });
    await shot("Arrows and counter", "disabled (loop off, at an end)", ".hl-rail-panel .hl-arrows", async () => page.locator('.hl-rail-panel .hl-arrow[aria-label="Previous piece"]').evaluate((e) => e.setAttribute("aria-disabled", "true")));
    await page.locator('.hl-rail-panel .hl-arrow[aria-label="Previous piece"]').evaluate((e) => e.removeAttribute("aria-disabled"));
    await shot("See the piece", "rest", ".hl-rail-panel .hl-see");
    await shot("See the piece", "hover", ".hl-rail-panel .hl-see", hover);
    await shot("See the piece", "keyboard focus", ".hl-rail-panel .hl-see", focus);
    await shot("Clothing, Accessories", "rest", ".hl-switch");
    await shot("Clothing, Accessories", "hover", ".hl-switch", async () => page.hover(".hl-switch-item >> nth=1"));
    await shot("Clothing, Accessories", "keyboard focus", ".hl-switch", async () => { await page.keyboard.press("Shift"); await page.focus(".hl-switch-item >> nth=1"); });
    await shot("Pull cord", "rest", ".ell-cord");
    await shot("Pull cord", "hover", ".ell-cord", hover);
    await shot("Pull cord", "pressed", ".ell-cord", press);
    await shot("Pull cord", "keyboard focus", ".ell-cord", focus);

    // the piece's own view
    await page.click(".hl-rail-panel .hl-see");
    await wait(1100);
    await shot("Back", "rest", ".hl-detail .hl-back");
    await shot("Back", "hover", ".hl-detail .hl-back", hover);
    await shot("Back", "keyboard focus", ".hl-detail .hl-back", focus);
    await shot("Views", "rest, the first chosen", ".hl-detail .hl-tabs");
    await shot("Views", "hover", ".hl-detail .hl-tabs", async () => page.hover(".hl-detail .hl-tab >> nth=1"));
    await shot("Views", "keyboard focus", ".hl-detail .hl-tabs", async () => { await page.keyboard.press("Shift"); await page.focus(".hl-detail .hl-tab >> nth=1"); });
    await shot("Save", "rest", ".hl-detail .hl-save");
    await shot("Save", "hover", ".hl-detail .hl-save", hover);
    await shot("Save", "keyboard focus", ".hl-detail .hl-save", focus);
    await page.click(".hl-detail .hl-save");
    await wait(300);
    await shot("Save", "chosen", ".hl-detail .hl-save");
    await shot("Wear it with", "rest", ".hl-detail .hl-wear-item >> nth=0");
    await shot("Wear it with", "hover", ".hl-detail .hl-wear-item >> nth=0", hover);
    await shot("Wear it with", "keyboard focus", ".hl-detail .hl-wear-item >> nth=0", focus);

    // a failed add
    await open("&fail=1");
    await size("S").click();
    await page.click(pill);
    await wait(1200);
    await shot("Primary button", "failed, the size kept", pill);
    fs.writeFileSync(path.join(out, `${look}-${theme}.json`), JSON.stringify(shots, null, 1));
    console.log(look, theme, shots.length, "crops");
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}
