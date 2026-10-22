#!/usr/bin/env node
// Copies the three self-hosted fonts (Fontsource, latin subset) beside the hero's CSS, which loads them with
// @font-face url("./fonts/…"). `next build` here cannot reach Google Fonts, and UpFork's importer does not see
// next/font/local paths, so the files travel with the component. `pnpm fonts` then runs scripts/fonts-trim.py
// (Python, fontTools) to cut them to the weights and features the hero uses.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "src", "components", "maple-hero", "fonts");
const files = [
  ["@fontsource-variable/fraunces", "fraunces-latin-full-normal.woff2"],
  ["@fontsource-variable/fraunces", "fraunces-latin-full-italic.woff2"],
  ["@fontsource-variable/inter-tight", "inter-tight-latin-wght-normal.woff2"],
  ["@fontsource-variable/jetbrains-mono", "jetbrains-mono-latin-wght-normal.woff2"],
];
fs.mkdirSync(out, { recursive: true });
for (const [pkg, file] of files) {
  const src = path.join(root, "node_modules", ...pkg.split("/"), "files", file);
  fs.copyFileSync(src, path.join(out, file));
  console.log(`${file}  ${(fs.statSync(src).size / 1024).toFixed(1)} KB`);
}
