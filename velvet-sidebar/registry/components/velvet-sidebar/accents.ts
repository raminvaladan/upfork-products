import type { VelvetAccent } from "./types";

/** hi → base → lo: the bar's gradient runs top to bottom through these. */
export const ACCENT_PRESETS = {
  crimson: ["#F2202B", "#E00616", "#C8040F"],
  ember: ["#EE6A22", "#CC4708", "#AE3A04"],
  violet: ["#9B6BFF", "#7C4DFF", "#6236E0"],
  emerald: ["#22C58B", "#0FA972", "#0B8E60"],
  ice: ["#5CCBFF", "#2FB2F2", "#1795D6"],
} as const satisfies Record<string, readonly [string, string, string]>;

export type ResolvedAccent = {
  hi: string;
  base: string;
  lo: string;
  /** Text and glyphs on the bar: white when it reads at 4.5:1 or better, near-black otherwise. */
  ink: string;
  /** "r g b" of the base, for the bloom and the tinted capsules. */
  rgb: string;
};

const INK_DARK = "#0b0b0d";

type Rgb = [number, number, number];

export function parseHex(hex: string): Rgb | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = h.replace(/./g, (c) => c + c);
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function toHex([r, g, b]: Rgb): string {
  return `#${[r, g, b].map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`.toUpperCase();
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}

/** WCAG relative luminance. */
export function luminance([r, g, b]: Rgb): number {
  const ch = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}

export function contrast(a: Rgb, b: Rgb): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export function resolveAccent(accent: VelvetAccent = "crimson"): ResolvedAccent {
  const preset = (ACCENT_PRESETS as Record<string, readonly [string, string, string]>)[accent];
  let hi: Rgb, base: Rgb, lo: Rgb;
  if (preset) {
    [hi, base, lo] = preset.map((c) => parseHex(c)!) as [Rgb, Rgb, Rgb];
  } else {
    const parsed = parseHex(accent) ?? parseHex(ACCENT_PRESETS.crimson[1])!;
    base = parsed;
    hi = mix(parsed, [255, 255, 255], 0.12);
    lo = mix(parsed, [0, 0, 0], 0.1);
  }
  const ink = contrast(base, [255, 255, 255]) >= 4.5 ? "#FFFFFF" : INK_DARK;
  return {
    hi: toHex(hi),
    base: toHex(base),
    lo: toHex(lo),
    ink,
    rgb: base.map((v) => Math.round(v)).join(" "),
  };
}

/** The CSS variables the stylesheet reads. */
export function accentVars(accent: VelvetAccent = "crimson"): Record<string, string> {
  const a = resolveAccent(accent);
  return {
    "--vs-accent-hi": a.hi,
    "--vs-accent": a.base,
    "--vs-accent-lo": a.lo,
    "--vs-accent-ink": a.ink,
    "--vs-accent-rgb": a.rgb,
  };
}
