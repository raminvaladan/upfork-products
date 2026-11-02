#!/usr/bin/env node
/**
 * Writes src/styles/themes/<preset>.css from the anchors in presets.mjs (pnpm themes:build).
 * Each token is written in OKLCH with its hex in a comment (brief §5.1). The default preset becomes the page's base:
 * `:root, .light` and `.dark`; the others override it under `[data-preset="…"]`.
 */
import { mkdirSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

import { PRESETS, STATUS } from "./presets.mjs"
import { hexToOklch, oklchToHex } from "./color.mjs"

const outDir = fileURLToPath(new URL("../../src/styles/themes/", import.meta.url))
mkdirSync(outDir, { recursive: true })

const fmt = ({ l, c, h }) => `oklch(${l.toFixed(3)} ${c.toFixed(3)} ${h.toFixed(1)})`
const tone = (hex, l, c) => {
  const base = hexToOklch(hex)
  return { l, c: c === undefined ? base.c : Math.min(c, base.c), h: base.h }
}

/** Token name -> OKLCH (or a hex anchor, converted on write). */
function tokensFor(anchors, mode) {
  const light = mode === "light"
  const s = STATUS[mode]
  const soft = (hex) => (light ? tone(hex, 0.955, 0.035) : tone(hex, 0.27, 0.055))
  const text = (hex) => (light ? tone(hex, 0.44, 0.14) : tone(hex, 0.84, 0.11))
  const onFill = (hex) =>
    light ? { l: 0.17, c: 0.03, h: hexToOklch(hex).h } : { l: 0.17, c: 0.03, h: hexToOklch(hex).h }

  const t = {
    background: anchors.background,
    foreground: anchors.foreground,
    card: anchors.card,
    "card-foreground": anchors.foreground,
    popover: anchors.card,
    "popover-foreground": anchors.foreground,
    muted: anchors.muted,
    "muted-foreground": anchors.mutedForeground,
    secondary: anchors.muted,
    "secondary-foreground": anchors.foreground,
    border: anchors.border,
    input: anchors.border,
    // A control's outline has to be seen against the page: 3:1 (brief §14), which a hairline can't reach.
    "input-strong": light ? tone(anchors.mutedForeground, 0.58, 0.03) : tone(anchors.mutedForeground, 0.6, 0.03),
    primary: anchors.primary,
    "primary-foreground": anchors.primaryForeground,
    "primary-soft": anchors.primarySoft ?? soft(anchors.primary),
    "primary-soft-foreground": light ? tone(anchors.primary, 0.38, 0.12) : tone(anchors.primary, 0.87, 0.11),
    // Links and icons drawn in the brand colour on a page or a card.
    "primary-text": light
      ? { ...hexToOklch(anchors.primary), l: hexToOklch(anchors.primary).l - 0.04 }
      : tone(anchors.primary, 0.82, 0.13),
    ring: anchors.primary,
    accent: anchors.accent,
    "accent-foreground": anchors.accentForeground,
    "accent-soft": soft(anchors.accent),
    "accent-text": text(anchors.accent),
    highlight: anchors.highlight,
    "highlight-foreground": anchors.highlightForeground,
    "highlight-soft": soft(anchors.highlight),
    "highlight-text": text(anchors.highlight),
    lapis: anchors.lapis,
    "lapis-foreground": light ? "#FFFFFF" : onFill(anchors.lapis),
    "lapis-soft": soft(anchors.lapis),
    "lapis-text": text(anchors.lapis),
    success: s.success,
    "success-foreground": onFill(s.success),
    "success-soft": soft(s.success),
    "success-text": text(s.success),
    warning: s.warning,
    "warning-foreground": onFill(s.warning),
    "warning-soft": soft(s.warning),
    "warning-text": text(s.warning),
    destructive: s.destructive,
    "destructive-foreground": light ? "#FFFFFF" : onFill(s.destructive),
    "destructive-soft": soft(s.destructive),
    "destructive-text": text(s.destructive),
    info: s.info,
    "info-foreground": light ? "#FFFFFF" : onFill(s.info),
    "info-soft": soft(s.info),
    "info-text": text(s.info),
    night: anchors.night,
    "night-foreground": tone(anchors.primary, 0.965, 0.008),
    "night-muted": tone(anchors.primary, 0.78, 0.018),
    "night-card": { ...hexToOklch(anchors.night), l: hexToOklch(anchors.night).l + 0.06 },
    "night-border": { ...hexToOklch(anchors.night), l: hexToOklch(anchors.night).l + 0.13 },
    // The brand colour as it must read on the night band, which stays dark in both modes.
    "night-primary": light ? tone(anchors.primary, 0.8, 0.13) : anchors.primary,
    sidebar: light ? anchors.card : anchors.card,
    "sidebar-foreground": anchors.foreground,
    "sidebar-primary": anchors.primary,
    "sidebar-primary-foreground": anchors.primaryForeground,
    "sidebar-accent": anchors.muted,
    "sidebar-accent-foreground": anchors.foreground,
    "sidebar-border": anchors.border,
    "sidebar-ring": anchors.primary,
    "map-marker": anchors.primary,
    "map-marker-foreground": anchors.primaryForeground,
    "map-route": anchors.accent,
    // Illustrations (brief §5.1: presets restyle them too): sky, sun and three dune planes, tinted from the preset.
    "illus-sky": light ? tone(anchors.primary, 0.93, 0.04) : tone(anchors.primary, 0.24, 0.05),
    "illus-sun": anchors.accent,
    "illus-far": light ? tone(anchors.accent, 0.86, 0.06) : tone(anchors.primary, 0.32, 0.05),
    "illus-mid": light ? tone(anchors.accent, 0.76, 0.1) : tone(anchors.primary, 0.26, 0.05),
    "illus-near": light ? tone(anchors.primary, 0.42, 0.09) : tone(anchors.primary, 0.17, 0.04),
    // Elevation: layered shadows tinted with the ink at low alpha. Dark surfaces need more of it to read at all.
    "shadow-ink": light
      ? { ...hexToOklch(anchors.foreground) }
      : { l: 0.06, c: 0.01, h: hexToOklch(anchors.background).h },
    "shadow-soft": light ? "6%" : "24%",
    "shadow-strong": light ? "11%" : "42%",
    // Liquid glass (brief §5.3): translucent fill, hairline and inner highlight; the solid fallback has to pass alone.
    "glass-fill": { ...hexToOklch(anchors.card), a: light ? 0.72 : 0.68 },
    "glass-solid": anchors.card,
    "glass-border": light ? { ...hexToOklch(anchors.foreground), a: 0.1 } : { l: 1, c: 0, h: 0, a: 0.12 },
    "glass-highlight": { l: 1, c: 0, h: 0, a: light ? 0.6 : 0.1 },
    // Photos sit 6% darker in dark mode (brief §5.1); never pure black.
    "photo-dim": light ? "0" : "0.06",
    "grain-opacity": light ? "0.035" : "0.04",
    "topo-opacity": light ? "0.07" : "0.09",
  }
  anchors.charts.forEach((hex, i) => {
    t[`chart-${i + 1}`] = hex
  })
  return { ...t, ...anchors.tokens }
}

function serialize(name, value) {
  if (typeof value === "string" && !value.startsWith("#")) return `  --${name}: ${value};`
  if (typeof value === "string") return `  --${name}: ${fmt(hexToOklch(value))}; /* ${value.toUpperCase()} */`
  const body = fmt(value)
  const hex = oklchToHex(value)
  if (value.a === undefined) return `  --${name}: ${body}; /* ${hex} */`
  return `  --${name}: ${body.slice(0, -1)} / ${value.a}); /* ${hex} */`
}

const block = (selector, tokens) =>
  `${selector} {\n${Object.entries(tokens)
    .map(([k, v]) => serialize(k, v))
    .join("\n")}\n}\n`

for (const preset of PRESETS) {
  const light = tokensFor(preset.light, "light")
  const dark = tokensFor(preset.dark, "dark")
  const selectors = preset.default
    ? [':root,\n.light,\n[data-preset="firouzeh"]', '.dark,\n.dark[data-preset="firouzeh"]']
    : [`[data-preset="${preset.id}"]`, `.dark[data-preset="${preset.id}"]`]
  const css =
    `/* Generated by scripts/themes/build.mjs from scripts/themes/presets.mjs (pnpm themes:build). Edit the anchors there. */\n\n` +
    block(selectors[0], light) +
    "\n" +
    block(selectors[1], dark)
  writeFileSync(`${outDir}${preset.id}.css`, css)
  console.log(`${preset.id}.css: ${Object.keys(light).length} tokens × 2 modes`)
}
