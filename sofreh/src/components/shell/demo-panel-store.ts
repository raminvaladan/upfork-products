"use client";

import { create } from "zustand";

/** Open state for the floating demo panel (Shift + D) and the other shell overlays. */
export const useDemoPanel = create<{ open: boolean; setOpen: (open: boolean) => void }>((set) => ({
  open: false,
  setOpen: (open) => set({ open }),
}));

export const useOverlays = create<{
  palette: boolean;
  shortcuts: boolean;
  customizer: boolean;
  activity: boolean;
  mobileNav: boolean;
  set: (patch: Partial<{ palette: boolean; shortcuts: boolean; customizer: boolean; activity: boolean; mobileNav: boolean }>) => void;
}>((set) => ({
  palette: false,
  shortcuts: false,
  customizer: false,
  activity: false,
  mobileNav: false,
  set: (patch) => set(patch),
}));
