/**
 * The Theme Customizer's settings. They live in a cookie (so the server renders the right theme, font and sizes on
 * the first byte: no flash) and in localStorage (so they survive a cleared cookie), and land on <html> as data-*
 * attributes that app/globals.css and the preset files read.
 */
import { FONTS, type FontId } from "@/config/fonts"
import { PRESETS, type PresetId } from "@/config/presets"

export type ColorMode = "light" | "dark" | "system"
export type Radius = "none" | "sm" | "md" | "lg"
export type ContentLayout = "compact" | "full"
export type Scale = "sm" | "md" | "lg"
export type SidebarVariant = "floating" | "inset"
/** Default: expanded, collapses to icons. Icon: the icon rail. Full: hidden, the content takes the whole width. */
export type SidebarMode = "default" | "icon" | "full"

export interface Appearance {
  preset: PresetId
  font: FontId
  mode: ColorMode
  radius: Radius
  layout: ContentLayout
  scale: Scale
  sidebarVariant: SidebarVariant
  sidebarMode: SidebarMode
}

export const DEFAULT_APPEARANCE: Appearance = {
  preset: "aurora",
  font: "geist",
  mode: "system",
  radius: "md",
  layout: "full",
  scale: "md",
  sidebarVariant: "floating",
  sidebarMode: "default",
}

export const APPEARANCE_COOKIE = "wisp-appearance"
export const APPEARANCE_STORAGE = "wisp:appearance"

const OPTIONS: { [K in keyof Appearance]: readonly string[] } = {
  preset: PRESETS.map((p) => p.id),
  font: FONTS.map((f) => f.id),
  mode: ["light", "dark", "system"],
  radius: ["none", "sm", "md", "lg"],
  layout: ["compact", "full"],
  scale: ["sm", "md", "lg"],
  sidebarVariant: ["floating", "inset"],
  sidebarMode: ["default", "icon", "full"],
}

/** Whatever the cookie or storage holds, as a valid Appearance (unknown values fall back to the defaults). */
export function parseAppearance(raw: string | undefined | null): Appearance {
  let value: Record<string, unknown> = {}
  try {
    value = raw ? (JSON.parse(decodeURIComponent(raw)) as Record<string, unknown>) : {}
  } catch {}
  const out = { ...DEFAULT_APPEARANCE } as Record<keyof Appearance, string>
  for (const key of Object.keys(OPTIONS) as (keyof Appearance)[]) {
    const v = value[key]
    if (typeof v === "string" && OPTIONS[key].includes(v)) out[key] = v
  }
  return out as unknown as Appearance
}

export const serializeAppearance = (a: Appearance) => encodeURIComponent(JSON.stringify(a))

/** The <html> attributes for these settings. */
export function htmlAttributes(a: Appearance) {
  return {
    "data-theme": a.preset,
    "data-mode": a.mode,
    "data-font": a.font,
    "data-radius": a.radius,
    "data-layout": a.layout,
    "data-scale": a.scale,
  }
}
