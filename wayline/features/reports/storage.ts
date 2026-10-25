"use client"

import { useEffect, useState } from "react"

/**
 * Tiny per-browser list storage for saved report cards and schedules. Reads and writes are wrapped so a blocked or
 * full localStorage (private windows) degrades to an in-memory list for the session.
 */
const memory = new Map<string, unknown[]>()
const listeners = new Set<() => void>()

function read<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key)
    if (raw) return JSON.parse(raw) as T[]
  } catch {
    // Storage blocked: fall back to memory.
  }
  return (memory.get(key) as T[] | undefined) ?? []
}

function save<T>(key: string, list: T[]) {
  memory.set(key, list)
  try {
    localStorage.setItem(key, JSON.stringify(list))
  } catch {
    // Storage blocked or full: the list lives for this session only.
  }
  listeners.forEach((l) => l())
}

export function useStoredList<T>(key: string): [T[], (next: T[]) => void] {
  const [list, setList] = useState<T[]>([])
  useEffect(() => {
    const sync = () => setList(read<T>(key))
    sync()
    listeners.add(sync)
    return () => {
      listeners.delete(sync)
    }
  }, [key])
  return [list, (next) => save(key, next)]
}

export const CARDS_KEY = "wayline:report-cards:v1"
export const SCHEDULES_KEY = "wayline:report-schedules:v1"
