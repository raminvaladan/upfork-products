#!/usr/bin/env node
/**
 * Writes registry/: what UpFork lists, laid out the way its importer reads a dropped project.
 *
 *   node scripts/registry.mjs        (or: pnpm registry)
 *
 * - registry/components/media-folder/…  the component as it is (tests and README left out);
 * - registry/demos/…  the demos the live preview shows, each carrying its folders' items.
 *
 * The media stay in public/media/ at the project's root: the demos name their paths ("/media/…"), which is how
 * UpFork finds them, hosts them and points the code at the hosted copies. Drop the whole project folder (or a ZIP of
 * it) on Admin → New product: with registry/ there, only it is listed.
 */
import { build } from "esbuild";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "registry");
const component = path.join(root, "components", "media-folder");

async function copyTree(from, to) {
  let count = 0;
  for (const entry of await fs.readdir(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "__tests__") continue;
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

// The folders' items, evaluated from components/demo/items.ts so the demos and the site never drift apart.
const bundled = await build({
  entryPoints: [path.join(root, "components", "demo", "items.ts")],
  bundle: true,
  write: false,
  format: "cjs",
  platform: "node",
  alias: { "@": root },
  external: ["@/components/media-folder"],
  logLevel: "warning",
});
const mod = { exports: {} };
new Function("module", "exports", "require", bundled.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { myWorld, inspiration } = mod.exports;
if (myWorld?.length !== 12 || inspiration?.length !== 6) throw new Error("components/demo/items.ts did not give 12 + 6 items");
const list = (name, items) => `const ${name}: MediaItem[] = ${JSON.stringify(items, null, 2)};`;

// How UpFork lays the live preview out: a desktop a window tall, from the top of the page.
const LOOK = `// @upfork layout=full-page background=plain
`;
const IMPORTS = `import { MediaDesktop, MediaFolder, type MediaItem } from "../components/media-folder";
`;
const CREDITS = `// Photos from Unsplash and clips from Pexels (free to use), two loops rendered for this component, music by
// HoliznaCC0 (CC0). Swap in your own: every item is plain data.
`;

const DEMOS = {
  // The desktop as shipped, following the site's theme; "My World" opens by itself once.
  "default.tsx": `${LOOK}${IMPORTS}
${CREDITS}${list("myWorld", myWorld)}

${list("inspiration", inspiration)}

export default function MediaFolderDemo() {
  return (
    <MediaDesktop theme="auto" height="100vh">
      <MediaFolder id="world" label="My World" items={myWorld} defaultOpen />
      <MediaFolder id="inspiration" label="Inspiration" items={inspiration} color="#f59e0b" icon="folder-photos" layout="ring" cell={{ col: -4, row: -2 }} />
    </MediaDesktop>
  );
}
`,
  // Always dark, over the slow mesh wallpaper; both folders closed, waiting to be opened.
  "dark.tsx": `${LOOK}${IMPORTS}
${list("myWorld", myWorld)}

${list("inspiration", inspiration)}

export default function MediaFolderDark() {
  return (
    <MediaDesktop theme="dark" wallpaper="mesh" height="100vh">
      <MediaFolder id="world" label="My World" items={myWorld} seed={4} />
      <MediaFolder id="inspiration" label="Inspiration" items={inspiration} color="#f59e0b" icon="folder-photos" layout="ring" cell={{ col: 4, row: 2 }} />
    </MediaDesktop>
  );
}
`,
  // One warm folder that opens on a single click, on a plain gradient.
  "single.tsx": `${LOOK}${IMPORTS}
${list("inspiration", inspiration)}

export default function MediaFolderSingle() {
  return (
    <MediaDesktop wallpaper={{ from: "#fdf3e7", to: "#f6e3cc" }} theme="light" height="100vh">
      <MediaFolder id="inspiration" label="Inspiration" items={inspiration} color="#f59e0b" icon="folder-photos" openOn="click" layout="ring" sound />
    </MediaDesktop>
  );
}
`,
};

await fs.rm(out, { recursive: true, force: true });
const files = await copyTree(component, path.join(out, "components", "media-folder"));
await fs.mkdir(path.join(out, "demos"), { recursive: true });
for (const [name, code] of Object.entries(DEMOS)) await fs.writeFile(path.join(out, "demos", name), code);
console.log(`registry/: ${files} component files, ${Object.keys(DEMOS).length} demos`);
