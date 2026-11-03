"use client"

import { useCallback, useSyncExternalStore } from "react"

import { safeStorage } from "@/lib/safe-storage"

const KEY = "karvan-visitor-city"
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  window.addEventListener("storage", listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener("storage", listener)
  }
}
const read = () => safeStorage.getItem(KEY)

/** The city a visitor said they fly from, across every page that asks. Null during hydration and until they say. With storage blocked it holds for the session (`safeStorage`). */
export function useVisitorCity() {
  const city = useSyncExternalStore(subscribe, read, () => null)
  const set = useCallback((id: string) => {
    safeStorage.setItem(KEY, id)
    for (const listener of listeners) listener()
  }, [])
  return [city, set] as const
}
