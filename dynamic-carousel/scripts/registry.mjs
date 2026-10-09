#!/usr/bin/env node
/**
 * Writes registry/: what UpFork lists, laid out the way its importer reads a dropped project.
 *
 *   node scripts/registry.mjs        (or: pnpm registry)
 *
 * - registry/components/dynamic-carousel/…  the component, as it is (its tests and README left out): what buyers get;
 * - registry/components/demo/…  the demo's slides, pictures' addresses, fonts and sections: only the demos use them;
 * - registry/demos/…  the live previews, one per way of using it, each saying how UpFork lays it out.
 *
 * No Styles: the component brings its own stylesheet (styles.css, imported by DynamicCarousel.tsx) and the demos use
 * plain Tailwind. The pictures and the clip stay in public/carousel/ at the project's root: the code names their paths
 * (components/demo/media.ts), which is how UpFork finds them, hosts them and points the code at the hosted copies.
 * Drop the whole project folder (or a ZIP of it) on Admin → New product: with registry/ there, only it is listed.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "registry");
const DEMO_FILES = ["slides.ts", "media.ts", "demo-fonts.ts", "sections.tsx"];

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
    if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(entry.name) || entry.name === "README.md") continue;
    await fs.mkdir(path.dirname(dst), { recursive: true });
    await fs.copyFile(src, dst);
    count++;
  }
  return count;
}

const look = (layout) => `// @upfork layout=${layout} background=plain\n`;

const head = `import { demoFonts } from "../components/demo/demo-fonts";
`;

const DEMOS = {
  // The card on the catalog: ten mixed slides at the default feel, light or dark with the site.
  "default.tsx": `${look("full-width")}${head}import { EditorialSection, inkColors } from "../components/demo/sections";

export default function EditorialDemo() {
  return (
    <div style={demoFonts} className={\`antialiased \${inkColors}\`}>
      <EditorialSection heading={false} bare />
    </div>
  );
}
`,
  // At full strength on a dark band: depth 0.8, tilt 0.9, a cyan accent, its own slideshow.
  "glass.tsx": `${look("full-width")}${head}import { GlassSection } from "../components/demo/sections";

export default function GlassDemo() {
  return (
    <div style={demoFonts} className="antialiased">
      <GlassSection priority />
    </div>
  );
}
`,
  // Everything turned down: a straight, flat rail with the ordinary pointer and no detail view.
  "minimal.tsx": `${look("full-width")}${head}import { RoomsSection, inkColors } from "../components/demo/sections";

export default function MinimalDemo() {
  return (
    <div style={demoFonts} className={\`pb-[clamp(24px,4vw,56px)] antialiased \${inkColors}\`}>
      <RoomsSection priority bare />
    </div>
  );
}
`,
  // The whole demo page: a studio's site with all three.
  "page.tsx": `${look("full-page")}${head}import { AtelierPage } from "../components/demo/sections";

export default function AtelierPageDemo() {
  return (
    <div style={demoFonts}>
      <AtelierPage />
    </div>
  );
}
`,
};

await fs.rm(out, { recursive: true, force: true });
const files = await copyTree(path.join(root, "components", "dynamic-carousel"), path.join(out, "components", "dynamic-carousel"));
await fs.mkdir(path.join(out, "components", "demo"), { recursive: true });
for (const name of DEMO_FILES) await fs.copyFile(path.join(root, "components", "demo", name), path.join(out, "components", "demo", name));
await fs.mkdir(path.join(out, "demos"), { recursive: true });
for (const [name, code] of Object.entries(DEMOS)) await fs.writeFile(path.join(out, "demos", name), code);

console.log(`  registry/: ${files} component files, ${DEMO_FILES.length} demo files, ${Object.keys(DEMOS).length} demos`);
