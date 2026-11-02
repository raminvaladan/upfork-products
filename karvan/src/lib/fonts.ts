import { GeistMono } from "geist/font/mono"
import { GeistSans } from "geist/font/sans"
import localFont from "next/font/local"

/**
 * Self-hosted from npm through next/font, so a build never calls Google (DECISIONS C4). next/font adds a size-adjusted
 * fallback for the Latin faces, so the swap doesn't move the layout.
 */
const instrumentSerif = localFont({
  src: [
    {
      path: "../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../node_modules/@fontsource/instrument-serif/files/instrument-serif-latin-400-italic.woff2",
      weight: "400",
      style: "italic",
    },
  ],
  variable: "--font-instrument-serif",
  display: "swap",
  adjustFontFallback: "Times New Roman",
})

/**
 * Persian. Only the Arabic-script file, so Latin letters inside Persian text fall through to Geist; not preloaded,
 * because next/font preloads per layout and English pages would pay for it. Its measured fallback is in globals.css
 * ("Vazirmatn Fallback"), which next/font can't compute for a file with no Latin metrics.
 */
const vazirmatn = localFont({
  src: "../../node_modules/@fontsource-variable/vazirmatn/files/vazirmatn-arabic-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-vazirmatn",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
})

export const fontVariables = [
  GeistSans.variable,
  GeistMono.variable,
  instrumentSerif.variable,
  vazirmatn.variable,
].join(" ")
