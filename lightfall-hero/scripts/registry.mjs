#!/usr/bin/env node
/**
 * Writes registry/: what UpFork lists, laid out the way its importer reads a dropped project.
 *
 *   node scripts/registry.mjs        (or: pnpm registry)
 *
 * - registry/components/lightfall-hero/…  the component as installed: no tests, no README, no .glsl sources (the
 *   installer takes code and CSS; gl/shaders.ts carries the shaders and gl/shaders.annotated.ts their comments);
 * - registry/demos/…  the live preview's demos, each a whole page.
 *
 * The no-WebGL posters stay in public/lightfall/ at the project's root. The demos name the folder ("/lightfall/"),
 * which is how UpFork finds them, hosts them and points the code at the hosted copies. Drop the whole project folder
 * (or a ZIP of it) on Admin → New product: with registry/ there, only it is listed.
 */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "registry");
const component = path.join(root, "components", "lightfall-hero");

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
    if (/\.(test|spec)\.[cm]?[jt]sx?$/.test(entry.name) || /^readme/i.test(entry.name) || entry.name.endsWith(".glsl")) continue;
    await fs.mkdir(path.dirname(dst), { recursive: true });
    await fs.copyFile(src, dst);
    count++;
  }
  return count;
}

// How UpFork lays the live preview out: a hero a window tall, from the top of the page.
const LOOK = `// @upfork layout=full-page background=plain
`;
const POSTERS = `
// No-WebGL posters, one per palette and theme ({palette} and {theme} are filled in by the component).
const posters = "/lightfall/";
const poster = posters + "poster-{palette}-{theme}.webp";
`;

