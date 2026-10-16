/** The Theme Customizer's fonts. `variable` matches the next/font CSS variable set in app/fonts.ts. */
export const FONTS = [
  { id: "geist", name: "Geist", variable: "--font-geist-sans", group: "sans" },
  { id: "dm-sans", name: "DM Sans", variable: "--font-dm-sans", group: "sans" },
  { id: "figtree", name: "Figtree", variable: "--font-figtree", group: "sans" },
  { id: "inter", name: "Inter", variable: "--font-inter", group: "sans" },
  { id: "noto-sans", name: "Noto Sans", variable: "--font-noto-sans", group: "sans" },
  { id: "nunito-sans", name: "Nunito Sans", variable: "--font-nunito-sans", group: "sans" },
  { id: "outfit", name: "Outfit", variable: "--font-outfit", group: "sans" },
  { id: "public-sans", name: "Public Sans", variable: "--font-public-sans", group: "sans" },
  { id: "raleway", name: "Raleway", variable: "--font-raleway", group: "sans" },
  { id: "roboto", name: "Roboto", variable: "--font-roboto", group: "sans" },
  { id: "vazirmatn", name: "Vazirmatn", variable: "--font-vazirmatn", group: "sans" },
  { id: "geist-mono", name: "Geist Mono", variable: "--font-geist-mono", group: "mono" },
  { id: "jetbrains-mono", name: "JetBrains Mono", variable: "--font-jetbrains-mono", group: "mono" },
  { id: "geist-pixel", name: "Geist Pixel", variable: "--font-geist-pixel-square", group: "mono" },
  { id: "lora", name: "Lora", variable: "--font-lora", group: "serif" },
  { id: "merriweather", name: "Merriweather", variable: "--font-merriweather", group: "serif" },
  { id: "noto-serif", name: "Noto Serif", variable: "--font-noto-serif", group: "serif" },
  { id: "playfair-display", name: "Playfair Display", variable: "--font-playfair-display", group: "serif" },
  { id: "roboto-slab", name: "Roboto Slab", variable: "--font-roboto-slab", group: "serif" },
  { id: "instrument-serif", name: "Instrument Serif", variable: "--font-instrument-serif", group: "serif" },
] as const

export type FontId = (typeof FONTS)[number]["id"]
