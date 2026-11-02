"use client"

import { useEffect } from "react"

import { DEFAULT_CUSTOMIZATION, useThemeStore } from "@/stores/theme"

const setOrClear = (root: HTMLElement, name: string, value: string, standard: string) => {
  if (value === standard) root.removeAttribute(name)
  else root.setAttribute(name, value)
}

/**
 * Keeps <html> in step with the theme store and the operating system. The boot script in <head> has already applied
 * the saved theme before the first paint (src/config/theme.ts); this takes over once React is running.
 */
export function ThemeSync() {
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)")
    const apply = () => {
      const { mode, preset, resolved, setResolved, radius, density, fontLatin, fontPersian } = useThemeStore.getState()
      const next = mode === "system" ? (media.matches ? "dark" : "light") : mode
      const root = document.documentElement
      root.classList.toggle("dark", next === "dark")
      root.setAttribute("data-preset", preset)
      setOrClear(root, "data-radius", radius, DEFAULT_CUSTOMIZATION.radius)
      setOrClear(root, "data-density", density, DEFAULT_CUSTOMIZATION.density)
      setOrClear(root, "data-font-latin", fontLatin, DEFAULT_CUSTOMIZATION.fontLatin)
      setOrClear(root, "data-font-persian", fontPersian, DEFAULT_CUSTOMIZATION.fontPersian)
      if (next !== resolved) setResolved(next)
    }
    const unsubscribe = useThemeStore.subscribe(apply)
    media.addEventListener("change", apply)
    void useThemeStore.persist.rehydrate()
    apply()
    return () => {
      unsubscribe()
      media.removeEventListener("change", apply)
    }
  }, [])
  return null
}
