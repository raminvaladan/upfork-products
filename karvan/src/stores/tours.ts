"use client"

import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

import { safeStorage } from "@/lib/safe-storage"

/**
 * A guest's saved searches and price alerts, and which reviews they've found helpful: on this device, through `safeStorage`, so blocked storage only costs the memory. P6's account pages read
 * the same store. `skipHydration`: the first client render must match the server's, so the page reads them after mount.
 */
const storage = createJSONStorage(() => safeStorage)

export type SavedSearch = { key: string; search: string; count: number }
export type PriceAlert = { key: string; search: string; email: string; maxUsd: number | null }

type SavedState = {
  searches: SavedSearch[]
  alerts: PriceAlert[]
  toggle: (search: SavedSearch) => boolean
  setAlert: (alert: PriceAlert) => void
  removeAlert: (key: string) => void
}

export const useSavedSearchStore = create<SavedState>()(
  persist(
    (set, get) => ({
      searches: [],
      alerts: [],
      toggle: (search) => {
        const saved = get().searches.some((item) => item.key === search.key)
        set({
          searches: saved
            ? get().searches.filter((item) => item.key !== search.key)
            : [search, ...get().searches].slice(0, 20),
        })
        return !saved
      },
      setAlert: (alert) =>
        set({ alerts: [alert, ...get().alerts.filter((item) => item.key !== alert.key)].slice(0, 20) }),
      removeAlert: (key) => set({ alerts: get().alerts.filter((item) => item.key !== key) }),
    }),
    {
      name: "karvan-saved-searches",
      storage,
      skipHydration: true,
      partialize: ({ searches, alerts }) => ({ searches, alerts }),
    },
  ),
)

type VoteState = { helpful: string[]; vote: (id: string) => void }
export const useHelpfulStore = create<VoteState>()(
  persist((set, get) => ({ helpful: [], vote: (id) => set({ helpful: [...new Set([...get().helpful, id])] }) }), {
    name: "karvan-helpful",
    storage,
    skipHydration: true,
    partialize: ({ helpful }) => ({ helpful }),
  }),
)

export const hydrateTourStores = () => {
  void useSavedSearchStore.persist.rehydrate()
  void useHelpfulStore.persist.rehydrate()
}
