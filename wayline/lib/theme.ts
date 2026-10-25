/**
 * Appearance preferences (the theme customizer). Stored in a cookie so the server renders the right theme on
 * the first byte — no flash — and mirrored into <html> data attributes the CSS keys off.
 */
export const THEME_COOKIE = "wl-ui"

export type Mode = "light" | "dark" | "system"
export type Preset = "signal" | "harbor" | "ember" | "glacier" | "graphite" | "canopy" | "dune" | "orchid"
export type FontPairing = "technical" | "industrial" | "humanist" | "editorial"
export type Radius = "none" | "sm" | "md" | "lg"
export type Density = "comfortable" | "compact"
export type Layout = "full" | "centered"
export type Scale = "90" | "100" | "110"
export type MapStyle = "auto" | "light" | "dark" | "muted"
export type Dir = "ltr" | "rtl"

export interface UiPrefs {
  mode: Mode
  preset: Preset
  fonts: FontPairing
  radius: Radius
  density: Density
  layout: Layout
  scale: Scale
  map: MapStyle
  reduceMotion: boolean
  dir: Dir
}

export const DEFAULT_UI: UiPrefs = {
  mode: "system",
  preset: "harbor",
  fonts: "technical",
  radius: "md",
  density: "comfortable",
  layout: "full",
  scale: "100",
  map: "auto",
  reduceMotion: false,
  dir: "ltr",
}

const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(v as T) ? (v as T) : fallback)

export function parseUi(raw: string | undefined | null): UiPrefs {
  if (!raw) return DEFAULT_UI
  try {
    const o = JSON.parse(decodeURIComponent(raw)) as Partial<Record<keyof UiPrefs, unknown>>
    return {
      mode: pick(o.mode, ["light", "dark", "system"], DEFAULT_UI.mode),
      preset: pick(o.preset, PRESETS.map((p) => p.id), DEFAULT_UI.preset),
      fonts: pick(o.fonts, ["technical", "industrial", "humanist", "editorial"], DEFAULT_UI.fonts),
      radius: pick(o.radius, ["none", "sm", "md", "lg"], DEFAULT_UI.radius),
      density: pick(o.density, ["comfortable", "compact"], DEFAULT_UI.density),
      layout: pick(o.layout, ["full", "centered"], DEFAULT_UI.layout),
      scale: pick(o.scale, ["90", "100", "110"], DEFAULT_UI.scale),
      map: pick(o.map, ["auto", "light", "dark", "muted"], DEFAULT_UI.map),
      reduceMotion: o.reduceMotion === true,
      dir: pick(o.dir, ["ltr", "rtl"], DEFAULT_UI.dir),
    }
  } catch {
    return DEFAULT_UI
  }
}

export const serializeUi = (p: UiPrefs) => encodeURIComponent(JSON.stringify(p))

/** <html> attributes for a set of preferences (server and client agree). */
export function htmlAttrs(p: UiPrefs) {
  return {
    "data-preset": p.preset,
    "data-fonts": p.fonts,
    "data-radius": p.radius,
    "data-density": p.density,
    "data-layout": p.layout,
    "data-scale": p.scale,
    "data-motion": p.reduceMotion ? "reduce" : "full",
    "data-mode": p.mode,
    dir: p.dir,
  } as const
}

export interface PresetDef {
  id: Preset
  label: string
  description: string
  /** Swatch for the customizer (light fill). */
  swatch: string
  light: { signal: string; onSignal: string; ink: string }
  dark: { signal: string; onSignal: string; ink: string }
}

