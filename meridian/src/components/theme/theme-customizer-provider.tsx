"use client"

import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes"
import * as React from "react"

import {
  APPEARANCE_KEY,
  THEME_STORAGE_KEY,
  appearanceAttributes,
  defaultAppearance,
  modes,
  parseAppearance,
  serializeAppearance,
  type Appearance,
  type Mode,
} from "@/lib/appearance"
import { createPersistedStore } from "@/lib/persisted-store"

function applyToDocument(appearance: Appearance) {
  const root = document.documentElement
  for (const [name, value] of Object.entries(appearanceAttributes(appearance))) root.setAttribute(name, value)
}

const appearanceStore = createPersistedStore<Appearance>({
  key: APPEARANCE_KEY,
  parse: parseAppearance,
  serialize: serializeAppearance,
  onChange: applyToDocument,
})

const subscribeNothing = () => () => {}
const isMode = (value: string | undefined): value is Mode => modes.includes(value as Mode)

export type ThemeCustomizer = {
  /** Every customizer setting; `appearance.mode` is the chosen colour mode (light, dark or system). */
  appearance: Appearance
  /** The mode actually shown. Undefined only on the server when the mode is "system". */
  resolvedMode: "light" | "dark" | undefined
  setAppearance: <K extends keyof Appearance>(key: K, value: Appearance[K]) => void
  setMode: (mode: Mode) => void
  reset: () => void
}

const CustomizerContext = React.createContext<ThemeCustomizer | null>(null)

/**
 * Theme provider (next-themes, class strategy) plus the Theme Customizer's state (§10.5). `initial` is what the
 * root layout read from the appearance cookie, so server and first client render agree.
 */
export function ThemeCustomizerProvider({ initial, children }: { initial: Appearance; children: React.ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      storageKey={THEME_STORAGE_KEY}
      defaultTheme={initial.mode}
      enableSystem
      disableTransitionOnChange
    >
      <CustomizerState initial={initial}>{children}</CustomizerState>
    </NextThemesProvider>
  )
}

function CustomizerState({ initial, children }: { initial: Appearance; children: React.ReactNode }) {
  const stored = React.useSyncExternalStore(appearanceStore.subscribe, appearanceStore.get, () => initial)
  const { theme, setTheme, resolvedTheme } = useTheme()
  // next-themes knows the mode only after hydration; until then the cookie's value stands in.
  const hydrated = React.useSyncExternalStore(subscribeNothing, () => true, () => false)
  const mode = hydrated && isMode(theme) ? theme : stored.mode

  // A mode set outside the customizer (next-themes in another tab) reaches the cookie too.
  React.useEffect(() => {
    if (hydrated && isMode(theme) && theme !== appearanceStore.get().mode) {
      appearanceStore.set({ ...appearanceStore.get(), mode: theme })
    }
  }, [hydrated, theme])

  // The stored value can differ from the server's (cookie cleared, localStorage kept): bring <html> in line.
  React.useEffect(() => applyToDocument(stored), [stored])

  const value = React.useMemo<ThemeCustomizer>(() => {
    const resolved = hydrated ? resolvedTheme : mode
    return {
      appearance: { ...stored, mode },
      resolvedMode: resolved === "light" || resolved === "dark" ? resolved : undefined,
      setAppearance: (key, next) => appearanceStore.set({ ...appearanceStore.get(), [key]: next }),
      setMode: (next) => {
        setTheme(next)
        appearanceStore.set({ ...appearanceStore.get(), mode: next })
      },
      reset: () => {
        setTheme(defaultAppearance.mode)
        appearanceStore.set(defaultAppearance)
      },
    }
  }, [stored, mode, hydrated, resolvedTheme, setTheme])

  return <CustomizerContext value={value}>{children}</CustomizerContext>
}

export function useThemeCustomizer(): ThemeCustomizer {
  const context = React.useContext(CustomizerContext)
  if (!context) throw new Error("useThemeCustomizer must be used inside <ThemeCustomizerProvider>")
  return context
}
