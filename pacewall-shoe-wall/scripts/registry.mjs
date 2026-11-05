#!/usr/bin/env node
/**
 * Writes registry/: what UpFork lists, laid out the way its importer reads a dropped project.
 *
 *   node scripts/registry.mjs        (or: pnpm registry)
 *
 * - registry/components/shoe-wall/...  the component, as it is: what a shop gets;
 * - registry/components/demo/...  the demo shop, its shoes and its font: only the demos use them;
 * - registry/demos/...  the live previews, each saying how UpFork lays it out.
 *
 * The test bench in src/app/qa stays out: it repeats shoes for stress tests, and repeats do not
 * belong on a real wall. The pictures stay in public/shoes/ at the project's root: the code names
 * their paths (components/demo/photos.ts), which is how UpFork finds and hosts them.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "registry");
await fs.rm(out, { recursive: true, force: true });

async function copy(from, to, change = (text) => text) {
  let count = 0;
  for (const entry of await fs.readdir(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) {
      count += await copy(src, dst, change);
      continue;
    }
    await fs.mkdir(path.dirname(dst), { recursive: true });
    if (/\.(tsx?|css)$/.test(entry.name)) await fs.writeFile(dst, change(await fs.readFile(src, "utf8")));
    else await fs.copyFile(src, dst);
    count++;
  }
  return count;
}

const toDemo = (text) => text.replaceAll('"@/data/', '"@/components/demo/');
const component = await copy(path.join(root, "src/components/shoe-wall"), path.join(out, "components/shoe-wall"));
let demoFiles = await copy(path.join(root, "src/components/demo"), path.join(out, "components/demo"), toDemo);
for (const name of ["shoes.ts", "photos.ts"]) {
  await fs.copyFile(path.join(root, "src/data", name), path.join(out, "components/demo", name));
  demoFiles++;
}
const shoes = path.join(out, "components/demo/shoes.ts");
await fs.writeFile(shoes, toDemo(await fs.readFile(shoes, "utf8")).replaceAll('from "./photos"', 'from "@/components/demo/photos"'));

const look = (layout) => `// @upfork layout=${layout} background=plain\n`;
const DEMOS = {
  "default.tsx": `${look("full-page")}import { KinraStore } from "@/components/demo/KinraStore";

export default function StoreDemo() {
  return <KinraStore />;
}
`,
  "guest.tsx": `${look("full-page")}import { GuestPage } from "@/components/demo/GuestPage";

export default function GuestDemo() {
  return <GuestPage />;
}
`,
  "small-shop.tsx": `${look("full-page")}import { SmallShop } from "@/components/demo/SmallShop";

export default function SmallShopDemo() {
  return <SmallShop />;
}
`,
};
await fs.mkdir(path.join(out, "demos"), { recursive: true });
for (const [name, text] of Object.entries(DEMOS)) await fs.writeFile(path.join(out, "demos", name), text);
console.log(`registry/: ${component} component files, ${demoFiles} demo files, ${Object.keys(DEMOS).length} demos`);
