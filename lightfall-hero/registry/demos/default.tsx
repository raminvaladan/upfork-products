// @upfork layout=full-page background=plain
"use client";

import { useState } from "react";
import { LightfallHero, type LightfallStat } from "../components/lightfall-hero";
import { createMockTickerStream } from "../components/lightfall-hero/adapters/mockTickerStream";

// No-WebGL posters, one per palette and theme ({palette} and {theme} are filled in by the component).
const posters = "/lightfall/";
const poster = posters + "poster-{palette}-{theme}.webp";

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
