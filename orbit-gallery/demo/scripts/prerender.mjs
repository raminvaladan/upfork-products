#!/usr/bin/env node
// Renders the demo to static HTML after `vite build`: the server build's render() goes into dist/index.html where
// <!--app-html--> is, the JSON-LD where <!--structured-data--> is. Set SITE_URL (https://example.com) to make the
// share image, canonical and JSON-LD addresses absolute.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(ROOT, "dist");
const SSR = path.join(ROOT, "dist-ssr");
const site = (process.env.SITE_URL ?? "").replace(/\/$/, "");

const entry = fs.readdirSync(SSR).find((file) => /^entry-server\.(m?js)$/.test(file));
if (!entry) throw new Error("dist-ssr/entry-server.js is missing: run the SSR build first");
const { render, structuredData } = await import(pathToFileURL(path.join(SSR, entry)).href);

const file = path.join(DIST, "index.html");
let html = fs.readFileSync(file, "utf8");
html = html.replace("<!--app-html-->", render());
const json = JSON.stringify(structuredData(site)).replace(/</g, "\u003c");
html = html.replace("<!--structured-data-->", `<script type="application/ld+json">${json}</script>`);
if (site) {
  html = html.replaceAll('content="/og.jpg"', `content="${site}/og.jpg"`);
  html = html.replace("</title>", `</title>\n    <link rel="canonical" href="${site}/" />`);
}
fs.writeFileSync(file, html);
fs.rmSync(SSR, { recursive: true, force: true });
console.log(`prerendered ${path.relative(ROOT, file)} (${(Buffer.byteLength(html) / 1024).toFixed(1)} KB)`);
