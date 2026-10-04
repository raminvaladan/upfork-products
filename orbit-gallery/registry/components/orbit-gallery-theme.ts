
// OrbitGallery for UpFork (made by scripts/registry.mjs from package/src; edit the source, not this file).

import type { CSSProperties } from "react";
import type { ThemeName, ThemeOverrides, ThemeTokens } from "@/components/orbit-gallery-types";

// ── from package/src/theme.ts ────────────────────────────────────────────────────────────────────────────────────────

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

/** Tokens for a theme prop, in the given mode: the mode's preset with the prop's own tokens laid over it. */
export function themeTokens(theme: ThemeName | ThemeOverrides | undefined, mode: ThemeMode): ThemeTokens {
  const base = mode === "light" ? lightTheme : darkTheme;
  if (theme === undefined || typeof theme === "string") return base;
  return { ...base, ...overrides(theme) };
}

/** The mode a theme prop asks for, or null for "auto" (decided by the page, see useThemeMode). */
export function fixedMode(theme: ThemeName | ThemeOverrides | undefined): ThemeMode | null {
  if (theme === "dark" || theme === "light") return theme;
  if (theme === undefined) return "dark";
  if (theme === "auto") return null;
  if (theme.mode === "auto") return null;
  if (theme.mode === "dark" || theme.mode === "light") return theme.mode;
  return theme.background && luminance(parseColor(theme.background)) > 0.5 ? "light" : "dark";
}

/** Just the tokens of a theme object (without its `mode`). */
export function overrides(theme: ThemeName | ThemeOverrides | undefined): Partial<ThemeTokens> {
  if (theme === undefined || typeof theme === "string") return {};
  const { mode: _mode, ...tokens } = theme;
  return tokens;
}

const VARS: Record<keyof ThemeTokens, string> = {
  background: "--og-bg",
  foreground: "--og-fg",
  muted: "--og-muted",
  accent: "--og-accent",
  gridLine: "--og-grid",
  cardBorder: "--og-card-border",
  fontDisplay: "--og-font-display",
  fontMono: "--og-font-mono",
};

