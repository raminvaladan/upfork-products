"use client"

import * as React from "react"
import { create } from "zustand"
import { APPEARANCE_COOKIE, APPEARANCE_STORAGE, DEFAULT_APPEARANCE, htmlAttributes, parseAppearance, serializeAppearance, type Appearance } from "@/lib/appearance"

interface AppearanceStore {
  appearance: Appearance
  set: (patch: Partial<Appearance>) => void
  reset: () => void
}

/** Writes the settings to <html>, the cookie (for the server's next render) and localStorage. */
function apply(a: Appearance) {
  const html = document.documentElement
  for (const [k, v] of Object.entries(htmlAttributes(a))) html.setAttribute(k, v)
  document.cookie = `${APPEARANCE_COOKIE}=${serializeAppearance(a)}; path=/; max-age=31536000; samesite=lax`
  try {
    localStorage.setItem(APPEARANCE_STORAGE, JSON.stringify(a))
  } catch {}
}

export const useAppearanceStore = create<AppearanceStore>()((set, get) => ({
  appearance: DEFAULT_APPEARANCE,
  set: (patch) => {
    const next = { ...get().appearance, ...patch }
    set({ appearance: next })
    apply(next)
  },
  reset: () => {
    set({ appearance: DEFAULT_APPEARANCE })
    apply(DEFAULT_APPEARANCE)
  },
}))

/** Takes the server's settings on the first render; restores from localStorage when the cookie was lost. */
export function useInitAppearance(server: Appearance, hadCookie: boolean) {
  const [done] = React.useState(() => {
    useAppearanceStore.setState({ appearance: server })
    return true
  })
  React.useEffect(() => {
    if (hadCookie) return
    try {
      const saved = localStorage.getItem(APPEARANCE_STORAGE)
      if (saved) useAppearanceStore.getState().set(parseAppearance(encodeURIComponent(saved)))
    } catch {}
  }, [hadCookie])
  return done
}

export const useAppearance = () => useAppearanceStore((s) => s.appearance)

/** "light" or "dark", following the system when the mode is "system". */
export function useResolvedMode(): "light" | "dark" {
  const mode = useAppearanceStore((s) => s.appearance.mode)
  const system = React.useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia("(prefers-color-scheme: dark)")
      mq.addEventListener("change", cb)
      return () => mq.removeEventListener("change", cb)
    },
    () => window.matchMedia("(prefers-color-scheme: dark)").matches,
    () => false
  )
  return mode === "system" ? (system ? "dark" : "light") : mode
}
