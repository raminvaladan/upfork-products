#!/usr/bin/env node
// Without JavaScript (P5, on the production build): the server's markup shows a plain list of every piece with
// its link, picture, name and price (@media (scripting: none), L-DDAQ), and none of the room's controls.
//
//   pnpm build && pnpm start
//   node scripts/stills/nojs.mjs --url http://127.0.0.1:6900/
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2);
const url = args.includes("--url") ? args[args.indexOf("--url") + 1] : "http://127.0.0.1:6900/";
const out = path.join(root, ".review", "p6");
fs.mkdirSync(out, { recursive: true });
const results = [];
const ok = (name, pass, detail = "") => {
  results.push({ name, pass: !!pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"} ${name}${detail ? "  (" + detail + ")" : ""}`);
};
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, javaScriptEnabled: false });
    const page = await ctx.newPage();
    // HL_LOOK: the same page in one of the review's looks (polish)
    await page.goto(process.env.HL_LOOK ? `${url}${url.includes("?") ? "&" : "?"}look=${process.env.HL_LOOK}` : url, { waitUntil: "load" });
    await new Promise((r) => setTimeout(r, 800));
    const r = await page.evaluate(() => {
      const fb = document.querySelector(".hl-fallback");
      const shown = (el) => !!el && getComputedStyle(el).display !== "none" && el.getBoundingClientRect().height > 0;
      const items = fb ? [...fb.querySelectorAll("li")] : [];
      return {
        fallback: shown(fb),
        items: items.length,
        links: items.filter((li) => li.querySelector("a[href]")).length,
        named: items.filter((li) => /€/.test(li.textContent ?? "")).length,
        imgs: items.filter((li) => li.querySelector("img")).length,
        controlsShown: [...document.querySelectorAll(".hl-arrow, .hl-see, .hl-pill, .hl-swatch, .hl-size, .hl-switch-item, .hl-bag-button")].filter(shown).length,
        sideways: document.documentElement.scrollWidth > innerWidth,
      };
    });
    ok(`no JS ${w}: the plain list is shown`, r.fallback, `${r.items} pieces`);
    ok(`no JS ${w}: every piece has its link, picture and price`, r.items >= 8 && r.links === r.items && r.imgs === r.items && r.named === r.items, `${r.links} links, ${r.imgs} pictures, ${r.named} prices`);
    ok(`no JS ${w}: no control that needs scripts is shown`, r.controlsShown === 0, `${r.controlsShown} shown`);
    ok(`no JS ${w}: no sideways scroll of the page`, !r.sideways);
    await page.screenshot({ path: path.join(out, `nojs-${w}.png`) });
    await ctx.close();
  }
} finally {
  await browser.close();
}
fs.writeFileSync(path.join(out, "nojs.json"), JSON.stringify(results, null, 1));
console.log(`${results.filter((x) => x.pass).length}/${results.length} passed`);
