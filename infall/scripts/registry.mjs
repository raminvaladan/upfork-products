#!/usr/bin/env node
// Writes registry/components/: the hero and the black hole as the flat files UpFork's code editor and the shadcn CLI
// take (components/infall-*.ts(x), importing each other as @/components/infall-*). The editor takes no CSS files, so
// the hero's stylesheet becomes a string the hero renders in a <style> element. The demos in registry/demos/ are
// written by hand.
//
//   node scripts/registry.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "registry", "components");

/** Each source file and its flat name. */
const FILES = {
  "components/black-hole/engine/settings.ts": "infall-settings.ts",
  "components/black-hole/engine/geodesics.ts": "infall-geodesics.ts",
  "components/black-hole/engine/geodesics.worker.ts": "infall-geodesics.worker.ts",
  "components/black-hole/engine/tables.ts": "infall-tables.ts",
  "components/black-hole/engine/shaders.ts": "infall-shaders.ts",
  "components/black-hole/engine/sparkles.ts": "infall-sparkles.ts",
  "components/black-hole/engine/core.ts": "infall-core.ts",
  "components/black-hole/engine/render.worker.ts": "infall-render.worker.ts",
  "components/black-hole/engine/prepare.ts": "infall-prepare.ts",
  "components/black-hole/engine/engine.ts": "infall-engine.ts",
  "components/black-hole/BlackHole.tsx": "infall-black-hole.tsx",
  "components/black-hole/stand-in.tsx": "infall-stand-in.tsx",
  "components/sections/infall-hero/infall-hero.tsx": "infall-hero.tsx",
  "components/sections/infall-hero/parts.tsx": "infall-hero-parts.tsx",
  "components/sections/infall-hero/types.ts": "infall-hero-types.ts",
  "components/sections/infall-hero/data.ts": "infall-hero-data.ts",
};
const STYLESHEET = "components/sections/infall-hero/infall-hero.css";
const STYLES = "infall-hero-styles.ts";

/** A source file's text, with Unix line ends whatever the checkout uses. */
const read = (source) => fs.readFileSync(path.join(ROOT, source), "utf8").split("\r\n").join("\n");

/** The source file a module specifier points at (from `from`), or null when it isn't one of ours. */
function resolve(spec, from) {
  let base;
  if (spec.startsWith("@/components/infall-")) return null; // already flat
  if (spec.startsWith("@/")) base = spec.slice(2);
  else if (spec.startsWith(".")) base = path.posix.join(path.posix.dirname(from), spec);
  else return null;
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`]) if (FILES[candidate]) return candidate;
  throw new Error(`${from}: "${spec}" is a file of ours that has no flat name in scripts/registry.mjs`);
}

function convert(source) {
  let text = read(source);
  // workers are found next to the file that starts them
  text = text.replace(/new URL\(\s*(["'])([^"']+)\1\s*,\s*import\.meta\.url\s*\)/g, (whole, quote, spec) => {
    const target = resolve(spec, source);
    return `new URL(${quote}./${FILES[target]}${quote}, import.meta.url)`;
  });
  // the stylesheet becomes a string the hero renders itself
  if (text.includes('import "./infall-hero.css";')) {
    text = text.replace('import "./infall-hero.css";', 'import { INFALL_HERO_CSS } from "@/components/infall-hero-styles";');
    const open = "      className={`ifh ${className}`}\n    >\n";
    if (!text.includes(open)) throw new Error(`${source}: the hero's <section> isn't where the script expects it`);
    text = text.replace(open, `${open}      <style>{INFALL_HERO_CSS}</style>\n`);
  }
  // every other import of ours by its flat name
  text = text.replace(/(\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)(["'])([^"']+)\2/g, (whole, lead, quote, spec) => {
    const target = resolve(spec, source);
    if (!target) return whole;
    return `${lead}${quote}@/components/${FILES[target].replace(/\.tsx?$/, "")}${quote}`;
  });
  // (the workers' own "./infall-…" addresses are meant to be relative)
  if (/["'](?:\.\.?\/(?!infall-)|@\/components\/(?!infall-))/.test(text))
    throw new Error(`${source}: an import of ours was left unconverted`);
  return text;
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const [source, flat] of Object.entries(FILES)) fs.writeFileSync(path.join(OUT, flat), convert(source));

const css = read(STYLESHEET).replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
fs.writeFileSync(
  path.join(OUT, STYLES),
  `// The hero's styles, rendered by the hero in a <style> element. Every class, custom property and keyframe starts\n// with ifh-, so nothing collides with your own CSS.\nexport const INFALL_HERO_CSS = \`${css}\`;\n`,
);

const files = fs.readdirSync(OUT);
const sizes = files.map((f) => fs.statSync(path.join(OUT, f)).size);
const biggest = Math.max(...sizes);
console.log(`${files.length} files in registry/components (the editor takes up to 20), the biggest ${(biggest / 1024).toFixed(1)} KB (up to 100)`);
if (files.length > 20 || biggest > 100 * 1024) process.exitCode = 1;
