#!/usr/bin/env node
/**
 * Writes the frame manifest as a TypeScript module (components/hero/hero-manifest.ts) for the hero to import.
 *
 * Why a module and not the JSON: the paths in it ("/hero/frames/desktop/", "/hero/poster.webp"…) are then written
 * out in code, which is how UpFork finds a product's assets, hosts them and points the code at the hosted copies; a
 * JSON file in public/ is only fetched, never read for paths, and can't be imported.
 *
 *   node scripts/hero-frames/module.mjs            (from public/hero/manifest.json)
 *
 * `npm run hero:frames` runs it at the end on its own.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export async function writeManifestModule(manifest, outFile) {
  // The selection indices are only a record of the pipeline's work; the page doesn't need them.
  const kept = { ...manifest };
  delete kept.selection;
  const body = JSON.stringify(kept, null, 2);
  const text = `// Written by scripts/hero-frames (npm run hero:frames) from public/hero/manifest.json. Don't edit by hand:
// regenerate it from a new video instead (see README.md, "Regenerating the frames").
import type { HeroManifest } from "./engine/manifest";

export const heroManifest: HeroManifest = ${body};
`;
  await fs.mkdir(path.dirname(outFile), { recursive: true });
  await fs.writeFile(outFile, text);
  return outFile;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
  const manifest = JSON.parse(await fs.readFile(path.join(root, "public", "hero", "manifest.json"), "utf8"));
  const out = await writeManifestModule(manifest, path.join(root, "components", "hero", "hero-manifest.ts"));
  console.log(`  wrote ${path.relative(root, out)}`);
}
