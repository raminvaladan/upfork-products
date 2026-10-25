"use client"

import { useSyncExternalStore } from "react"
import { create } from "zustand"
import { DEFAULT_UI, FONT_PAIRINGS, THEME_COOKIE, htmlAttrs, parseUi, serializeUi, type UiPrefs } from "./theme"

/** Reads the prefs the server rendered with (from <html> attributes / cookie). */
function initial(): UiPrefs {
  if (typeof document === "undefined") return DEFAULT_UI
  const m = document.cookie.match(new RegExp(`(?:^|; )${THEME_COOKIE}=([^;]*)`))
  return parseUi(m?.[1])
}

export function isDark(mode: UiPrefs["mode"]) {
  if (mode === "dark") return true
  if (mode === "light") return false
  return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches
}

function applyToDocument(p: UiPrefs) {
  const el = document.documentElement
  for (const [k, v] of Object.entries(htmlAttrs(p))) el.setAttribute(k, v)
  el.classList.toggle("dark", isDark(p.mode))
  const pair = FONT_PAIRINGS[p.fonts]
  if (pair.href && !document.querySelector(`link[data-fonts="${p.fonts}"]`)) {
    const link = document.createElement("link")
    link.rel = "stylesheet"
    link.href = pair.href
    link.dataset.fonts = p.fonts
    document.head.appendChild(link)
  }
}

interface UiState extends UiPrefs {
  setUi: (patch: Partial<UiPrefs>) => void
  resetUi: () => void
  /** Sidebar collapsed to the icon rail (desktop). */
  rail: boolean
  setRail: (v: boolean) => void
}

export const useUi = create<UiState>((set, get) => ({
  ...initial(),
  rail: typeof localStorage !== "undefined" && (() => {
    try {
      return localStorage.getItem("wayline:rail") === "1"
    } catch {
      return false
    }
  })(),
  setUi: (patch) => {
    const prev = get()
    const next: UiPrefs = { ...pick(prev), ...patch }
    const write = () => {
      document.cookie = `${THEME_COOKIE}=${serializeUi(next)}; path=/; max-age=31536000; samesite=lax`
      applyToDocument(next)
      set(patch)
    }
    // Cross-fade the whole app on a theme change where View Transitions exist.
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown }
    if (("mode" in patch || "preset" in patch) && doc.startViewTransition && !next.reduceMotion) doc.startViewTransition(write)
    else write()
  },
  resetUi: () => get().setUi(DEFAULT_UI),
  setRail: (rail) => {
    try {
      localStorage.setItem("wayline:rail", rail ? "1" : "0")
    } catch {}
    set({ rail })
  },
}))

function pick(s: UiState): UiPrefs {
  return { mode: s.mode, preset: s.preset, fonts: s.fonts, radius: s.radius, density: s.density, layout: s.layout, scale: s.scale, map: s.map, reduceMotion: s.reduceMotion, dir: s.dir }
}

const DARK_QUERY = "(prefers-color-scheme: dark)"
function subscribeOs(cb: () => void) {
  const mq = window.matchMedia(DARK_QUERY)
  mq.addEventListener("change", cb)
  return () => mq.removeEventListener("change", cb)
}

/**
 * Effective dark mode, following the OS when the mode is "system". Hydrates with the server's answer (the OS is
 * unknown there) and switches right after, so "system" never causes a hydration mismatch.
 */
export function useIsDark(): boolean {
  const mode = useUi((s) => s.mode)
  const osDark = useSyncExternalStore(subscribeOs, () => window.matchMedia(DARK_QUERY).matches, () => false)
  return mode === "dark" || (mode === "system" && osDark)
}