/** Tokens as the CSS custom properties the overlay is styled with (only the ones given). */
export function themeVars(tokens: Partial<ThemeTokens>): CSSProperties {
  const vars: Record<string, string> = {};
  for (const [key, value] of Object.entries(tokens)) {
    const name = VARS[key as keyof ThemeTokens];
    if (name && typeof value === "string") vars[name] = value;
  }
  return vars as CSSProperties;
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

// ── from package/src/styles.ts ───────────────────────────────────────────────────────────────────────────────────────
// The component's stylesheet, rendered by OrbitGallery itself in a <style> (React 19 hoists and dedupes it), so
// there is no CSS file to import. Every class starts with og- and every custom property with --og-.
const EASE_OUT_EXPO = "cubic-bezier(0.16, 1, 0.3, 1)";
const EASE_IN_OUT = "cubic-bezier(0.76, 0, 0.24, 1)";

export const ORBIT_GALLERY_CSS = `
.og-root[data-og-theme="auto"]{${themeCss(lightTheme)}}
@media (prefers-color-scheme: dark){.og-root[data-og-theme="auto"]{${themeCss(darkTheme)}}}
.light .og-root[data-og-theme="auto"]{${themeCss(lightTheme)}}
.dark .og-root[data-og-theme="auto"]{${themeCss(darkTheme)}}

.og-root{--og-pad:clamp(16px,2.6vw,40px);position:relative;width:100%;height:100%;min-height:420px;overflow:hidden;
  isolation:isolate;background:var(--og-bg);color:var(--og-fg);font-family:var(--og-font-mono);
  touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;
  outline:none;cursor:grab;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}
.og-root[data-og-dragging]{cursor:grabbing}
.og-root[data-og-cursor],.og-root[data-og-cursor] *{cursor:none}
.og-root *,.og-root *::before,.og-root *::after{box-sizing:border-box}
.og-root:focus-visible:not([data-og-webgl]){outline:2px solid var(--og-fg);outline-offset:-6px}
.og-root :focus-visible{outline:2px solid var(--og-fg);outline-offset:4px;border-radius:3px}
.og-canvas{position:absolute!important;inset:0;z-index:0;animation:og-fade 1s ease both}
.og-canvas canvas{display:block}
.og-sr{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);
  clip-path:inset(50%);white-space:nowrap;border:0}

.og-overlay{position:absolute;inset:0;z-index:2;pointer-events:none}
.og-scrim{position:absolute;left:0;right:0;bottom:0;height:48%;pointer-events:none;
  background:linear-gradient(to top,
    color-mix(in srgb,var(--og-bg) 72%,transparent) 0%,
    color-mix(in srgb,var(--og-bg) 52%,transparent) 22%,
    color-mix(in srgb,var(--og-bg) 26%,transparent) 48%,
    color-mix(in srgb,var(--og-bg) 8%,transparent) 74%,
    transparent 100%)}
.og-corner{position:absolute;display:flex;align-items:center;gap:20px;pointer-events:auto;
  font:500 11px/1.2 var(--og-font-mono);letter-spacing:.08em;text-transform:uppercase;color:var(--og-muted);
  transition:opacity .45s ease}
.og-corner a,.og-corner button{all:unset;color:inherit;padding:8px 0;cursor:pointer;transition:color .25s ease}
.og-corner a:hover,.og-corner button:hover,.og-corner [aria-pressed="true"],.og-corner [aria-expanded="true"],
.og-corner [aria-current]{color:var(--og-fg)}
.og-corner a:focus-visible,.og-corner button:focus-visible{outline:2px solid var(--og-fg);outline-offset:4px;border-radius:2px}
.og-tl{top:calc(var(--og-pad) - 8px);left:var(--og-pad)}
.og-tr{top:calc(var(--og-pad) - 8px);right:var(--og-pad)}
.og-bl{bottom:calc(var(--og-pad) - 8px);left:var(--og-pad);gap:8px}
.og-br{bottom:calc(var(--og-pad) - 8px);right:var(--og-pad)}
.og-slash{opacity:.6}
.og-hint{position:absolute;left:50%;bottom:var(--og-pad);transform:translateX(-50%);display:flex;align-items:center;gap:12px;
  font:500 10.5px/1 var(--og-font-mono);letter-spacing:.16em;text-transform:uppercase;color:var(--og-muted);
  animation:og-fade 1s ease 1.8s both;transition:opacity .6s ease}
.og-hint[data-og-hidden]{opacity:0}
.og-hint-line{width:26px;height:1px;background:currentColor;opacity:.55}

.og-meta{position:absolute;left:var(--og-pad);right:var(--og-pad);bottom:calc(var(--og-pad) + 44px);display:flex;
  flex-direction:column;gap:16px;pointer-events:none;transition:opacity .4s ease,transform .6s ${EASE_OUT_EXPO}}
.og-index{display:flex;align-items:center;gap:12px;min-height:20px;font:500 12px/1 var(--og-font-mono);letter-spacing:.08em;
  text-transform:uppercase;color:var(--og-muted);animation:og-lift .9s ${EASE_OUT_EXPO} both;animation-delay:calc(var(--og-delay,0ms) + 120ms)}
.og-progress{flex:none;transform:rotate(-90deg)}
.og-progress-track{fill:none;stroke:color-mix(in srgb,var(--og-fg) 16%,transparent);stroke-width:1.5}
.og-progress-value{fill:none;stroke:var(--og-arc);stroke-width:1.5;stroke-linecap:round;
  transition:stroke-dashoffset .8s ${EASE_OUT_EXPO},stroke .8s ease}
.og-count{color:var(--og-fg);font-variant-numeric:tabular-nums}
.og-count-sep{color:var(--og-muted)}
.og-subtitle{position:relative;padding-left:14px;animation:og-fade .6s ease both}
.og-subtitle::before{content:"";position:absolute;left:0;top:50%;width:6px;height:1px;background:currentColor;opacity:.7}
.og-titles{display:grid;font-size:clamp(32px,6vw,72px)}
.og-title{grid-area:1/1;margin:0;font-family:var(--og-font-display);font-weight:400;font-size:inherit;line-height:1.02;
  letter-spacing:-.02em;color:var(--og-fg);text-wrap:balance;max-width:16ch}
.og-word{display:inline-block;overflow:hidden;vertical-align:top;padding:.08em .02em .14em;margin:-.08em -.02em -.14em}
.og-char{display:inline-block;will-change:transform}
.og-title[data-og-animate] .og-char{transform:translateY(112%);
  animation:og-rise .8s ${EASE_OUT_EXPO} forwards;animation-delay:calc(var(--og-delay,0ms) + var(--og-i) * 12ms)}
.og-title[data-og-leaving]{animation:og-leave .42s ease forwards}
.og-title[data-og-leaving] .og-char{animation:og-exit .45s ${EASE_IN_OUT} forwards;animation-delay:calc(var(--og-i) * 8ms)}
.og-overlay[data-og-opening] .og-meta,.og-overlay[data-og-opening] .og-scrim,.og-overlay[data-og-opening] .og-hint,
.og-overlay[data-og-opening] .og-corner{opacity:0;pointer-events:none}
.og-overlay[data-og-opening] .og-meta{transform:translateY(-12px)}

.og-cursor{position:absolute;inset:0;z-index:6;pointer-events:none;overflow:hidden}
.og-cursor-dot,.og-cursor-ring{position:absolute;left:0;top:0;transition:opacity .3s ease;will-change:transform}
.og-cursor-dot{width:6px;height:6px;margin:-3px 0 0 -3px;border-radius:50%;background:var(--og-fg)}
.og-cursor-ring{width:48px;height:48px;margin:-24px 0 0 -24px;display:grid;place-items:center}
.og-cursor-ring::before{content:"";position:absolute;left:50%;top:50%;width:48px;height:48px;border-radius:999px;
  transform:translate(-50%,-50%);border:1px solid color-mix(in srgb,var(--og-fg) 50%,transparent);
  transition:width .5s ${EASE_OUT_EXPO},height .5s ${EASE_OUT_EXPO},background .3s ease,border-color .3s ease}
.og-cursor-ring[data-og-big]::before{width:78px;height:78px;background:color-mix(in srgb,var(--og-bg) 30%,transparent);
  border-color:color-mix(in srgb,var(--og-fg) 70%,transparent);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
.og-cursor-ring[data-og-magnet]::before{width:var(--og-magnet-w);height:var(--og-magnet-h);background:transparent}
.og-cursor-label{position:absolute;left:calc(100% + 10px);top:50%;transform:translateY(-50%);white-space:nowrap;
  font:500 9.5px/1 var(--og-font-mono);letter-spacing:.16em;text-transform:uppercase;color:var(--og-fg);
  animation:og-fade .35s ease both;transition:opacity .2s ease,left .5s ${EASE_OUT_EXPO}}
.og-cursor-ring[data-og-big] .og-cursor-label{left:50%;transform:translate(-50%,-50%)}
.og-root:has(.og-cursor-ring[data-og-big]) .og-cursor-dot{opacity:0}
.og-cursor-ring[data-og-magnet] .og-cursor-label{opacity:0}
.og-root[data-og-cursor-ui] .og-cursor-dot{opacity:0}
.og-root[data-og-detail] .og-cursor{display:none}

.og-detail{position:absolute;inset:0;z-index:4;display:flex;flex-direction:column;justify-content:space-between;
  padding:var(--og-pad);opacity:var(--og-detail);pointer-events:none;outline:none;cursor:auto;
  user-select:text;-webkit-user-select:text;touch-action:auto}
.og-detail[data-og-open]{pointer-events:auto}
.og-detail,.og-detail *{cursor:auto}
.og-detail a,.og-detail button{cursor:pointer}
.og-detail-shade{position:absolute;inset:0;z-index:-1;pointer-events:none;background:
  linear-gradient(to top,
    color-mix(in srgb,var(--og-bg) 90%,transparent) 0%,
    color-mix(in srgb,var(--og-bg) 74%,transparent) 20%,
    color-mix(in srgb,var(--og-bg) 44%,transparent) 42%,
    color-mix(in srgb,var(--og-bg) 16%,transparent) 62%,
    color-mix(in srgb,var(--og-bg) 4%,transparent) 76%,
    transparent 86%),
  linear-gradient(to bottom,color-mix(in srgb,var(--og-bg) 50%,transparent) 0%,color-mix(in srgb,var(--og-bg) 18%,transparent) 12%,transparent 24%)}
.og-detail-top{display:flex;justify-content:space-between;align-items:center;margin-top:-8px;
  font:500 11px/1 var(--og-font-mono);letter-spacing:.08em;text-transform:uppercase;color:var(--og-fg)}
.og-detail-count{font-variant-numeric:tabular-nums}
.og-detail-close{all:unset;display:inline-flex;align-items:center;gap:12px;padding:10px 0;color:var(--og-fg)}
.og-detail-close:focus-visible,.og-detail-visit:focus-visible{outline:2px solid var(--og-fg);outline-offset:4px;border-radius:2px}
.og-detail-body{max-width:min(940px,100%);transform:translateY(calc((1 - var(--og-detail)) * 28px))}
.og-detail-subtitle{margin:0 0 16px;font:500 12px/1 var(--og-font-mono);letter-spacing:.08em;text-transform:uppercase;color:var(--og-muted)}
.og-detail-title{margin:0;font-family:var(--og-font-display);font-weight:400;font-size:clamp(48px,9vw,136px);line-height:.94;
  letter-spacing:-.025em;color:var(--og-fg);text-wrap:balance}
.og-detail-description{margin:24px 0 0;max-width:44ch;font-family:var(--og-font-display);font-size:clamp(18px,1.55vw,22px);
  line-height:1.4;color:color-mix(in srgb,var(--og-fg) 86%,transparent);text-wrap:pretty}
.og-detail-foot{display:flex;flex-wrap:wrap;align-items:center;gap:14px 28px;margin-top:28px}
.og-detail-tags{display:flex;flex-wrap:wrap;gap:8px;margin:0;padding:0;list-style:none}
.og-detail-tags li{padding:7px 12px 6px;border:1px solid color-mix(in srgb,var(--og-fg) 26%,transparent);border-radius:999px;
  font:500 10.5px/1 var(--og-font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--og-fg)}
.og-detail-visit{display:inline-flex;align-items:center;gap:6px;padding:6px 0;border-bottom:1px solid currentColor;
  font:500 11px/1 var(--og-font-mono);letter-spacing:.1em;text-transform:uppercase;color:var(--og-fg);text-decoration:none}
.og-detail-custom{position:relative;flex:1;display:flex;flex-direction:column}
.og-root[data-og-detail],.og-root[data-og-detail] .og-detail *{cursor:auto}

.og-fallback{--og-card-w:min(66vw,760px);position:absolute;inset:0;z-index:1;display:flex;align-items:center;
  gap:clamp(14px,2vw,28px);padding:0 calc(50% - var(--og-card-w) / 2) 14vh;overflow-x:auto;overflow-y:hidden;
  scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain;cursor:auto}
.og-fallback::-webkit-scrollbar{display:none}
.og-fallback-card{flex:none;width:var(--og-card-w);aspect-ratio:16/10;margin:0;overflow:hidden;border-radius:14px;
  border:1px solid var(--og-card-border);background:var(--og-muted) center/cover no-repeat;scroll-snap-align:center;cursor:pointer;
  opacity:.55;transform:scale(.92);transition:opacity .5s ease,transform .7s ${EASE_OUT_EXPO}}
.og-fallback-card[data-og-active]{opacity:1;transform:none}
.og-fallback-card img{display:block;width:100%;height:100%;object-fit:cover;pointer-events:none}
.og-fallback-open{position:absolute;inset:0;z-index:3;opacity:var(--og-open,0);pointer-events:none}
.og-fallback-open img{width:100%;height:100%;object-fit:cover;display:block}
@media (max-width:640px){.og-fallback{--og-card-w:82vw}}

@keyframes og-rise{to{transform:translateY(0)}}
@keyframes og-leave{60%{opacity:1}to{opacity:0}}
@keyframes og-exit{from{transform:translateY(0)}to{transform:translateY(-112%)}}
@keyframes og-fade{from{opacity:0}}
@keyframes og-lift{from{opacity:0;transform:translateY(8px)}}

@media (max-width:640px){
  .og-root{--og-pad:18px}
  .og-meta{bottom:calc(var(--og-pad) + 38px);gap:12px}
  .og-titles{font-size:clamp(30px,10vw,44px)}
  .og-hint{display:none}
  .og-corner{gap:14px}
}
@media (hover:none),(pointer:coarse){
  .og-cursor{display:none}
  .og-root[data-og-cursor],.og-root[data-og-cursor] *{cursor:auto}
}
@media (prefers-reduced-motion:reduce){
  .og-root *,.og-root *::before,.og-root *::after{animation-duration:.001ms!important;animation-delay:0ms!important;
    transition-duration:.001ms!important}
}
`;
