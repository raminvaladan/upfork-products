#!/usr/bin/env node
// Hydration and shader warnings, which only a development build reports. React runs in StrictMode here, so effects run
// twice as well. Starts its own `next dev` on a free port for the length of the check, and closes it and the browser.
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const PORT = 6814;
const BASE = `http://localhost:${PORT}`;
const next = spawn(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "dev", "-p", String(PORT)], { cwd: root, stdio: "ignore" });
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--enable-webgl", "--use-gl=angle"] });
let failed = 0;
const check = (name, ok, extra = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "pass" : "FAIL"}  ${name}${extra ? `: ${extra}` : ""}`);
};

try {
  for (let i = 0; i < 180; i++) {
    try {
      if ((await fetch(`${BASE}/`)).ok) break;
    } catch {}
    await new Promise((r) => setTimeout(r, 1000));
  }
  const cases = [
    ["/", 1440, 900, {}],
    ["/", 390, 844, {}],
    ["/?shoe=red-high", 1440, 900, {}],
    ["/lab?rtl=1", 1440, 900, {}],
    ["/lab?theme=auto", 1440, 900, { colorScheme: "light" }],
    ["/lab?theme=auto", 1440, 900, { colorScheme: "dark" }],
    ["/lab?section=1", 1280, 800, {}],
  ];
  for (const [url, width, height, extra] of cases) {
    const context = await browser.newContext({ viewport: { width, height }, ...extra });
    const page = await context.newPage();
    const problems = [];
    page.on("console", (m) => {
      const text = m.text();
      if (m.type() === "error" || m.type() === "warning") problems.push(text);
    });
    page.on("pageerror", (e) => problems.push(e.message));
    await page.addInitScript(() => {
      window.__shaderLog = [];
      for (const name of ["getShaderInfoLog", "getProgramInfoLog"]) {
        const real = WebGL2RenderingContext.prototype[name];
        WebGL2RenderingContext.prototype[name] = function (...args) {
          const log = real.apply(this, args);
          if (log && log.trim()) window.__shaderLog.push(log.trim().slice(0, 200));
          return log;
        };
      }
      const compile = WebGL2RenderingContext.prototype.compileShader;
      WebGL2RenderingContext.prototype.compileShader = function (shader) {
        compile.call(this, shader);
        const log = this.getShaderInfoLog(shader);
        return log;
      };
    });
    await page.goto(BASE + url, { timeout: 120000 });
    await page.waitForSelector('.fl-body[data-gl="ready"]', { timeout: 120000 });
    await page.waitForTimeout(1500);
    const hydration = problems.filter((p) => /hydrat|did not match|server rendered/i.test(p));
    const shaderLog = await page.evaluate(() => window.__shaderLog);
    const tag = `${url} at ${width}${extra.colorScheme ? `, ${extra.colorScheme}` : ""}`;
    check(`${tag}: no hydration warning`, hydration.length === 0, hydration[0]?.slice(0, 300) ?? "");
    check(`${tag}: no shader warnings`, shaderLog.length === 0, shaderLog[0] ?? "");
    check(`${tag}: console clean`, problems.length === 0, problems[0]?.slice(0, 300) ?? "");
    await context.close();
  }
} finally {
  await browser.close();
  next.kill();
}
if (failed) process.exitCode = 1;
