"use client"

import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

import {
  DEFAULT_PRESET,
  THEME_STORAGE_KEY,
  type DensityChoice,
  type LatinFont,
  type PersianFont,
  type PresetId,
  type RadiusChoice,
  type ResolvedMode,
  type ThemeMode,
} from "@/config/theme"
import { safeStorage } from "@/lib/safe-storage"

type Customization = { radius: RadiusChoice; density: DensityChoice; fontLatin: LatinFont; fontPersian: PersianFont }

export const DEFAULT_CUSTOMIZATION: Customization = { radius: "default", density: "comfortable", fontLatin: "serif", fontPersian: "vazirmatn" }

type ThemeState = Customization & {
  mode: ThemeMode
  preset: PresetId
  /** What "system" currently means. The server and the first client render say light; ThemeSync corrects it. */
  resolved: ResolvedMode
  setMode: (mode: ThemeMode) => void
  setPreset: (preset: PresetId) => void
  setResolved: (resolved: ResolvedMode) => void
  customize: (choice: Partial<Customization>) => void
  /** The customizer's Reset: everything back to the template's own look. */
  reset: () => void
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      mode: "system",
      preset: DEFAULT_PRESET,
      resolved: "light",
      ...DEFAULT_CUSTOMIZATION,
      setMode: (mode) => set({ mode }),
      setPreset: (preset) => set({ preset }),
      setResolved: (resolved) => set({ resolved }),
      customize: (choice) => set(choice),
      reset: () => set({ mode: "system", preset: DEFAULT_PRESET, ...DEFAULT_CUSTOMIZATION }),
    }),
    {
      name: THEME_STORAGE_KEY,
      storage: createJSONStorage(() => safeStorage),
      // ThemeSync rehydrates after mount: the server has no localStorage, and the first client render must match it.
      skipHydration: true,
      partialize: ({ mode, preset, radius, density, fontLatin, fontPersian }) => ({ mode, preset, radius, density, fontLatin, fontPersian }),
    },
  ),
)
