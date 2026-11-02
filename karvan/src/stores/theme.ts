"use client"

import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

import { DEFAULT_PRESET, THEME_STORAGE_KEY, type PresetId, type ResolvedMode, type ThemeMode } from "@/config/theme"
import { safeStorage } from "@/lib/safe-storage"

type ThemeState = {
  mode: ThemeMode
  preset: PresetId
  /** What "system" currently means. The server and the first client render say light; ThemeSync corrects it. */
  resolved: ResolvedMode
  setMode: (mode: ThemeMode) => void
  setPreset: (preset: PresetId) => void
  setResolved: (resolved: ResolvedMode) => void
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      mode: "system",
      preset: DEFAULT_PRESET,
      resolved: "light",
      setMode: (mode) => set({ mode }),
      setPreset: (preset) => set({ preset }),
      setResolved: (resolved) => set({ resolved }),
    }),
    {
      name: THEME_STORAGE_KEY,
      storage: createJSONStorage(() => safeStorage),
      // ThemeSync rehydrates after mount: the server has no localStorage, and the first client render must match it.
      skipHydration: true,
      partialize: ({ mode, preset }) => ({ mode, preset }),
    },
  ),
)
