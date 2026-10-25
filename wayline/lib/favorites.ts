"use client"

import { create } from "zustand"
import { persist } from "zustand/middleware"
import type { EntityType } from "@/lib/domain/types"

export interface Favorite {
  type: EntityType | "view"
  id: string
  label: string
  href: string
}

interface FavState {
  items: Favorite[]
  toggle: (f: Favorite) => void
  has: (href: string) => boolean
}

export const useFavorites = create<FavState>()(
  persist(
    (set, get) => ({
      items: [
        { type: "vehicle", id: "TRK-208", label: "TRK-208", href: "/fleet/TRK-208" },
        { type: "view", id: "delayed", label: "Delayed today", href: "/shipments?view=delayed" },
      ],
      toggle: (f) => set((s) => ({ items: s.items.some((x) => x.href === f.href) ? s.items.filter((x) => x.href !== f.href) : [...s.items, f] })),
      has: (href) => get().items.some((x) => x.href === href),
    }),
    { name: "wayline:favorites:v1" },
  ),
)
