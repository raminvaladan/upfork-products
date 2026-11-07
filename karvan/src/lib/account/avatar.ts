"use client"

import { useSyncExternalStore } from "react"

import { safeStorage } from "@/lib/safe-storage"

/**
 * A traveler's own photo (§9.11's Profile), cropped in the browser to 256 px square and kept in this browser only (`karvan-avatar`):
 * nothing is uploaded, and the profile page says so (DECISIONS P6b.12). One small JPEG per customer, so the overlay, which every page
 * reads, never carries an image. Without one, the avatar is the seed's drawing, as before.
 */
export const AVATAR_KEY = "karvan-avatar"
const EVENT = "karvan:avatar"

const read = (): Record<string, string> => {
  try {
    return JSON.parse(safeStorage.getItem(AVATAR_KEY) ?? "{}") as Record<string, string>
  } catch {
    return {}
  }
}
let cache: { raw: string | null; value: Record<string, string> } = { raw: null, value: {} }
const snapshot = () => {
  const raw = safeStorage.getItem(AVATAR_KEY)
  if (raw !== cache.raw) cache = { raw, value: read() }
  return cache.value
}
const subscribe = (listener: () => void) => {
  const onStorage = (event: StorageEvent) => event.key === AVATAR_KEY && listener()
  window.addEventListener(EVENT, listener)
  window.addEventListener("storage", onStorage)
  return () => {
    window.removeEventListener(EVENT, listener)
    window.removeEventListener("storage", onStorage)
  }
}
const EMPTY: Record<string, string> = {}

export function setAvatar(customer: string, dataUrl: string | null) {
  const all = { ...read() }
  if (dataUrl) all[customer] = dataUrl
  else delete all[customer]
  safeStorage.setItem(AVATAR_KEY, JSON.stringify(all))
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT))
}

/** The photo's data URL for this customer, or null: the seed's drawing then. */
export function useAvatar(customer: string | null) {
  const all = useSyncExternalStore(subscribe, snapshot, () => EMPTY)
  return customer ? (all[customer] ?? null) : null
}

/** The avatar's `src`: the traveler's own photo when this browser has one, the seed's drawing otherwise. */
export const avatarSrc = (photo: string | null, seed: string) => photo ?? `/api/avatar/${encodeURIComponent(seed)}.svg`
