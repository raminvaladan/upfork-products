#!/usr/bin/env node
// Hangline in a plain Vite app, in StrictMode: the component, its data and its pictures copied in as a buyer
// would, built, served, and bought from. The app lives in .review/vite-host (not in the repository). Its packages
// come from the local pnpm store (`pnpm install --offline`). index.html carries an empty favicon, so a missing one
// is not counted against the component.
//
//   node scripts/stills/vite-host.mjs
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const app = path.join(root, ".review", "vite-host");
const PORT = 6917;
fs.mkdirSync(path.join(app, "src"), { recursive: true });
const write = (rel, text) => fs.writeFileSync(path.join(app, rel), text);
write("package.json", JSON.stringify({
  name: "hangline-vite-host", private: true, type: "module",
  dependencies: { react: "19.2.8", "react-dom": "19.2.8" },
  devDependencies: { vite: "8.3.5", "@vitejs/plugin-react": "*", "@types/react": "*", "@types/react-dom": "*", typescript: "*" },
}, null, 1));
write("vite.config.mjs", `import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig({ plugins: [react()] });
`);
write("index.html", `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" /><title>Hangline in Vite</title><link rel="icon" href="data:," /></head>
  <body style="margin:0;background:#ece8e1"><div id="root" style="height:100vh"></div><script type="module" src="/src/main.tsx"></script></body>
</html>
`);
write(path.join("src", "main.tsx"), `import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Hangline from "./hangline/hangline";
import { garments } from "./ellund/garments";
import { accessories } from "./ellund/accessories";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Hangline garments={garments} accessories={accessories} storeName="A Vite shop" heading="In a Vite app." theme="light"
      wall={{ src: "/hangline/room/wall-relief.webp" }} tray={{ src: "/hangline/room/tray.webp" }} syncUrl />
  </StrictMode>,
);
`);
fs.rmSync(path.join(app, "src", "data"), { recursive: true, force: true });
for (const [from, to] of [["registry/hangline", "src/hangline"], ["registry/ellund", "src/ellund"], ["public/hangline", "public/hangline"]]) {
  fs.rmSync(path.join(app, to), { recursive: true, force: true });
  fs.cpSync(path.join(root, from), path.join(app, to), { recursive: true });
}
const pnpm = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
if (!fs.existsSync(path.join(app, "node_modules", "vite"))) {
  const inst = spawnSync(pnpm, ["install", "--offline", "--ignore-workspace"], { cwd: app, encoding: "utf8", shell: true });
  console.log(inst.stdout.split("\n").slice(-4).join("\n"), inst.stderr.slice(0, 600));
  if (inst.status !== 0) process.exit(1);
}
const vite = path.join(app, "node_modules", "vite", "bin", "vite.js");
const built = spawnSync(process.execPath, [vite, "build"], { cwd: app, encoding: "utf8" });
console.log(built.stdout.split("\n").filter((l) => /built|error|\.js|\.css/.test(l)).slice(0, 6).join("\n"));
if (built.status !== 0) {
  console.log(built.stderr.slice(0, 1500));
  process.exit(1);
}
const server = spawn(process.execPath, [vite, "preview", "--port", String(PORT), "--strictPort"], { cwd: app, stdio: "ignore" });
const browser = await chromium.launch({ channel: "chrome", headless: true });
let failed = 0;
const check = (name, ok, extra = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${extra ? `  (${extra})` : ""}`);
};
try {
  for (let i = 0; i < 40; i++) {
    try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, ...(w < 700 ? { isMobile: true, hasTouch: true } : {}) });
    const page = await ctx.newPage();
    const problems = [];
    page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && problems.push(m.text().slice(0, 160)));
    page.on("pageerror", (e) => problems.push(e.message.slice(0, 160)));
    page.on("response", (r) => r.status() >= 400 && problems.push(`${r.status()} ${r.url()}`));
    await page.goto(`http://127.0.0.1:${PORT}/`);
    await page.waitForFunction(() => { const p = document.querySelector('.hl-piece[data-i="0"]'); return p && getComputedStyle(p).visibility !== "hidden"; }, null, { timeout: 30000 });
    check(`Vite ${w}: the rail is drawn`, true);
    const tap = (sel) => (w < 700 ? page.tap(sel) : page.click(sel));
    await tap('.hl-arrow[aria-label="Next piece"]');
    await page.waitForTimeout(1100);
    check(`Vite ${w}: a step moves the rail`, (await page.textContent(".hl-rail-panel .hl-counter")).includes("2"));
    await tap(".hl-see");
    await page.waitForSelector('.hl-detail[role="dialog"]', { timeout: 5000 });
    await page.waitForTimeout(900);
    check(`Vite ${w}: a piece opens, and the address names it`, page.url().includes("piece="), page.url());
    const tile = page.locator('.hl-detail .hl-size:not([aria-disabled="true"])').first();
    await tile.scrollIntoViewIfNeeded();
    await (w < 700 ? tile.tap() : tile.click());
    const pill = page.locator(".hl-detail .hl-pill");
    await (w < 700 ? pill.tap() : pill.click());
    await page.waitForSelector('.hl-detail .hl-pill[data-state="added"]', { timeout: 5000 }).catch(() => undefined);
    check(`Vite ${w}: the piece goes in the bag`, (await page.locator('.hl-detail .hl-pill[data-state="added"]').count()) === 1);
    // a deep link, in StrictMode
    await page.goto(`http://127.0.0.1:${PORT}/?piece=${await page.evaluate(() => new URLSearchParams(location.search).get("piece"))}`);
    await page.waitForSelector('.hl-detail[role="dialog"]', { timeout: 8000 }).catch(() => undefined);
    check(`Vite ${w}: a deep link opens its piece`, (await page.locator('.hl-detail[role="dialog"]').count()) === 1);
    await page.screenshot({ path: path.join(root, ".review", "p7", `vite-${w}.png`) });
    check(`Vite ${w}: console clean`, problems.length === 0, problems.slice(0, 2).join(" | "));
    await ctx.close();
  }
} finally {
  await browser.close();
  server.kill();
}
if (failed) process.exitCode = 1;
