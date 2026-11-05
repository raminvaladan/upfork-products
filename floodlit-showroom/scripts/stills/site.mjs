// A small static site for proofs: builds the shaders and bundles, and serves them with public/. No Next, no dev server.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { build } from "esbuild";

export async function startSite(root) {
  execFileSync(process.execPath, [path.join(root, "scripts", "glsl.mjs")], { stdio: "inherit" });
  const site = path.join(root, ".review", "harness");
  fs.mkdirSync(site, { recursive: true });
  await build({
    entryPoints: [path.join(root, "scripts", "stills", "harness.ts"), path.join(root, "scripts", "stills", "live.ts")],
    bundle: true,
    format: "esm",
    target: "es2022",
    minify: true,
    outdir: site,
    logLevel: "warning",
  });
  const shell = (script) => `<!doctype html><html><head><meta charset="utf-8"><title>Floodlit</title><link rel="icon" href="data:,">
<style>@font-face{font-family:"Archivo";src:url("/archivo.woff2") format("woff2");font-weight:100 900;font-stretch:62% 125%}
:root{--d:"Archivo","Segoe UI",sans-serif;--t:"Archivo","Segoe UI",Arial,sans-serif}html,body{margin:0;height:100%;overflow:hidden}
#room{position:absolute;inset:0;width:100%;height:100%;display:block}#overlay{position:absolute;inset:0;pointer-events:none;transition:opacity .25s ease}</style>
</head><body><canvas id="room"></canvas><div id="overlay"></div><script type="module" src="/${script}.js"></script></body></html>`;
  fs.writeFileSync(path.join(site, "index.html"), shell("harness"));
  fs.writeFileSync(path.join(site, "live.html"), shell("live"));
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
  return { port: server.address().port, server };
}
