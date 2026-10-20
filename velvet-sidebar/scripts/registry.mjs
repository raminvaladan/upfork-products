#!/usr/bin/env node
/**
 * Writes registry/: what UpFork lists, laid out the way its importer reads a dropped project.
 *
 *   node scripts/registry.mjs        (or: pnpm registry)
 *
 * - registry/components/velvet-sidebar/…  the component as it is (tests and README left out): what buyers install;
 * - registry/components/demo/…            the demos' helpers (data, silk backdrop, dock, the Kinora app): only the
 *                                         demos import them, so the importer keeps them out of the install;
 * - registry/demos/…                      the three live previews.
 *
 * The photos stay in public/velvet/ at the project's root: the demos name their paths ("/velvet/…"), which is how
 * UpFork finds them, hosts them and points the code at the hosted copies.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "registry");

async function copyTree(from, to, transform) {
  let count = 0;
  for (const entry of await fs.readdir(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__tests__") continue;
      count += await copyTree(src, dst, transform);
      continue;
    }
    if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(entry.name) || /^readme/i.test(entry.name)) continue;
    if (entry.name === "demo-nav.tsx") continue; // the local pages' switcher
    await fs.mkdir(path.dirname(dst), { recursive: true });
    let text = await fs.readFile(src, "utf8");
    if (transform) text = transform(text);
    await fs.writeFile(dst, text);
    count++;
  }
  return count;
}

const LOOK = "// @upfork layout=full-page background=plain\n";

const DEMOS = {
  // The default: docked in a small dark streaming app; the billboard and rows follow the sidebar.
  "default.tsx": `${LOOK}import { InApp } from "../components/demo/in-app";

export default function VelvetSidebarInApp() {
  return <InApp theme="dark" />;
}
`,
  // The reference composition: floating over dark silk, with a dock to try every option. Follows the site's theme.
  "showcase.tsx": `${LOOK}import { Showcase } from "../components/demo/showcase";

export default function VelvetSidebarShowcase() {
  return <Showcase />;
}
`,
  // The same app in light theme, as a rail that peeks open on hover.
  "rail.tsx": `${LOOK}import { InApp } from "../components/demo/in-app";

export default function VelvetSidebarRail() {
  return <InApp theme="light" defaultCollapsed peekOnHover />;
}
`,
};

await fs.rm(out, { recursive: true, force: true });
const component = await copyTree(path.join(root, "components", "velvet-sidebar"), path.join(out, "components", "velvet-sidebar"));
const helpers = await copyTree(path.join(root, "components", "demo"), path.join(out, "components", "demo"), (t) =>
  t.replaceAll('"@/components/velvet-sidebar"', '"../velvet-sidebar"'),
);
await fs.mkdir(path.join(out, "demos"), { recursive: true });
for (const [name, code] of Object.entries(DEMOS)) await fs.writeFile(path.join(out, "demos", name), code);
console.log(`registry/: ${component} component files, ${helpers} demo helpers, ${Object.keys(DEMOS).length} demos`);
