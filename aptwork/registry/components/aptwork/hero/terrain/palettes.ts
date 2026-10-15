/**
 * Colour presets for the hero's data terrain. `ember` matches the rest of the page; `ocean` is a cool
 * blue-teal alternative. Pick one in `data/site.ts` → `hero.scene`, or add your own here.
 */
export type TerrainPalette = {
  /** Valley dots, right side of the field. */
  low: string;
  /** Valley dots, left side of the field (gives the field a second hue). */
  lowAlt: string;
  /** Slopes. */
  mid: string;
  /** Upper slopes. */
  high: string;
  /** The ridge. */
  peak: string;
  /** The very top of the peak. */
  hot: string;
  /** Data pins (most runs). */
  pin: string;
  /** Data pins (the "succeeded" ones). */
  pinAlt: string;
  /** Sparks rising off the peak. */
  spray: string;
  /** The soft light behind the peak, inner and outer stop (CSS colours). */
  glow: [string, string];
};

export const PALETTES = {
  ember: {
    low: "#5c1022",
    lowAlt: "#47105a",
    mid: "#b8261b",
    high: "#ff6420",
    peak: "#ffbd72",
    hot: "#fff1dd",
    pin: "#ffe3c6",
    pinAlt: "#3ddc97",
    spray: "#ffb070",
    glow: ["rgba(255, 102, 36, 0.30)", "rgba(206, 34, 22, 0.10)"],
  },
  ocean: {
    low: "#07304d",
    lowAlt: "#06403b",
    mid: "#0d7fb2",
    high: "#2cc1f2",
    peak: "#8fe7ff",
    hot: "#ecfcff",
    pin: "#cde8ff",
    pinAlt: "#36f0b0",
    spray: "#7fe1ff",
    glow: ["rgba(48, 166, 255, 0.30)", "rgba(20, 84, 196, 0.10)"],
  },
} satisfies Record<string, TerrainPalette>;

export type PaletteName = keyof typeof PALETTES;
