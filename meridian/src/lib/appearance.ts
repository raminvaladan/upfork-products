import { z } from "zod"

/**
 * The Theme Customizer's state (§10.5): what it can be, its defaults, and how it travels.
 *
 * It is saved twice: in localStorage (the client's copy, synced across tabs) and in a cookie, which the root layout
 * reads so the server renders <html> with the right class and data attributes and nothing flashes on load. Colour
 * mode is also kept by next-themes (localStorage `meridian-theme`); the cookie's `mode` mirrors it for the server.
 * Shared by server and client code: no browser APIs here.
 */

export const APPEARANCE_KEY = "meridian-appearance"
export const PRIVACY_KEY = "meridian-privacy"
export const THEME_STORAGE_KEY = "meridian-theme"
export const COOKIE_MAX_AGE = 60 * 60 * 24 * 365

export const presets = ["meridian", "midnight", "graphite", "aurum"] as const
export const fonts = ["geist", "inter", "plex"] as const
export const modes = ["light", "dark", "system"] as const
export const layouts = ["compact", "full"] as const
export const scales = ["sm", "md", "lg"] as const
export const densities = ["comfortable", "compact"] as const
export const sidebarModes = ["expanded", "rail"] as const

export type Preset = (typeof presets)[number]
export type Font = (typeof fonts)[number]
export type Mode = (typeof modes)[number]
export type ContentLayout = (typeof layouts)[number]
export type Scale = (typeof scales)[number]
export type Density = (typeof densities)[number]
export type SidebarMode = (typeof sidebarModes)[number]

export type Appearance = {
  preset: Preset
  font: Font
  mode: Mode
  layout: ContentLayout
  scale: Scale
  density: Density
  sidebar: SidebarMode
}

export const defaultAppearance: Appearance = {
  preset: "meridian",
  font: "geist",
  mode: "system",
  layout: "compact",
  scale: "lg",
  density: "comfortable",
  sidebar: "expanded",
}

/** Labels and one-line descriptions for the customizer and the /dev/tokens page. */
export const presetInfo: Record<Preset, { label: string; mood: string }> = {
  meridian: { label: "Meridian", mood: "Sapphire — institutional, modern" },
  midnight: { label: "Midnight", mood: "Deep navy — conservative banking" },
  graphite: { label: "Graphite", mood: "Monochrome — ultra minimal" },
  aurum: { label: "Aurum", mood: "Gold — private wealth" },
}
export const fontInfo: Record<Font, { label: string }> = {
  geist: { label: "Geist" },
  inter: { label: "Inter" },
  plex: { label: "IBM Plex Sans" },
}
export const scaleInfo: Record<Scale, { label: string; rootPx: number }> = {
  sm: { label: "SM", rootPx: 14 },
  md: { label: "MD", rootPx: 15 },
  lg: { label: "LG", rootPx: 16 },
}

// Every field falls back to its default on its own, so one bad or outdated value never resets the rest.
const appearanceSchema = z
  .object({
    preset: z.enum(presets).catch(defaultAppearance.preset),
    font: z.enum(fonts).catch(defaultAppearance.font),
    mode: z.enum(modes).catch(defaultAppearance.mode),
    layout: z.enum(layouts).catch(defaultAppearance.layout),
    scale: z.enum(scales).catch(defaultAppearance.scale),
    density: z.enum(densities).catch(defaultAppearance.density),
    sidebar: z.enum(sidebarModes).catch(defaultAppearance.sidebar),
  })
  .catch(defaultAppearance)

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw)
  } catch {
    try {
      return JSON.parse(decodeURIComponent(raw))
    } catch {
      return undefined
    }
  }
}

/** Reads a stored appearance (cookie or localStorage value, URI-encoded or not). Anything invalid becomes default. */
export function parseAppearance(raw: string | null | undefined): Appearance {
  if (!raw) return defaultAppearance
  return appearanceSchema.parse(parseJson(raw) ?? {})
}

export function serializeAppearance(appearance: Appearance) {
  return JSON.stringify(appearance)
}

export function parsePrivacy(raw: string | null | undefined) {
  return raw === "1"
}

/** The data attributes <html> carries for an appearance; globals.css keys the presets, fonts and sizes off them. */
export function appearanceAttributes(appearance: Appearance) {
  return {
    "data-preset": appearance.preset,
    "data-font": appearance.font,
    "data-layout": appearance.layout,
    "data-scale": appearance.scale,
    "data-density": appearance.density,
    "data-sidebar": appearance.sidebar,
  } as const
}
