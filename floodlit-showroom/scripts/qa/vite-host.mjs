#!/usr/bin/env node
// Floodlit in a plain Vite app, in StrictMode: the component copied in as a buyer would, built, served and bought from.
// The app lives in .review/vite-host (not in the repository); its packages come from the local pnpm store. Its index.html
// carries an empty favicon, so a missing one is not counted against the component.
//   node scripts/qa/vite-host.mjs
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const app = path.join(root, ".review", "vite-host");
for (const [from, to] of [["registry/floodlit", "src/floodlit"], ["registry/varsa", "src/varsa"], ["public/shoes", "public/shoes"], ["public/wall", "public/wall"]]) {
  fs.rmSync(path.join(app, to), { recursive: true, force: true });
  fs.cpSync(path.join(root, from), path.join(app, to), { recursive: true });
}
const vite = path.join(app, "node_modules", "vite", "bin", "vite.js");
const built = spawnSync(process.execPath, [vite, "build"], { cwd: app, encoding: "utf8" });
console.log(built.stdout.split("\n").filter((l) => /built|error|worker|\.js/.test(l)).slice(0, 8).join("\n"));
if (built.status !== 0) {
  console.log(built.stderr.slice(0, 1500));
  process.exit(1);
}
const server = spawn(process.execPath, [vite, "preview", "--port", "6817", "--strictPort"], { cwd: app, stdio: "ignore" });
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--enable-webgl", "--use-gl=angle"] });
let failed = 0;
const check = (name, ok, extra = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "pass" : "FAIL"}  ${name}${extra ? `: ${extra}` : ""}`);
};
try {
  for (let i = 0; i < 40; i++) {
    try {
      if ((await fetch("http://127.0.0.1:6817/")).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const problems = [];
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") problems.push(m.text());
  });
  page.on("pageerror", (e) => problems.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) problems.push(`${r.status()} ${r.url()}`);
  });
  await page.addInitScript(() => {
    const Real = window.Worker;
    window.__workers = [];
    window.Worker = class extends Real {
      constructor(...args) {
        super(...args);
        window.__workers.push(this);
      }
    };
  });
  await page.goto("http://127.0.0.1:6817/");
  await page.waitForSelector('.fl-body[data-gl="ready"]', { timeout: 60000 });
  check("Vite: the room is ready", true);
  const thread = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const w = window.__workers[0];
        if (!w) return resolve("main");
        w.addEventListener("message", ({ data }) => data.type === "stats" && resolve(data.stats.thread));
        w.postMessage({ type: "call", method: "stats", args: [] });
        setTimeout(() => resolve("no answer"), 2000);
      }),
  );
  check("Vite: the room runs in a worker", thread === "worker", thread);
  await page.locator(".fl-link").nth(2).locator(".fl-card").click();
  await page.waitForSelector(".fl-focus[data-show]", { timeout: 8000 });
  await page.waitForTimeout(1200);
  await page.locator('.fl-tile:not([data-out])').first().click();
  await page.locator(".fl-pill").click();
  await page.waitForSelector('.fl-pill[data-state="added"]', { timeout: 4000 });
  check("Vite: a pair goes in the bag", true);
  await page.screenshot({ path: path.join(root, ".review", "p6-vite.png") });
  check("Vite: console clean", problems.length === 0, problems.slice(0, 2).join(" | "));
  await context.close();
} finally {
  await browser.close();
  server.kill();
}
if (failed) process.exitCode = 1;
