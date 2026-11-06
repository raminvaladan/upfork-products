// A small static site for review stills: one esbuild bundle and public/. No Next, no dev server.
// Written for Hangline after Floodlit's scripts/stills/site.mjs (read, not imported).
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { build } from "esbuild";

export async function startSite(root) {
  const site = path.join(root, ".review", "harness");
  fs.mkdirSync(site, { recursive: true });
  await build({
    entryPoints: [path.join(root, "scripts", "stills", "harness.tsx")],
    bundle: true,
    format: "esm",
    target: "es2022",
    minify: true,
    jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
    tsconfig: path.join(root, "tsconfig.json"),
    outdir: site,
    logLevel: "warning",
  });
  const fonts = {
    "serif.woff2": "node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2",
    "text.woff2": "node_modules/@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2",
  };
  for (const [name, from] of Object.entries(fonts)) fs.copyFileSync(path.join(root, from), path.join(site, name));
  fs.writeFileSync(
    path.join(site, "index.html"),
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Ellund</title><link rel="icon" href="data:,">
<style>@font-face{font-family:"Instrument Serif";src:url("/serif.woff2") format("woff2");font-weight:400;font-display:block}
@font-face{font-family:"Hanken Grotesk";src:url("/text.woff2") format("woff2");font-weight:100 900;font-display:block}
:root{--hl-display:"Instrument Serif",Georgia,serif;--hl-text:"Hanken Grotesk","Segoe UI",sans-serif}
html,body{margin:0;height:100%}body{background:#ece8e1}html[data-theme=dark] body{background:#1c1b19}
#root{height:100%}.ell-page{height:100%}
.ell-cord{display:grid;place-items:start center;width:44px;height:44px;margin-top:-6px;color:var(--hl-muted)}
@media (max-width:699px){html,body,#root,.ell-page{height:auto;min-height:100%}}</style>
<link rel="stylesheet" href="/harness.css"></head><body><div id="root"></div><script type="module" src="/harness.js"></script></body></html>`,
  );
  const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".avif": "image/avif", ".png": "image/png", ".woff2": "font/woff2" };
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    const rel = url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname.slice(1));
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
