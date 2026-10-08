#!/usr/bin/env node
/**
 * Writes registry/: what UpFork lists, laid out the way its importer reads a dropped project.
 *
 *   node scripts/registry.mjs        (or: npm run registry)
 *
 * - registry/components/…  the hero, the cart, the nav and the page sections, as they are (tests left out);
 * - registry/app/globals.css  the Styles: tokens, Tailwind theme and helpers, without the demo app's page base
 *   (html, body, focus ring), which stays the buyer's;
 * - registry/demos/…  the demos the live preview shows, each loading the fonts itself.
 *
 * The pictures stay in public/hero/ at the project's root: the code names their paths (components/hero/hero-manifest.ts),
 * which is how UpFork finds them, hosts them and points the code at the hosted copies. Drop the whole project folder
 * (or a ZIP of it) on Admin → New product: with registry/ there, only it is listed.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "registry");
const FOLDERS = ["components/hero", "components/cart", "components/nav", "components/site"];
const MARKER = "/* ==== Demo page only";

async function copyTree(from, to) {
  let count = 0;
  for (const entry of await fs.readdir(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) {
      count += await copyTree(src, dst);
      continue;
    }
    if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(entry.name)) continue;
    await fs.mkdir(path.dirname(dst), { recursive: true });
    await fs.copyFile(src, dst);
    count++;
  }
  return count;
}

// How UpFork lays the live preview out: each demo is a whole page (a desktop's width, a window tall, from the top).
const LOOK = `// @upfork layout=full-page background=plain
`;

const FONTS = `import { Fraunces, Manrope } from "next/font/google";

// The fonts the hero is drawn in. In your own app, load them once in app/layout.tsx with the same variables.
const fraunces = Fraunces({ subsets: ["latin"], display: "swap", axes: ["SOFT", "WONK", "opsz"], variable: "--font-fraunces" });
const manrope = Manrope({ subsets: ["latin"], display: "swap", variable: "--font-manrope" });
const fonts = \`\${fraunces.variable} \${manrope.variable}\`;
`;

const DEMOS = {
  // The whole page: nav, hero, trust rail, the inspection, the numbers, shop by need, the report and the footer.
  "default.tsx": `${LOOK}${FONTS}
import { CommanderHero } from "../components/hero/CommanderHero";
import { heroConfig } from "../components/hero/hero-config";
import { TrustTicker } from "../components/hero/TrustTicker";
import { InspectionSection } from "../components/site/InspectionSection";
import { NeedsBento } from "../components/site/NeedsBento";
import { ReportSignup } from "../components/site/ReportSignup";
import { siteConfig } from "../components/site/site-content";
import { SiteShell } from "../components/site/SiteShell";
import { StatsBand } from "../components/site/StatsBand";

export default function CommanderPageDemo() {
  const fresh = heroConfig.products.filter((p) => ["night-harness", "perch-set", "plant-trio"].includes(p.id));
  return (
    <div className={\`\${fonts} min-h-svh bg-page font-body text-ink antialiased\`}>
      <SiteShell>
        <main>
          {/* "auto" follows the page's light or dark theme. */}
          <CommanderHero theme="auto" />
          <div className="relative z-0 pt-12 lg:pt-[68px]">
            <TrustTicker items={heroConfig.trust} />
          </div>
          <InspectionSection copy={siteConfig.inspection} />
          <StatsBand stats={siteConfig.stats} />
          <NeedsBento copy={siteConfig.needs} fresh={fresh} />
          <ReportSignup copy={siteConfig.report} seal={siteConfig.inspection.seal} />
        </main>
      </SiteShell>
    </div>
  );
}
`,
  // The hero on its own, as most sites would use it: the nav above, the trust rail below.
  "hero.tsx": `${LOOK}${FONTS}
import { CartProvider } from "../components/cart/CartProvider";
import { CommanderHero } from "../components/hero/CommanderHero";
import { heroConfig } from "../components/hero/hero-config";
import { TrustTicker } from "../components/hero/TrustTicker";
import { SiteNav } from "../components/nav/SiteNav";

export default function CommanderHeroDemo() {
  const { brand, nav, copy } = heroConfig;
  return (
    <div className={\`\${fonts} min-h-svh bg-page font-body text-ink antialiased\`}>
      <CartProvider toastMessage={copy.toastAdded}>
        <SiteNav
          brand={brand}
          links={nav.links}
          accountHref={nav.accountHref}
          labels={{ search: nav.searchLabel, account: nav.accountLabel, menu: nav.menuLabel, cart: copy.cartLabel }}
        />
        <CommanderHero theme="auto" />
        <div className="relative z-0 pb-10 pt-12 lg:pt-[68px]">
          <TrustTicker items={heroConfig.trust} />
        </div>
      </CartProvider>
    </div>
  );
}
`,
};

await fs.rm(out, { recursive: true, force: true });
let files = 0;
for (const folder of FOLDERS) files += await copyTree(path.join(root, folder), path.join(out, folder));

const globals = await fs.readFile(path.join(root, "app", "globals.css"), "utf8");
const cut = globals.indexOf(MARKER);
if (cut < 0) throw new Error(`app/globals.css has no "${MARKER}" section`);
await fs.mkdir(path.join(out, "app"), { recursive: true });
await fs.writeFile(path.join(out, "app", "globals.css"), globals.slice(0, cut).trimEnd() + "\n");

await fs.mkdir(path.join(out, "demos"), { recursive: true });
for (const [name, code] of Object.entries(DEMOS)) await fs.writeFile(path.join(out, "demos", name), code);

console.log(`  registry/: ${files} component files, app/globals.css (Styles), ${Object.keys(DEMOS).length} demos`);
