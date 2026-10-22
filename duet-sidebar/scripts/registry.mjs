#!/usr/bin/env node
/**
 * Writes registry/: what UpFork lists, laid out the way its importer reads a dropped project.
 *
 *   node scripts/registry.mjs        (or: pnpm registry)
 *
 * - registry/components/duet-sidebar/…  the component as it is (tests and README left out): what buyers install;
 * - registry/components/demo/…          the demos' helpers (data, the crimson bloom, the Playtide app, the phone): only
 *                                       the demos import them, so the importer keeps them out of the install;
 * - registry/demos/…                    the three live previews.
 *
 * The photos stay in public/duet/ at the project's root: the demos name their paths ("/duet/…"), which is how UpFork
 * finds them, hosts them and points the code at the hosted copies. The demo fonts sit beside demo.css, which names them
 * in url()s: UpFork hosts those the same way.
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
    if (!/\.(tsx?|jsx?|css|md|json)$/.test(entry.name)) {
      await fs.copyFile(src, dst); // fonts and other binaries, as they are
      count++;
      continue;
    }
    let text = await fs.readFile(src, "utf8");
    if (transform) text = transform(text);
    await fs.writeFile(dst, text);
    count++;
  }
  return count;
}

const LOOK = "// @upfork layout=full-page background=plain\n";

const DEMOS = {
  // The default: Duet in a small dark Playtide app, the panel folded into the dock; the mark unfurls it.
  "default.tsx": `${LOOK}import { InApp } from "../components/demo/in-app";

export default function DuetSidebarInApp() {
  return <InApp theme="dark" />;
}
`,
  // The reference composition: the dock alone on the crimson bloom, with a dock of options. Follows the site's theme.
  "showcase.tsx": `${LOOK}import { Showcase } from "../components/demo/showcase";

export default function DuetSidebarShowcase() {
  return <Showcase />;
}
`,
  // The same component in a 390 px phone frame: a floating bottom dock with the raised mark, and a bottom sheet.
  "phone.tsx": `${LOOK}import { Phone } from "../components/demo/phone";

export default function DuetSidebarPhone() {
  return <Phone />;
}
`,
};

await fs.rm(out, { recursive: true, force: true });
const component = await copyTree(path.join(root, "components", "duet-sidebar"), path.join(out, "components", "duet-sidebar"));
const helpers = await copyTree(path.join(root, "components", "demo"), path.join(out, "components", "demo"), (t) =>
  t.replaceAll('"@/components/duet-sidebar"', '"../duet-sidebar"'),
);
await fs.mkdir(path.join(out, "demos"), { recursive: true });
for (const [name, code] of Object.entries(DEMOS)) await fs.writeFile(path.join(out, "demos", name), code);
console.log(`registry/: ${component} component files, ${helpers} demo helpers and fonts, ${Object.keys(DEMOS).length} demos`);