/** Original preset names only. Each pair is contrast-checked in tests/domain.test.ts. */
export const PRESETS: PresetDef[] = [
  {
    id: "harbor",
    label: "Harbor",
    description: "Deep sea blue",
    swatch: "oklch(0.58 0.19 256)",
    light: { signal: "oklch(0.55 0.2 258)", onSignal: "oklch(0.99 0 0)", ink: "oklch(0.5 0.19 258)" },
    dark: { signal: "oklch(0.68 0.16 252)", onSignal: "oklch(0.18 0.04 255)", ink: "oklch(0.78 0.12 250)" },
  },
  {
    id: "signal",
    label: "Signal",
    description: "High-voltage lime",
    swatch: "oklch(0.885 0.215 128)",
    light: { signal: "oklch(0.885 0.215 128)", onSignal: "oklch(0.24 0.05 130)", ink: "oklch(0.5 0.135 135)" },
    dark: { signal: "oklch(0.885 0.215 128)", onSignal: "oklch(0.24 0.05 130)", ink: "oklch(0.86 0.2 128)" },
  },
  {
    id: "ember",
    label: "Ember",
    description: "Warm amber",
    swatch: "oklch(0.8 0.16 65)",
    light: { signal: "oklch(0.8 0.16 65)", onSignal: "oklch(0.25 0.06 50)", ink: "oklch(0.52 0.14 50)" },
    dark: { signal: "oklch(0.8 0.16 65)", onSignal: "oklch(0.25 0.06 50)", ink: "oklch(0.83 0.14 70)" },
  },
  {
    id: "glacier",
    label: "Glacier",
    description: "Cold cyan",
    swatch: "oklch(0.86 0.12 205)",
    light: { signal: "oklch(0.86 0.12 205)", onSignal: "oklch(0.25 0.05 225)", ink: "oklch(0.5 0.1 220)" },
    dark: { signal: "oklch(0.86 0.12 205)", onSignal: "oklch(0.25 0.05 225)", ink: "oklch(0.85 0.1 205)" },
  },
  {
    id: "graphite",
    label: "Graphite",
    description: "Monochrome",
    swatch: "oklch(0.3 0.01 250)",
    light: { signal: "oklch(0.28 0.01 250)", onSignal: "oklch(0.98 0 0)", ink: "oklch(0.32 0.01 250)" },
    dark: { signal: "oklch(0.93 0.005 250)", onSignal: "oklch(0.2 0.01 250)", ink: "oklch(0.9 0.005 250)" },
  },
  {
    id: "canopy",
    label: "Canopy",
    description: "Forest green",
    swatch: "oklch(0.56 0.13 155)",
    light: { signal: "oklch(0.52 0.12 155)", onSignal: "oklch(0.99 0 0)", ink: "oklch(0.46 0.11 155)" },
    dark: { signal: "oklch(0.72 0.14 155)", onSignal: "oklch(0.18 0.03 155)", ink: "oklch(0.8 0.13 155)" },
  },
  {
    id: "dune",
    label: "Dune",
    description: "Desert sand",
    swatch: "oklch(0.83 0.09 80)",
    light: { signal: "oklch(0.83 0.09 80)", onSignal: "oklch(0.27 0.04 70)", ink: "oklch(0.5 0.09 65)" },
    dark: { signal: "oklch(0.83 0.09 80)", onSignal: "oklch(0.27 0.04 70)", ink: "oklch(0.85 0.08 80)" },
  },
  {
    id: "orchid",
    label: "Orchid",
    description: "Electric violet",
    swatch: "oklch(0.62 0.2 305)",
    light: { signal: "oklch(0.56 0.21 305)", onSignal: "oklch(0.99 0 0)", ink: "oklch(0.5 0.2 305)" },
    dark: { signal: "oklch(0.72 0.17 305)", onSignal: "oklch(0.18 0.04 305)", ink: "oklch(0.8 0.13 305)" },
  },
]

export const FONT_PAIRINGS: Record<FontPairing, { label: string; sans: string; mono: string; display?: string; href?: string }> = {
  technical: { label: "Technical", sans: "Geist", mono: "Geist Mono" },
  industrial: {
    label: "Industrial",
    sans: "IBM Plex Sans",
    mono: "IBM Plex Mono",
    href: "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap",
  },
  humanist: {
    label: "Humanist",
    sans: "Inter",
    mono: "JetBrains Mono",
    href: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap",
  },
  editorial: {
    label: "Editorial",
    sans: "Geist",
    mono: "Geist Mono",
    display: "Source Serif 4",
    href: "https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,500;8..60,600;8..60,700&display=swap",
  },
}

/** The CSS a template buyer can paste to keep their tweaked theme ("Copy theme CSS"). */
export function themeCss(p: UiPrefs): string {
  const preset = PRESETS.find((x) => x.id === p.preset) ?? PRESETS[0]
  const radius = { none: "0px", sm: "8px", md: "14px", lg: "20px" }[p.radius]
  return `:root {
  --signal: ${preset.light.signal};
  --on-signal: ${preset.light.onSignal};
  --signal-ink: ${preset.light.ink};
  --radius: ${radius};
}
.dark {
  --signal: ${preset.dark.signal};
  --on-signal: ${preset.dark.onSignal};
  --signal-ink: ${preset.dark.ink};
}
`
}
