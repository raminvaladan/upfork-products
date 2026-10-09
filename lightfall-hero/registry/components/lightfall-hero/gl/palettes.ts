/**
 * Palettes: the six built-ins and the colour maths behind them. Pure functions, no DOM, no WebGL.
 *
 * Crossfades are mixed in OKLab (perceptually even: a blue → orange fade passes through no muddy grey) on the CPU, and
 * the shader gets plain linear-RGB uniforms. The light theme draws the light as ink on paper: each stop gets an "ink"
 * (same hue, lightness turned around so a streak's head is its deepest stroke), and the shader is fed the ink's
 * absorption, -ln(ink / paper), so overlapping strokes darken the way layered ink does.
 */
import type { LightfallPalette } from "../types";

export type Vec3 = [number, number, number];

export const PALETTES: LightfallPalette[] = [
  {
    id: "tidewater",
    name: "Tidewater",
    colors: ["#06194a", "#1557ff", "#38bdf8", "#e6f6ff"],
    accent: "#ff6a1f",
    accentShare: 0.16,
  },
  {
    id: "ember",
    name: "Ember",
    colors: ["#2a0505", "#d42a1c", "#ff8a1e", "#ffe7b5"],
    accent: "#fff3d6",
    accentShare: 0.05,
  },
  {
    id: "aurora",
    name: "Aurora",
    colors: ["#032620", "#12b981", "#2ee6d0", "#c4b5fd"],
    accent: "#f0abfc",
    accentShare: 0.05,
  },
  {
    id: "orchid",
    name: "Orchid",
    colors: ["#22063a", "#c026d3", "#8b5cf6", "#9cc8ff"],
    accent: "#f472b6",
    accentShare: 0.06,
  },
  {
    id: "glacier",
    name: "Glacier",
    colors: ["#06202b", "#0ea5c6", "#a5f3fc", "#f8fafc"],
    accent: "#c7d2e0",
    accentShare: 0.05,
  },
  {
    id: "ledger",
    name: "Ledger",
    colors: ["#0a0f1a", "#1e3a8a", "#60a5fa", "#ffffff"],
    accent: "#f59e0b",
    // One amber streak in ~40 reads as "the order that filled".
    accentShare: 0.025,
  },
];

export const DEFAULT_BG = "#030406";

/* ---------------------------------------------------------------- sRGB ⇄ linear ⇄ OKLab */

