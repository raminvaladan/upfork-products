"use client";

/**
 * This screen's own preferences (kept per device, like a real kitchen screen): theme, sound, type size,
 * columns, the all-day panel, and which ready tickets it has bumped off (with how, so Recall can undo it).
 */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type BumpedEntry = {
  key: string;
  orderId: string;
  station: string;
  /** Restaurant time (ms) it left the screen. */
  at: number;
  /** "cleared" = only hidden here (the order is still waiting for pickup); "served" = the order was handed on. */
  via: "cleared" | "served";
};

export type KdsPrefs = {
  theme: "midnight" | "preset";
  sound: boolean;
  scale: number;
  /** Card columns in the grid view; 0 = as many as fit. */
  columns: number;
  allDay: boolean;
  bumped: BumpedEntry[];
};

type KdsStore = KdsPrefs & {
  set: (patch: Partial<KdsPrefs>) => void;
  pushBumped: (e: BumpedEntry) => void;
  dropBumped: (key: string) => void;
};

/** localStorage when it works (private windows may block it), else memory for this page. */
export const safeStorage = () => {
  try {
    localStorage.setItem("sofreh:probe", "1");
    localStorage.removeItem("sofreh:probe");
    return localStorage;
  } catch {
    const mem = new Map<string, string>();
    return { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) };
  }
};

export const useKdsPrefs = create<KdsStore>()(
  persist(
    (set, get) => ({
      theme: "midnight",
      sound: true,
      scale: 1,
      columns: 0,
      allDay: false,
      bumped: [],
      set: (patch) => set(patch),
      pushBumped: (e) => set({ bumped: [e, ...get().bumped.filter((b) => b.key !== e.key)].slice(0, 40) }),
      dropBumped: (key) => set({ bumped: get().bumped.filter((b) => b.key !== key) }),
    }),
    {
      name: "sofreh:kds",
      version: 1,
      storage: createJSONStorage(safeStorage),
      partialize: ({ theme, sound, scale, columns, allDay, bumped }) => ({ theme, sound, scale, columns, allDay, bumped }),
    },
  ),
);

/** Keys of tickets cleared from this screen (stable between renders while the list is unchanged). */
let lastList: BumpedEntry[] | null = null;
let lastSet: ReadonlySet<string> = new Set();
export function clearedKeys(list: BumpedEntry[]): ReadonlySet<string> {
  if (list !== lastList) {
    lastList = list;
    lastSet = new Set(list.filter((b) => b.via === "cleared").map((b) => b.key));
  }
  return lastSet;
}
