#!/usr/bin/env node
// Makes review stills in installed Chrome, from a plain bundle: no Next server, so this laptop keeps its memory.
//
//   node scripts/stills/run.mjs --out .review/try --dpr 1 --frames 8 night:rest day:rest night:focus:2 night:hover:2
//   node scripts/stills/run.mjs --all --out .review/p1
//
// A spec is theme:state[:shoe]. Closes its server and browser when it is done.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright-core";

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
const dpr = Number(opt("--dpr", 1));
const frames = Number(opt("--frames", 8));
const width = Number(opt("--w", 1440));
const height = Number(opt("--h", 900));
const idle = opt("--idle", "0");
const all = args.includes("--all");
let specs = args.filter((a) => !a.startsWith("--"));
if (all) {
  specs = [];
  for (const theme of ["night", "day"]) {
    specs.push(`${theme}:rest`, `${theme}:hover:2`);
    for (let i = 0; i < 10; i++) specs.push(`${theme}:focus:${i}`);
  }
}

execFileSync(process.execPath, [path.join(root, "scripts", "glsl.mjs")], { stdio: "inherit" });
const site = path.join(root, ".review", "harness");
fs.mkdirSync(site, { recursive: true });
fs.mkdirSync(out, { recursive: true });
await build({
  entryPoints: [path.join(root, "scripts", "stills", "harness.ts")],
  bundle: true,
  format: "esm",
  target: "es2022",
  outfile: path.join(site, "harness.js"),
  logLevel: "warning",
});
fs.writeFileSync(
  path.join(site, "index.html"),
  `<!doctype html><html><head><meta charset="utf-8"><title>Floodlit still</title>
<style>@font-face{font-family:"Archivo";src:url("/archivo.woff2") format("woff2");font-weight:100 900;font-stretch:62% 125%}
:root{--d:"Archivo","Segoe UI",sans-serif;--t:"Archivo","Segoe UI",Arial,sans-serif}html,body{margin:0;height:100%;overflow:hidden}
#room{position:absolute;inset:0;width:100%;height:100%;display:block}#overlay{position:absolute;inset:0;pointer-events:none}</style>
</head><body><canvas id="room"></canvas><div id="overlay"></div><script type="module" src="/harness.js"></script></body></html>`,
);

fs.copyFileSync(path.join(root, "node_modules/@fontsource-variable/archivo/files/archivo-latin-wdth-normal.woff2"), path.join(site, "archivo.woff2"));

const types = { ".html": "text/html", ".js": "text/javascript", ".webp": "image/webp", ".png": "image/png", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const rel = url.pathname === "/" ? "index.html" : url.pathname.slice(1);
  for (const base of [site, path.join(root, "public")]) {
    const file = path.join(base, rel);
    if (file.startsWith(base) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      res.writeHead(200, { "content-type": types[path.extname(file)] ?? "application/octet-stream" });
      fs.createReadStream(file).pipe(res);
      return;
    }
  }
  res.writeHead(404);
  res.end();
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port;

const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--enable-webgl", "--use-gl=angle"],
});
let failed = 0;
try {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr });
  for (const spec of specs) {
    const [theme, state, shoe] = spec.split(":");
    const page = await context.newPage();
    const logs = [];
    page.on("console", (m) => logs.push(m.text()));
    page.on("pageerror", (e) => logs.push(`pageerror ${e.message}`));
    const started = Date.now();
    await page.goto(`http://127.0.0.1:${port}/?theme=${theme}&state=${state}&shoe=${shoe ?? 0}&frames=${frames}&idle=${idle}`);
    await page.waitForFunction("window.__done", null, { timeout: 180000 });
    await page.evaluate("document.fonts.ready");
    const done = await page.evaluate("window.__done");
    if (done.error) {
      failed++;
      console.log(spec, "ERROR", done.error, logs.join(" | "));
    } else {
      const name = `${theme}-${state}${shoe !== undefined ? `-${String(shoe).padStart(2, "0")}` : ""}.png`;
      await page.screenshot({ path: path.join(out, name), type: "png" });
      const extra = logs.filter((l) => !l.startsWith("STILL"));
      console.log(spec, `${((Date.now() - started) / 1000).toFixed(1)} s`, done.renderer, "glError", done.error ?? done.error === 0 ? 0 : "", extra.length ? extra.join(" | ") : "");
    }
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
process.exit(failed ? 1 : 0);
