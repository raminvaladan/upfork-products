import type { CSSProperties } from "react";
import type { ThemeName, ThemeTokens } from "./types";

const SANS = 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", "Helvetica Neue", Arial, sans-serif';
const MONO = 'ui-monospace, "SF Mono", "Cascadia Mono", "Segoe UI Mono", Menlo, Consolas, monospace';

/** Black stage, warm white type. Muted text is 7.4:1 on the background. */
export const darkTheme: ThemeTokens = {
  background: "#000000",
  foreground: "#f4f1ec",
  muted: "#9e9a93",
  accent: "#b8c6ff",
  gridLine: "rgba(255, 255, 255, 0.08)",
  cardBorder: "rgba(255, 255, 255, 0.12)",
  fontDisplay: SANS,
  fontMono: MONO,
};

/** Warm paper stage, ink type. Muted text is 5.6:1 on the background. */
export const lightTheme: ThemeTokens = {
  background: "#efede8",
  foreground: "#111111",
  muted: "#5e5c57",
  accent: "#3046c8",
  gridLine: "rgba(17, 17, 17, 0.09)",
  cardBorder: "rgba(17, 17, 17, 0.12)",
  fontDisplay: SANS,
  fontMono: MONO,
};

export type ThemeMode = "dark" | "light";

/** Tokens for a theme prop. A partial set of tokens is laid over the dark theme (or the light one when its
 * background is light). */
export function themeTokens(theme: ThemeName | Partial<ThemeTokens> | undefined, mode: ThemeMode): ThemeTokens {
  if (theme === undefined || theme === "auto") return mode === "light" ? lightTheme : darkTheme;
  if (theme === "dark") return darkTheme;
  if (theme === "light") return lightTheme;
  const base = theme.background && luminance(parseColor(theme.background)) > 0.5 ? lightTheme : darkTheme;
  return { ...base, ...theme };
}

/** The mode a theme prop asks for; "auto" is decided by the page (see useThemeMode). */
export function fixedMode(theme: ThemeName | Partial<ThemeTokens> | undefined): ThemeMode | null {
  if (theme === "dark") return "dark";
  if (theme === "light") return "light";
  if (theme && typeof theme === "object") {
    return theme.background && luminance(parseColor(theme.background)) > 0.5 ? "light" : "dark";
  }
  return null;
}

/** The tokens as the CSS custom properties the overlay is styled with. */
export function themeVars(tokens: ThemeTokens): CSSProperties {
  return {
    "--og-bg": tokens.background,
    "--og-fg": tokens.foreground,
    "--og-muted": tokens.muted,
    "--og-accent": tokens.accent,
    "--og-grid": tokens.gridLine,
    "--og-card-border": tokens.cardBorder,
    "--og-font-display": tokens.fontDisplay,
    "--og-font-mono": tokens.fontMono,
  } as CSSProperties;
}

/** The custom properties as CSS text, for the "auto" theme's stylesheet rules (no JavaScript, so no flash). */
export function themeCss(tokens: ThemeTokens) {
  return Object.entries(themeVars(tokens))
    .map(([key, value]) => `${key}:${String(value)};`)
    .join("");
}

export type Rgba = { r: number; g: number; b: number; a: number };

/** Parses #rgb, #rgba, #rrggbb, #rrggbbaa, rgb() and rgba() into 0..1 channels (sRGB). Unknown input is grey. */
export function parseColor(css: string): Rgba {
  const value = css.trim().toLowerCase();
  if (value.startsWith("#")) {
    let hex = value.slice(1);
    if (hex.length === 3 || hex.length === 4) hex = [...hex].map((c) => c + c).join("");
    const n = (i: number) => parseInt(hex.slice(i, i + 2), 16) / 255;
    if (hex.length === 6 || hex.length === 8) return { r: n(0), g: n(2), b: n(4), a: hex.length === 8 ? n(6) : 1 };
  }
  const match = /^rgba?\(([^)]+)\)$/.exec(value);
  if (match) {
    const parts = match[1]!.split(/[\s,/]+/).filter(Boolean);
    const channel = (part: string | undefined) => {
      if (!part) return 0;
      return part.endsWith("%") ? parseFloat(part) / 100 : parseFloat(part) / 255;
    };
    const alpha = parts[3] === undefined ? 1 : parts[3].endsWith("%") ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]);
    return { r: channel(parts[0]), g: channel(parts[1]), b: channel(parts[2]), a: Number.isFinite(alpha) ? alpha : 1 };
  }
  return { r: 0.5, g: 0.5, b: 0.5, a: 1 };
}

/** Relative luminance (WCAG) of an sRGB colour. */
export function luminance({ r, g, b }: Rgba) {
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

export function toHex({ r, g, b }: Rgba) {
  const h = (c: number) =>
    Math.round(Math.min(1, Math.max(0, c)) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${h(r)}${h(g)}${h(b)}`;
}
