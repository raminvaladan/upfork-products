"use client"

import { create } from "zustand"
import { createJSONStorage, persist } from "zustand/middleware"

import { addDays, diffDays, type ISODate } from "@/lib/clock"
import { safeStorage } from "@/lib/safe-storage"

/**
 * The console's context (§10.1): the date range its analytics read, and whether they compare with the period before. One choice for the
 * whole console, kept in this browser, so the dashboard, the reports (P7g) and the finance reports (P7e) open on the same period.
 */

export const RANGE_PRESETS = ["7d", "30d", "90d", "12m"] as const
export type RangePreset = (typeof RANGE_PRESETS)[number]
const PRESET_DAYS: Record<RangePreset, number> = { "7d": 7, "30d": 30, "90d": 90, "12m": 365 }

export type ConsoleRange = { preset: RangePreset } | { preset: "custom"; from: ISODate; to: ISODate }

type ConsoleState = {
  range: ConsoleRange
  compare: boolean
  setRange: (range: ConsoleRange) => void
  setCompare: (compare: boolean) => void
}

export const useConsoleStore = create<ConsoleState>()(
  persist(
    (set) => ({
      range: { preset: "30d" },
      compare: true,
      setRange: (range) => set({ range }),
      setCompare: (compare) => set({ compare }),
    }),
    { name: "karvan-admin-range", storage: createJSONStorage(() => safeStorage), version: 1 },
  ),
)

/** A preset's days ending today, or the custom days as picked (calendar days, never through toISOString: UpFork L-VHAN). */
export function periodOf(range: ConsoleRange, today: ISODate): { from: ISODate; to: ISODate } {
  if (range.preset === "custom") return range.from <= range.to ? { from: range.from, to: range.to } : { from: range.to, to: range.from }
  return { from: addDays(today, -(PRESET_DAYS[range.preset] - 1)), to: today }
}

/** The equally long period just before, as the selectors compute it (`previousRange`). */
export function previousOf(period: { from: ISODate; to: ISODate }) {
  const length = diffDays(period.from, period.to) + 1
  return { from: addDays(period.from, -length), to: addDays(period.from, -1) }
}

export const presetDays = (preset: RangePreset) => PRESET_DAYS[preset]
