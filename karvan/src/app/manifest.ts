import type { MetadataRoute } from "next"

import { siteConfig } from "@/config/site"
import { THEME_COLOR } from "@/config/theme"

/**
 * `/manifest.webmanifest` (§14, PLAN P5b), from `siteConfig`, with P1's icons, the maskable ones included. One file serves both languages
 * (DECISIONS P5b.12): the name a home screen shows is the brand's Latin name, which a Persian visitor's phone shows as well, and `translations`
 * gives the Persian name, short name and description to a browser that reads it (Chrome's manifest translations); others ignore it.
 */
export default function manifest(): MetadataRoute.Manifest {
  const manifest: MetadataRoute.Manifest & { translations?: Record<string, { name: string; short_name: string; description: string }> } = {
    id: "/",
    name: `${siteConfig.name.en}: ${siteConfig.tagline.en}`,
    short_name: siteConfig.name.en,
    description: siteConfig.tagline.en,
    lang: "en",
    dir: "auto",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: THEME_COLOR.light,
    theme_color: THEME_COLOR.light,
    categories: ["travel"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
    translations: {
      fa: { name: `${siteConfig.name.fa}: ${siteConfig.tagline.fa}`, short_name: siteConfig.name.fa, description: siteConfig.tagline.fa },
    },
  }
  return manifest
}