export function hexToSrgb(hex: string): Vec3 {
  let h = hex.trim().replace(/^#/, "");
  if (h.length === 3 || h.length === 4) h = h.slice(0, 3).replace(/./g, (c) => c + c);
  const n = parseInt(h.slice(0, 6), 16);
  if (!Number.isFinite(n) || h.length < 6) return [0, 0, 0];
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
export const toSrgb = (c: number) => {
  const x = Math.min(1, Math.max(0, c));
  return x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055;
};

export const hexToLinear = (hex: string): Vec3 => hexToSrgb(hex).map(toLinear) as Vec3;

export function linearToHex(c: Vec3): string {
  return "#" + c.map((v) => Math.round(toSrgb(v) * 255).toString(16).padStart(2, "0")).join("");
}

export function linearToOklab([r, g, b]: Vec3): Vec3 {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

export function oklabToLinear([L, a, b]: Vec3): Vec3 {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

/** Linear RGB a → b at t, mixed in OKLab. */
export function mixOklab(a: Vec3, b: Vec3, t: number): Vec3 {
  if (t <= 0) return [...a];
  if (t >= 1) return [...b];
  const A = linearToOklab(a);
  const B = linearToOklab(b);
  return oklabToLinear([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]);
}

const inGamut = (c: Vec3) => c.every((v) => v >= -1e-4 && v <= 1 + 1e-4);
const clamp01 = (c: Vec3): Vec3 => c.map((v) => Math.min(1, Math.max(0, v))) as Vec3;

/** OKLCh → linear RGB, pulling chroma in until the colour fits sRGB. */
function fromLch(L: number, C: number, h: number): Vec3 {
  let c = C;
  for (let i = 0; i < 24; i++) {
    const rgb = oklabToLinear([L, c * Math.cos(h), c * Math.sin(h)]);
    if (inGamut(rgb)) return clamp01(rgb);
    c *= 0.9;
  }
  return clamp01(oklabToLinear([L, 0, 0]));
}

/* ---------------------------------------------------------------- resolved looks */

/** A palette as the renderer and the CSS want it: linear RGB, both themes. */
export type Look = {
  dark: { colors: [Vec3, Vec3, Vec3, Vec3]; accent: Vec3; bg: Vec3 };
  light: { colors: [Vec3, Vec3, Vec3, Vec3]; accent: Vec3; bg: Vec3 };
  accentShare: number;
};

// Ink lightness per stop: tails light, heads deepest.
const INK_L = [0.8, 0.7, 0.62, 0.55];

function lch(c: Vec3) {
  const [L, a, b] = linearToOklab(c);
  return { L, C: Math.hypot(a, b), h: Math.atan2(b, a) };
}

/**
 * The light theme's inks for a palette: its hues, lightness turned around (heads deepest), chroma kept readable on
 * paper. A pale stop (near white or near black, chroma < 0.1) has no hue worth printing: dark ink of a cream is olive,
 * of a pale cyan is grey. It borrows the palette's most saturated hue instead.
 */
export function deriveInks(colors: Vec3[]): Vec3[] {
  const tones = colors.map(lch);
  const vivid = tones.reduce((a, b) => (b.C > a.C ? b : a));
  return tones.map((t, i) => {
    const src = t.C < 0.1 ? vivid : t;
    const C = Math.min(0.22, Math.max(0.06, src.C * 1.3));
    return fromLch(INK_L[Math.min(i, INK_L.length - 1)], C, src.h);
  });
}

/** The accent's ink; a pale accent (Ember's cream, Glacier's silver) prints in the palette's most vivid hue. */
function deriveAccentInk(accent: Vec3, colors: Vec3[]): Vec3 {
  const t = lch(accent);
  const src = t.C < 0.1 ? colors.map(lch).reduce((a, b) => (b.C > a.C ? b : a)) : t;
  return fromLch(Math.min(t.L, 0.66), Math.min(0.2, Math.max(0.1, src.C)), src.h);
}

/** Paper: almost white, with a breath of the palette's main hue. */
function derivePaper(c1: Vec3): Vec3 {
  const t = lch(c1);
  return fromLch(0.975, Math.min(0.008, t.C * 0.06), t.h);
}

export function resolveLook(p: LightfallPalette): Look {
  const colors = p.colors.map(hexToLinear) as [Vec3, Vec3, Vec3, Vec3];
  const accent = p.accent ? hexToLinear(p.accent) : colors[3];
  const inks = (p.light?.colors ? p.light.colors.map(hexToLinear) : deriveInks(colors)) as [Vec3, Vec3, Vec3, Vec3];
  return {
    dark: { colors, accent, bg: hexToLinear(p.bg ?? DEFAULT_BG) },
    light: {
      colors: inks,
      accent: p.light?.accent ? hexToLinear(p.light.accent) : deriveAccentInk(accent, colors),
      bg: p.light?.bg ? hexToLinear(p.light.bg) : derivePaper(colors[1]),
    },
    accentShare: p.accent ? Math.min(1, Math.max(0, p.accentShare ?? 0.04)) : 0,
  };
}

const mix4 = (a: Vec3[], b: Vec3[], t: number) => a.map((c, i) => mixOklab(c, b[i], t)) as [Vec3, Vec3, Vec3, Vec3];

export function mixLook(a: Look, b: Look, t: number): Look {
  return {
    dark: { colors: mix4(a.dark.colors, b.dark.colors, t), accent: mixOklab(a.dark.accent, b.dark.accent, t), bg: mixOklab(a.dark.bg, b.dark.bg, t) },
    light: { colors: mix4(a.light.colors, b.light.colors, t), accent: mixOklab(a.light.accent, b.light.accent, t), bg: mixOklab(a.light.bg, b.light.bg, t) },
    accentShare: a.accentShare + (b.accentShare - a.accentShare) * t,
  };
}

/** The colours the DOM shows for a look at theme weight `w` (0 dark … 1 light), as hex: --lf-c0..3, accent, bg. */
export function lookCss(look: Look, w: number) {
  const at = (d: Vec3, l: Vec3) => linearToHex(mixOklab(d, l, w));
  return {
    c: look.dark.colors.map((d, i) => at(d, look.light.colors[i])) as [string, string, string, string],
    accent: at(look.dark.accent, look.light.accent),
    bg: at(look.dark.bg, look.light.bg),
  };
}

export function findPalette(list: LightfallPalette[], p: string | LightfallPalette | undefined): LightfallPalette {
  if (p && typeof p === "object") return p;
  return list.find((x) => x.id === p) ?? list.find((x) => x.id === "tidewater") ?? list[0] ?? PALETTES[0];
}

/** A small CSS gradient of a palette's stops (picker swatches). */
export function swatch(p: LightfallPalette, light = false): string {
  const stops = light ? lookCss(resolveLook(p), 1).c : p.colors;
  const acc = p.accent && (p.accentShare ?? 0.04) >= 0.1 ? (light ? lookCss(resolveLook(p), 1).accent : p.accent) : null;
  const list = [stops[1], stops[2], stops[3], ...(acc ? [acc] : [])];
  return `linear-gradient(90deg, ${list.map((c, i) => `${c} ${Math.round((i / (list.length - 1)) * 100)}%`).join(", ")})`;
}
