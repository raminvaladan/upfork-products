"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { safeStorage } from "@/features/kds/use-kds-prefs";

/** The board's own settings, kept on the screen that shows it. */
export type BoardPrefs = { names: boolean; privacy: boolean; sound: boolean };

export const useBoardPrefs = create<BoardPrefs & { set: (p: Partial<BoardPrefs>) => void }>()(
  persist((set) => ({ names: true, privacy: true, sound: true, set: (p) => set(p) }), {
    name: "sofreh:board",
    version: 1,
    storage: createJSONStorage(safeStorage),
    partialize: ({ names, privacy, sound }) => ({ names, privacy, sound }),
  }),
);
