/**
 * The visitor's changes on top of the seed, kept in localStorage (brief §4, DECISIONS B4). This file is deliberately tiny and
 * imports nothing heavy: a public page can ask "has this visitor changed anything?" without loading the book.
 *
 * It survives everything a browser can do to it: storage blocked or full (it carries on in memory for the session), an older
 * schema (`migrate` or start clean, never a crash), and garbage in the key (start clean).
 */

/** Bump when a stored record's shape changes; add a step to MIGRATIONS if the old data can be kept. */
export const OVERLAY_VERSION = 1
export const OVERLAY_KEY = "karvan:demo-data"

type Row = Record<string, unknown> & { id: string }

export type OverlayCollection = {
  /** New records, whole, with absolute dates (DECISIONS B4). */
  created: Record<string, Row>
  /** Changes to seeded records, by id. */
  patched: Record<string, Record<string, unknown>>
  removed: string[]
}

export type Overlay = { v: number; collections: Record<string, OverlayCollection> }

const empty = (): Overlay => ({ v: OVERLAY_VERSION, collections: {} })

/** Steps from an older version, by the version they upgrade from. None yet: a version with no step starts clean. */
const MIGRATIONS: Record<number, (old: Overlay) => Overlay> = {}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value)

function isOverlayCollection(value: unknown): value is OverlayCollection {
  if (!isRecord(value)) return false
  if (!isRecord(value.created) || !isRecord(value.patched) || !Array.isArray(value.removed)) return false
  return Object.values(value.created).every((row) => isRecord(row) && typeof row.id === "string") && Object.values(value.patched).every(isRecord) && value.removed.every((id) => typeof id === "string")
}

/** Reads a stored payload. Anything not understood yields an empty overlay. */
export function parseOverlay(raw: string | null): Overlay {
  if (!raw) return empty()
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return empty()
  }
  if (!isRecord(parsed) || typeof parsed.v !== "number" || !isRecord(parsed.collections)) return empty()
  let overlay = parsed as Overlay
  for (let version = overlay.v; version < OVERLAY_VERSION; version++) {
    const step = MIGRATIONS[version]
    if (!step) return empty()
    overlay = step(overlay)
  }
  if (overlay.v > OVERLAY_VERSION) return empty()
  if (!Object.values(overlay.collections).every(isOverlayCollection)) return empty()
  return { v: OVERLAY_VERSION, collections: overlay.collections }
}

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage
  } catch {
    // A sandboxed frame or blocked site data throws just for touching the getter.
    return null
  }
}

let current: Overlay | null = null
let version = 0
/** False once a write has failed, so the Demo Navigator can say changes won't survive a reload. */
let persistent = true
const listeners = new Set<() => void>()

function notify() {
  version += 1
  listeners.forEach((listener) => listener())
}

function load(): Overlay {
  if (current) return current
  let raw: string | null = null
  try {
    raw = storage()?.getItem(OVERLAY_KEY) ?? null
  } catch {
    persistent = false
  }
  current = parseOverlay(raw)
  return current
}

function save(overlay: Overlay) {
  try {
    const store = storage()
    if (!store) {
      persistent = false
      return
    }
    store.setItem(OVERLAY_KEY, JSON.stringify(overlay))
    persistent = true
  } catch {
    persistent = false
  }
}

export const readOverlay = (): Overlay => load()
export const overlayVersion = () => version
export const isPersistent = () => persistent

/** Asks the browser now, rather than waiting for the first write to fail: the Demo Navigator's warning has to be true when it opens. */
export function checkPersistence() {
  const before = persistent
  try {
    const store = storage()
    if (!store) persistent = false
    else {
      store.setItem(`${OVERLAY_KEY}:probe`, "1")
      store.removeItem(`${OVERLAY_KEY}:probe`)
      persistent = true
    }
  } catch {
    persistent = false
  }
  if (persistent !== before) notify()
}

/** Whether this visitor has changed anything. */
export const hasOverlayChanges = () => {
  const overlay = load()
  return Object.values(overlay.collections).some((item) => Object.keys(item.created).length > 0 || Object.keys(item.patched).length > 0 || item.removed.length > 0)
}

/** Applies a change, keeps it, and tells everyone. */
export function updateOverlay(change: (draft: Overlay) => void) {
  const next = structuredClone(load())
  change(next)
  current = next
  save(next)
  notify()
}

export function collectionOf(overlay: Overlay, name: string): OverlayCollection {
  overlay.collections[name] ??= { created: {}, patched: {}, removed: [] }
  return overlay.collections[name]
}

/** "Reset demo data" (§4): back to the seed. */
export function resetOverlay() {
  current = empty()
  try {
    storage()?.removeItem(OVERLAY_KEY)
    persistent = true
  } catch {
    persistent = false
  }
  notify()
}

/** Re-reads what another tab wrote. */
function onStorage(event: StorageEvent) {
  if (event.key !== OVERLAY_KEY && event.key !== null) return
  current = parseOverlay(event.newValue)
  notify()
}

export function subscribeOverlay(listener: () => void) {
  if (listeners.size === 0 && typeof window !== "undefined") window.addEventListener("storage", onStorage)
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0 && typeof window !== "undefined") window.removeEventListener("storage", onStorage)
  }
}

/** Forgets the in-memory copy. For tests, which swap the storage underneath. */
export function reloadOverlayForTests() {
  current = null
  persistent = true
  version += 1
}
