#!/usr/bin/env node
/**
 * Writes registry/: what UpFork lists, laid out the way its importer reads a dropped project.
 *
 *   node scripts/registry.mjs        (or: npm run registry)
 *
 * - registry/components/perspective-cards/…  the component as it is (tests and README left out);
 * - registry/demos/…  the demos the live preview shows, each carrying its ten demo cards.
 *
 * The photos stay in public/cards/ at the project's root: the demos name their paths ("/cards/…"), which is how
 * UpFork finds them, hosts them and points the code at the hosted copies. Drop the whole project folder (or a ZIP of
 * it) on Admin → New product: with registry/ there, only it is listed.
 */
import { build } from "esbuild";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "registry");
const component = path.join(root, "components", "perspective-cards");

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

// The demo cards, evaluated from components/demo/items.ts so the demos and the site never drift apart.
const bundled = await build({
  entryPoints: [path.join(root, "components", "demo", "items.ts")],
  bundle: true,
  write: false,
  format: "cjs",
  platform: "node",
  alias: { "@": root },
  logLevel: "warning",
});
const mod = { exports: {} };
new Function("module", "exports", "require", bundled.outputFiles[0].text)(mod, mod.exports, () => ({}));
const items = mod.exports.demoItems;
if (!Array.isArray(items) || items.length !== 10) throw new Error("components/demo/items.ts did not give ten items");
const ITEMS = `const items: PerspectiveCardItem[] = ${JSON.stringify(items, null, 2)};`;

// How UpFork lays the live preview out: a hero section a window tall, from the top of the page.
const LOOK = `// @upfork layout=full-page background=plain
`;
const IMPORTS = `import PerspectiveCards, { type PerspectiveCardItem } from "../components/perspective-cards";
`;

const DEMOS = {
  // The component as shipped: orbit, the tuned defaults, the page's own theme.
  "default.tsx": `${LOOK}${IMPORTS}
// Photos from Unsplash (free to use); swap in your own: src, width and height are all a card needs.
${ITEMS}

export default function PerspectiveCardsDemo() {
  return (
    <PerspectiveCards
      items={items}
      headingAs="h1"
      eyebrow="The library · 120+ resources"
      headline={
        <>
          Everything you need,
          <br />
          <span style={{ color: "var(--pc-muted)" }}>in one place.</span>
        </>
      }
      subheadline="A growing library of tools, guides and resources to help you build better, move faster and create with confidence."
      cta={{ label: "Browse the library", href: "#", secondary: { label: "How it works", href: "#" } }}
      theme="auto"
    />
  );
}
`,
  // Always dark, a warm accent and the looser scatter layout.
  "dark.tsx": `${LOOK}${IMPORTS}
${ITEMS}

export default function PerspectiveCardsDark() {
  return (
    <PerspectiveCards
      items={items}
      eyebrow='theme="dark" · layout="scatter"'
      headline={
        <>
          Every detail,
          <br />
          <span style={{ color: "var(--pc-muted)" }}>even in the dark.</span>
        </>
      }
      subheadline="The same ten cards with a warm accent and a looser composition. Hover one, then open it."
      cta={{ label: "Get the component", href: "#", secondary: { label: "Tuning guide", href: "#" } }}
      theme="dark"
      accent="#ff7a3d"
      layout="scatter"
      seed={11}
    />
  );
}
`,
  // The arc over a headline set low: for shorter sections.
  "arc.tsx": `${LOOK}${IMPORTS}
${ITEMS}

export default function PerspectiveCardsArc() {
  return (
    <PerspectiveCards
      items={items}
      eyebrow='layout="arc"'
      headline={
        <>
          A shelf of ideas,
          <br />
          <span style={{ color: "var(--pc-muted)" }}>right above the fold.</span>
        </>
      }
      subheadline="The arc layout curves the cards over a headline set low: a shorter section that still feels deep."
      cta={{ label: "Explore", href: "#" }}
      layout="arc"
      accent="#0f766e"
      seed={3}
    />
  );
}
`,
};

await fs.rm(out, { recursive: true, force: true });
const files = await copyTree(component, path.join(out, "components", "perspective-cards"));
await fs.mkdir(path.join(out, "demos"), { recursive: true });
for (const [name, code] of Object.entries(DEMOS)) await fs.writeFile(path.join(out, "demos", name), code);
console.log(`  registry/: ${files} component files, ${Object.keys(DEMOS).length} demos (${Object.keys(DEMOS).join(", ")})`);
