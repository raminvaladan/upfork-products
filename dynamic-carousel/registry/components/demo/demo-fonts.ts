import { Caveat, Geist_Mono, Instrument_Serif, Inter_Tight } from "next/font/google";
import type { CSSProperties } from "react";

const sans = Inter_Tight({ subsets: ["latin"], display: "swap" });
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], display: "swap" });
const script = Caveat({ subsets: ["latin"], display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], display: "swap" });

/**
 * The demo's fonts, as the carousel's CSS variables plus the text's own family: put it on a wrapper's style. The
 * carousel reads --dc-font-* from any ancestor and falls back to system fonts without them.
 */
export const demoFonts = {
  "--dc-font-sans": sans.style.fontFamily,
  "--dc-font-display": sans.style.fontFamily,
  "--dc-font-serif": serif.style.fontFamily,
  "--dc-font-script": script.style.fontFamily,
  "--dc-font-mono": mono.style.fontFamily,
  fontFamily: sans.style.fontFamily,
} as CSSProperties;
