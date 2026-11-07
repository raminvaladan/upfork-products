"use client"

import { safeStorage } from "@/lib/safe-storage"

import type { Density, TableView } from "./types"

/**
 * What a person set on a table, kept in this browser: their saved views, density, hidden and pinned columns and widths. One key for every
 * table (`karvan-tables`), each under its id; blocked storage keeps it for this page view (safeStorage).
 */
export type TablePrefs = {
  views?: TableView[]
  density?: Density
  hidden?: string[]
  shown?: string[]
  pinning?: { start?: string[]; end?: string[] }
  sizing?: Record<string, number>
}

const KEY = "karvan-tables"

function readAll(): Record<string, TablePrefs> {
  try {
    const parsed = JSON.parse(safeStorage.getItem(KEY) ?? "{}") as unknown
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, TablePrefs>) : {}
  } catch {
    return {}
  }
}

export const readPrefs = (id: string): TablePrefs => readAll()[id] ?? {}

export function writePrefs(id: string, patch: Partial<TablePrefs>) {
  const all = readAll()
  all[id] = { ...all[id], ...patch }
  safeStorage.setItem(KEY, JSON.stringify(all))
}
