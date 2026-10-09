#!/usr/bin/env node
/**
 * How much the component weighs: components/media-folder bundled and minified with React and motion left out (your
 * app has them already), gzipped, chunk by chunk. The desktop and folder icons are what every page loads; the
 * windows load when a folder is first hovered, focused or touched; the expanded view after the first open; the
 * sound only for folders with `sound`. The stylesheet is measured on its own.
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
const dir = path.join(root, "components", "media-folder");
const out = await build({
  entryPoints: [path.join(dir, "index.ts")],
  bundle: true,
  splitting: true,
  minify: true,
  format: "esm",
  outdir: path.join(os.tmpdir(), "media-folder-size"),
  write: false,
  metafile: true,
  jsx: "automatic",
  external: ["react", "react-dom", "react/jsx-runtime", "motion", "motion/react"],
  loader: { ".css": "empty" },
  logLevel: "warning",
});
const kb = (n) => `${(n / 1024).toFixed(1)} kB`;
const outputs = out.metafile.outputs;
const key = (f) => Object.keys(outputs).find((k) => path.resolve(k) === path.resolve(f.path));
const gz = new Map(out.outputFiles.map((f) => [key(f), gzipSync(f.contents, { level: 9 }).length]));
const min = new Map(out.outputFiles.map((f) => [key(f), f.contents.length]));
/** A chunk plus everything it imports statically: what has to arrive before it runs. */
const closure = (k, seen = new Set()) => {
  if (seen.has(k)) return seen;
  seen.add(k);
  for (const i of outputs[k].imports) if (i.kind === "import-statement" && outputs[i.path]) closure(i.path, seen);
  return seen;
};
const entry = Object.keys(outputs).find((k) => outputs[k].entryPoint?.endsWith("index.ts"));
const lazy = (name) => Object.keys(outputs).find((k) => Object.keys(outputs[k].inputs).some((i) => i.endsWith(name)) && k !== entry);
const first = closure(entry);
const minus = (set) => new Set([...set].filter((k) => !first.has(k)));
const sum = (set, m) => [...set].reduce((s, k) => s + m.get(k), 0);
const rows = [
  ["desktop + folders (every page)", first],
  ["windows + content (first hover/focus)", minus(closure(lazy("MediaWindow.tsx")))],
  ["expanded view (after the first open)", minus(closure(lazy("ExpandedView.tsx")))],
  ["sound (folders with sound only)", minus(closure(lazy("sound.ts")))],
];
for (const [name, set] of rows) console.log(`  ${name.padEnd(42)} ${kb(sum(set, min)).padStart(8)} minified ${kb(sum(set, gz)).padStart(8)} gzipped`);
console.log(`  ${"all of it".padEnd(42)} ${kb([...min.values()].reduce((a, b) => a + b, 0)).padStart(8)} minified ${kb([...gz.values()].reduce((a, b) => a + b, 0)).padStart(8)} gzipped  (React and motion excluded)`);
const css = await fs.readFile(path.join(dir, "styles.css"));
console.log(`  ${"styles.css".padEnd(42)} ${kb(css.length).padStart(8)} raw      ${kb(gzipSync(css, { level: 9 }).length).padStart(8)} gzipped`);
