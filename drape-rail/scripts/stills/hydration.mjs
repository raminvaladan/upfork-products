#!/usr/bin/env node
// Hydration warnings, which only a development build reports, in StrictMode (next.config.ts), so effects run twice
// as well. Run against the dev server (the `drape` entry in launch.json, :6901): every case loads, waits, and
// reports any console error or warning, and any React message about hydration.
//
//   node scripts/stills/hydration.mjs --url http://localhost:6901
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const args = process.argv.slice(2);
const base = (args.includes("--url") ? args[args.indexOf("--url") + 1] : "http://localhost:6901").replace(/\/$/, "");
const out = path.join(root, ".review", "p7");
fs.mkdirSync(out, { recursive: true });
const results = [];
const ok = (name, pass, detail = "") => {
  results.push({ name, pass: !!pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"} ${name}${detail ? "  (" + detail + ")" : ""}`);
};
const cases = [
  ["the store", "/", 1440, 900],
  ["the store on a phone", "/", 390, 844],
  ["a deep link to a piece", "/?piece=dunmo-boxy-leather-jacket", 1440, 900],
  ["a deep link on a phone", "/?piece=dunmo-boxy-leather-jacket", 390, 844],
  ["a short wide window", "/", 1280, 630],
  ["a tablet", "/", 768, 1024],
];
const browser = await chromium.launch({ channel: "chrome", headless: true });
try {
  // the first request compiles the page: wait for it once, untimed
  for (let i = 0; i < 120; i++) {
    try { if ((await fetch(`${base}/`)).ok) break; } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  for (const [name, url, w, h] of cases) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...(w < 700 ? { isMobile: true, hasTouch: true } : {}) });
    const page = await ctx.newPage();
    const said = [];
    page.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") said.push(`${m.type()}: ${m.text().slice(0, 160)}`); });
    page.on("pageerror", (e) => said.push(`pageerror: ${e.message.slice(0, 160)}`));
    page.on("response", (r) => { if (r.status() >= 400) said.push(`error: ${r.status()} ${r.url().replace(base, "")}`); });
    // HL_LOOK: the same pages in one of the review's looks (polish)
    const look = process.env.HL_LOOK ? `${url.includes("?") ? "&" : "?"}look=${process.env.HL_LOOK}` : "";
    await page.goto(base + url + look, { waitUntil: "load", timeout: 120000 });
    await new Promise((r) => setTimeout(r, 3000));
    // a step and an open in StrictMode, where effects ran twice
    const next = page.locator('.hl-arrow[aria-label="Next piece"]');
    if (url === "/" && (await next.count())) {
      await next.click({ timeout: 5000 }).catch(() => undefined);
      await new Promise((r) => setTimeout(r, 1200));
    }
    const hydration = said.filter((s) => /hydrat|did not match|server rendered|mismatch/i.test(s));
    ok(`${name}: no hydration message`, hydration.length === 0, hydration.slice(0, 2).join(" | "));
    // Next's own dev messages (HMR, the dev indicator) are not the component's
    const other = said.filter((s) => !/hydrat|did not match|mismatch/i.test(s) && !/\[HMR\]|\[Fast Refresh\]|webpack-hmr|turbopack|Download the React DevTools/i.test(s) && !/Failed to load resource/.test(s));
    ok(`${name}: console clean`, other.length === 0, other.slice(0, 2).join(" | "));
    await ctx.close();
  }
} finally {
  await browser.close();
}
fs.writeFileSync(path.join(out, "hydration.json"), JSON.stringify(results, null, 1));
console.log(`${results.filter((x) => x.pass).length}/${results.length} passed`);
