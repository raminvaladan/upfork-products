"use client"

import { create } from "zustand"

export interface Crumb {
  label: string
  href?: string
  /** Shown in mono with a copy button (record IDs). */
  copy?: string
}

interface ShellState {
  palette: boolean
  paletteQuery: string
  shortcuts: boolean
  customizer: boolean
  mobileNav: boolean
  crumbs: Crumb[]
  setPalette: (open: boolean, query?: string) => void
  setShortcuts: (open: boolean) => void
  setCustomizer: (open: boolean) => void
  setMobileNav: (open: boolean) => void
  setCrumbs: (c: Crumb[]) => void
}

export const useShell = create<ShellState>((set) => ({
  palette: false,
  paletteQuery: "",
  shortcuts: false,
  customizer: false,
  mobileNav: false,
  crumbs: [],
  setPalette: (palette, paletteQuery = "") => set({ palette, paletteQuery }),
  setShortcuts: (shortcuts) => set({ shortcuts }),
  setCustomizer: (customizer) => set({ customizer }),
  setMobileNav: (mobileNav) => set({ mobileNav }),
  setCrumbs: (crumbs) => set({ crumbs }),
}))