const DEMOS = {
  // The exchange: Ledger, a live (mock) market whose moves pulse the light, the page's own theme.
  "default.tsx": `${LOOK}"use client";

import { useState } from "react";
import { LightfallHero, type LightfallStat } from "../components/lightfall-hero";
import { createMockTickerStream } from "../components/lightfall-hero/adapters/mockTickerStream";
${POSTERS}
const stats: LightfallStat[] = [
  { label: "24h volume", value: 4.2, prefix: "$", suffix: "B", decimals: 1 },
  { label: "Markets", value: 480, suffix: "+" },
  { label: "Settled", value: 1.1, suffix: "M tx", decimals: 1 },
  { label: "Uptime", value: 99.99, suffix: "%", decimals: 2 },
];

const icon = (d: string) => (
  <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
    <path d={d} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const trust = [
  { label: "SOC 2 Type II", logo: icon("M8 1.5l5 2v4c0 3.2-2.1 5.6-5 7-2.9-1.4-5-3.8-5-7v-4z M5.8 8l1.6 1.6L10.5 6.5") },
  { label: "Proof of reserves, every block", logo: icon("M2.5 13.5h11M4 11V7M8 11V4.5M12 11V7") },
  { label: "ISO 27001", logo: icon("M4.5 7V5a3.5 3.5 0 0 1 7 0v2M3.5 7h9v6.5h-9z") },
];

/** A made-up exchange's navigation, drawn with the hero's own colour variables. */
function Nav() {
  const link = { color: "var(--lf-fg-2)", textDecoration: "none", fontSize: 14 } as const;
  return (
    <nav aria-label="Main" style={{ display: "flex", alignItems: "center", gap: 28, maxWidth: 1600, height: 72, margin: "0 auto", padding: "0 var(--lf-gutter)" }}>
      <a href="#" style={{ display: "flex", alignItems: "center", gap: 10, color: "var(--lf-fg)", textDecoration: "none", fontWeight: 600, fontSize: 17, letterSpacing: "-0.02em" }}>
        <svg width="26" height="26" viewBox="0 0 28 28" aria-hidden="true">
          <rect x="0.75" y="0.75" width="26.5" height="26.5" rx="8" fill="none" stroke="currentColor" strokeOpacity="0.16" />
          <path d="M9 5v11.5c0 2.2-1.6 3.5-4 4.3M14 5v16.5M19 5v11.5c0 2.2 1.6 3.5 4 4.3" fill="none" stroke="var(--lf-c2)" strokeWidth="2" strokeLinecap="round" />
        </svg>
        Halden
      </a>
      <a href="#" style={link}>Markets</a>
      <a href="#" style={link}>Trade</a>
      <a href="#" style={link}>Earn</a>
      <a href="#" style={{ ...link, marginLeft: "auto", color: "var(--lf-bg)", background: "var(--lf-fg)", padding: "9px 16px", borderRadius: 999, fontWeight: 500, fontSize: 13.5 }}>
        Get started
      </a>
    </nav>
  );
}

export default function LightfallExchange() {
  const [market] = useState(() => createMockTickerStream());
  return (
    <LightfallHero
      nav={<Nav />}
      palette="ledger"
      theme="auto"
      headline={
        <>
          Trade at the speed of <span data-accent>light</span>.
        </>
      }
      subheadline="Spot, perps and on-chain swaps on one order book. Sub-millisecond matching, proof-of-reserves every block, self-custody always optional."
      primaryCta={{ label: "Start trading", href: "#" }}
      secondaryCta={{ label: "View markets", href: "#" }}
      stats={stats}
      ticker={market}
      trust={trust}
      poster={poster}
    />
  );
}
`,
  // A chain's launch: centred, Orchid, denser light, a faster heartbeat, one call to action, no ticker.
  "launch.tsx": `${LOOK}import { LightfallHero } from "../components/lightfall-hero";
${POSTERS}
export default function LightfallLaunch() {
  return (
    <LightfallHero
      align="center"
      palette="orchid"
      density={0.8}
      blockInterval={6}
      theme="dark"
      eyebrow={<span>Mainnet · finality in 2.1 s</span>}
      headline={
        <>
          The chain that <span data-accent>settles</span>.
        </>
      }
      subheadline="Finality in two seconds, fees in fractions of a cent, and a validator set anyone can audit. Built for applications that can't wait."
      primaryCta={{ label: "Read the docs", href: "#" }}
      showHash={false}
      poster={poster}
    />
  );
}
`,
  // Daylight: the same light drawn as ink on paper.
  "light.tsx": `${LOOK}import { LightfallHero } from "../components/lightfall-hero";
${POSTERS}
export default function LightfallDaylight() {
  return (
    <LightfallHero
      theme="light"
      palette="glacier"
      headline={
        <>
          Self-custody, <span data-accent>in daylight</span>.
        </>
      }
      subheadline={'theme="light" draws the same lanes as ink on paper: strokes deepen where they cross and keep their colour.'}
      primaryCta={{ label: "Create a wallet", href: "#" }}
      secondaryCta={{ label: "How it works", href: "#" }}
      stats={[
        { label: "Wallets", value: 2.4, suffix: "M", decimals: 1 },
        { label: "Chains", value: 40, suffix: "+" },
        { label: "Keys we hold", value: "0" },
      ]}
      poster={poster}
    />
  );
}
`,
  // The plain background mode: no picker, no pointer, no heartbeat, no scroll reaction.
  "minimal.tsx": `${LOOK}import { LightfallHero } from "../components/lightfall-hero";
${POSTERS}
export default function LightfallMinimal() {
  return (
    <LightfallHero
      align="center"
      palette="tidewater"
      theme="dark"
      showPalettePicker={false}
      interact={false}
      scrollReact={false}
      blockInterval={0}
      grid={false}
      showHash={false}
      eyebrow={<span>The plain background mode</span>}
      headline={
        <>
          Your market, <span data-accent>in a new light</span>.
        </>
      }
      subheadline="No picker, no pointer, no heartbeat: just the light, behind whatever you put on it."
      primaryCta={{ label: "Get started", href: "#" }}
      poster={poster}
    />
  );
}
`,
};

await fs.rm(out, { recursive: true, force: true });
const files = await copyTree(component, path.join(out, "components", "lightfall-hero"));
await fs.mkdir(path.join(out, "demos"), { recursive: true });
for (const [name, code] of Object.entries(DEMOS)) await fs.writeFile(path.join(out, "demos", name), code);
console.log(`  registry/: ${files} component files, ${Object.keys(DEMOS).length} demos (${Object.keys(DEMOS).join(", ")})`);
