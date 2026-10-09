#!/usr/bin/env node
/**
 * What the component weighs, minified and gzipped, with React and motion left out (your app has them):
 *
 * - the page's part: components/lightfall-hero/index.ts (the hero, ticker, picker, the worker's proxy);
 * - the render worker: gl/lightfall.worker.ts with the engine, renderer and shaders (what most browsers load);
 * - the main-thread engine: the same engine as a chunk loaded only where workers can't draw.
 *
 * A browser loads the first two, or the first and the last. The stylesheet is measured on its own.
 *
 *   node scripts/size.mjs        (or: pnpm size)
 */
import { build } from "esbuild";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dir = path.join(root, "components", "lightfall-hero");
const kb = (n) => `${(n / 1024).toFixed(1)} kB`;
const common = {
  bundle: true,
  minify: true,
  format: "esm",
  write: false,
  jsx: "automatic",
  external: ["react", "react-dom", "react/jsx-runtime", "motion", "motion/react"],
  loader: { ".css": "empty" },
  logLevel: "warning",
};

const page = await build({ ...common, entryPoints: [path.join(dir, "index.ts")], splitting: true, outdir: path.join(os.tmpdir(), "lightfall-size"), metafile: true });
const entry = page.outputFiles.find((f) => Object.entries(page.metafile.outputs).some(([k, o]) => path.resolve(k) === path.resolve(f.path) && o.entryPoint));
const chunks = page.outputFiles.filter((f) => f !== entry);
const worker = (await build({ ...common, entryPoints: [path.join(dir, "gl", "lightfall.worker.ts")] })).outputFiles[0];

const gz = (b) => gzipSync(b, { level: 9 }).length;
const row = (name, bytes) => console.log(`  ${name.padEnd(40)} ${kb(bytes.length).padStart(9)} minified ${kb(gz(bytes)).padStart(9)} gzipped`);
row("page (index.ts: hero, ticker, picker…)", entry.contents);
row("render worker (engine + shaders)", worker.contents);
for (const c of chunks) row("main-thread engine (fallback chunk)", c.contents);
const total = gz(entry.contents) + gz(worker.contents);
console.log(`  ${"page + worker (what most browsers load)".padEnd(40)} ${"".padStart(9)}          ${kb(total).padStart(9)} gzipped`);
const css = await fs.readFile(path.join(dir, "styles.css"));
row("styles.css", css);
console.log("  React and motion excluded: your app already has them.");
