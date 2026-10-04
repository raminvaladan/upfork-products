#!/usr/bin/env node
// Writes registry/components/: OrbitGallery as the flat files UpFork's code editor and the shadcn CLI take
// (components/orbit-gallery*.ts(x), importing each other as @/components/orbit-gallery-*). The editor takes at most
// 20 files, so the small pure modules are merged: the layouts with the math helpers, the theme with the stylesheet.
// The demos in registry/demos/ are written by hand.
//
//   node scripts/registry.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SRC = path.join(ROOT, "package", "src");
const OUT = path.join(ROOT, "registry", "components");

/** Flat name → the source files it holds, in the order they are concatenated. */
const GROUPS = {
  "orbit-gallery.tsx": ["OrbitGallery.tsx", "index.ts"],
  "orbit-gallery-scene.tsx": ["Scene.tsx"],
  "orbit-gallery-cards.tsx": ["Cards/Card.tsx"],
  "orbit-gallery-card-material.ts": ["Cards/CardMaterial.ts"],
  "orbit-gallery-textures.ts": ["Cards/useTextureLoader.ts"],
  "orbit-gallery-floor.tsx": ["Floor/ReflectiveGrid.tsx"],
  "orbit-gallery-effects.tsx": ["Effects.tsx"],
  "orbit-gallery-camera-rig.tsx": ["Rig/CameraRig.tsx"],
  "orbit-gallery-store.ts": ["hooks/store.ts"],
  "orbit-gallery-hook.ts": ["hooks/useOrbitGallery.ts"],
  "orbit-gallery-input.ts": ["hooks/useInertialDrag.ts"],
  "orbit-gallery-layouts.ts": ["Floor/constants.ts", "math.ts", "layouts/transform.ts", "layouts/arc.ts", "layouts/grid.ts", "layouts/stack.ts", "layouts/index.ts"],
  "orbit-gallery-overlay.tsx": ["dom/Overlay.tsx"],
  "orbit-gallery-cursor.tsx": ["dom/Cursor.tsx"],
  "orbit-gallery-detail.tsx": ["dom/DetailView.tsx"],
  "orbit-gallery-a11y-list.tsx": ["dom/A11yList.tsx"],
  "orbit-gallery-css-scroller.tsx": ["fallback/CssScroller.tsx"],
  "orbit-gallery-theme.ts": ["theme.ts", "styles.ts"],
  "orbit-gallery-types.ts": ["types.ts"],
};

const owner = new Map();
for (const [flat, files] of Object.entries(GROUPS)) for (const file of files) owner.set(file, flat);

const read = (file) => fs.readFileSync(path.join(SRC, file), "utf8").split("\r\n").join("\n");

/** The source file a relative specifier points at, from `from`. */
function resolve(spec, from) {
  if (!spec.startsWith(".")) return null;
  const base = path.posix.join(path.posix.dirname(from), spec);
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`]) if (owner.has(candidate)) return candidate;
  throw new Error(`${from}: "${spec}" isn't one of the package's files`);
}

const IMPORT_LINE = /^(import|export)\s[^;]*?\sfrom\s+["']([^"']+)["'];\n/gm;
const DYNAMIC = /import\(\s*["'](\.[^"']+)["']\s*\)/g;

function convert(flat, files) {
  const external = new Map(); // module → Set of import lines (kept verbatim)
  let body = "";
  let useClient = false;
  for (const file of files) {
    let text = read(file);
    if (/^"use client";\n/.test(text)) {
      useClient = true;
      text = text.replace(/^"use client";\n+/, "");
    }
    text = text.replace(IMPORT_LINE, (line, kind, spec) => {
      const target = resolve(spec, file);
      if (target === null) {
        // a package import: hoisted (identical lines merge)
        if (!external.has(spec)) external.set(spec, new Set());
        external.get(spec).add(line.trim());
        return "";
      }
      const targetFlat = owner.get(target);
      if (targetFlat === flat) {
        // the symbols live in this very file now; a re-export of them is already covered by their own `export`
        return "";
      }
      return `${line.replace(spec, `@/components/${targetFlat.replace(/\.tsx?$/, "")}`)}`;
    });
    text = text.replace(DYNAMIC, (whole, spec) => {
      const target = resolve(spec, file);
      return `import("@/components/${owner.get(target).replace(/\.tsx?$/, "")}")`;
    });
    body += `${body ? "\n" : ""}// ── from package/src/${file} ${"─".repeat(Math.max(4, 96 - file.length))}\n${text.trim()}\n`;
  }
  // imports of our own flat files that were rewritten stay in the body; move them to the top
  const ours = [];
  body = body.replace(/^(import|export)\s[^;]*?\sfrom\s+["']@\/components\/orbit-gallery[^"']*["'];\n/gm, (line) => {
    ours.push(line.trim());
    return "";
  });
  const header = [
    useClient ? '"use client";\n' : "",
    `// OrbitGallery for UpFork (made by scripts/registry.mjs from package/src; edit the source, not this file).\n`,
    ...mergeImports([...external.values()].flatMap((lines) => [...lines])),
    ...mergeImports(ours),
  ].join("\n");
  return `${header}\n\n${body.replace(/\n{3,}/g, "\n\n")}`;
}

/**
 * One import statement per module: concatenated files often import the same module with overlapping names, and
 * TypeScript rejects a name imported twice. Re-exports and default imports are kept as they are.
 */
function mergeImports(lines) {
  const named = new Map(); // "type|module" → Set of names
  const other = [];
  for (const line of lines) {
    const match = /^import\s+(type\s+)?\{([^}]*)\}\s+from\s+["']([^"']+)["'];$/s.exec(line);
    if (!match) {
      if (!other.includes(line)) other.push(line);
      continue;
    }
    const key = `${match[1] ? "type" : ""}|${match[3]}`;
    if (!named.has(key)) named.set(key, new Set());
    for (const name of match[2].split(",").map((n) => n.trim()).filter(Boolean)) named.get(key).add(name);
  }
  const merged = [];
  for (const [key, names] of named) {
    const [kind, module] = key.split("|");
    // a name imported as a value doesn't need its `type` twin
    const list = [...names].filter((n) => !(n.startsWith("type ") && names.has(n.slice(5))));
    merged.push(`import ${kind ? "type " : ""}{ ${list.join(", ")} } from "${module}";`);
  }
  return [...merged, ...other];
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const [flat, files] of Object.entries(GROUPS)) fs.writeFileSync(path.join(OUT, flat), convert(flat, files));

// Every file of the package must be in exactly one group.
const all = [];
(function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else all.push(path.relative(SRC, full).split(path.sep).join("/"));
  }
})(SRC);
const missing = all.filter((file) => file !== "index.ts" && !owner.has(file));
if (missing.length) throw new Error(`not in any group: ${missing.join(", ")}`);

const written = fs.readdirSync(OUT);
const biggest = Math.max(...written.map((f) => fs.statSync(path.join(OUT, f)).size));
console.log(`${written.length} files in registry/components (the editor takes up to 20), the biggest ${(biggest / 1024).toFixed(1)} KB (up to 100)`);
if (written.length > 20 || biggest > 100 * 1024) process.exitCode = 1;
