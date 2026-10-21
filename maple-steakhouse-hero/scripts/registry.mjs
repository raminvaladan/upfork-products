#!/usr/bin/env node
/**
 * Writes registry/: what UpFork lists, laid out the way its importer reads a dropped project.
 *
 *   pnpm registry
 *
 * - registry/components/maple-hero/…  the component as buyers install it: no tests, its fonts beside its CSS;
 * - registry/components/demo/…         the demo page's palette switcher (only the demos use it: never installed);
 * - registry/demos/…                   the live preview's demos, each a whole page.
 *
 * Maple's frames and posters stay in public/maple/ at the project's root. The generated manifests name them
 * ("/maple/…"), which is how UpFork finds them, hosts them and points the code at the hosted copies. Drop the whole
 * project folder (or its ZIP) on Admin → New product: with registry/ there, only it is listed.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "registry");

async function copyTree(from, to) {
  let count = 0;
  for (const entry of await fs.readdir(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) {
      count += await copyTree(src, dst);
      continue;
    }
    if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(entry.name) || /^readme/i.test(entry.name)) continue;
    await fs.mkdir(path.dirname(dst), { recursive: true });
    await fs.copyFile(src, dst);
    count++;
  }
  return count;
}

// How UpFork lays the live preview out: a hero a window tall, from the top of the page.
const LOOK = "// @upfork layout=full-page background=plain\n";

const DEMOS = {
  // The full hero on Red Banquette, with the palette switcher (five swatches with names) at the counter's end.
  "default.tsx": `${LOOK}"use client";

import { MapleDemo } from "../components/demo/MapleDemo";
import { SteakhouseJsonLd } from "../components/maple-hero/SteakhouseJsonLd";
import { heroSettings } from "../components/maple-hero/hero-settings";

export default function Demo() {
  return (
    <main>
      <SteakhouseJsonLd settings={heroSettings} />
      <MapleDemo initial="banquette" />
    </main>
  );
}
`,
  // The light palette, fixed: cream butcher paper, oxblood ink, Maple's scarf in oxblood.
  "butcher.tsx": `${LOOK}"use client";

import { MapleHero } from "../components/maple-hero/MapleHero";

export default function Demo() {
  return (
    <main>
      <MapleHero palette="butcher" />
    </main>
  );
}
`,
};

await fs.rm(out, { recursive: true, force: true });
const component = await copyTree(path.join(root, "src", "components", "maple-hero"), path.join(out, "components", "maple-hero"));
const demo = await copyTree(path.join(root, "src", "components", "demo"), path.join(out, "components", "demo"));
await fs.mkdir(path.join(out, "demos"), { recursive: true });
for (const [name, code] of Object.entries(DEMOS)) await fs.writeFile(path.join(out, "demos", name), code);
console.log(`registry/: ${component} component files, ${demo} demo files, ${Object.keys(DEMOS).length} demos`);
