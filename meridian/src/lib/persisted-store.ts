import { COOKIE_MAX_AGE } from "@/lib/appearance"

/**
 * A tiny external store for a value persisted in localStorage and mirrored to a cookie (for the server render).
 * Components read it with useSyncExternalStore, using the server's cookie value as the server snapshot, so the
 * first client render matches the HTML and a different localStorage value (e.g. a cleared cookie) takes over right
 * after hydration. Changes in another tab arrive through the `storage` event.
 */
export type PersistedStore<T> = {
  get: () => T
  set: (value: T) => void
  subscribe: (listener: () => void) => () => void
}

export function readCookie(name: string): string | undefined {
  if (typeof document === "undefined") return undefined
  const prefix = `${name}=`
  const entry = document.cookie.split("; ").find((part) => part.startsWith(prefix))
  return entry === undefined ? undefined : decodeURIComponent(entry.slice(prefix.length))
}

export function writeCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${COOKIE_MAX_AGE}; SameSite=Lax`
}

export function createPersistedStore<T>(options: {
  /** localStorage key and cookie name */
  key: string
  parse: (raw: string | null | undefined) => T
  serialize: (value: T) => string
  /** Side effects of a new value outside React (e.g. data attributes on <html>), run before listeners. */
  onChange?: (value: T) => void
}): PersistedStore<T> {
  const { key, parse, serialize, onChange } = options
  let state: { value: T } | undefined
  const listeners = new Set<() => void>()

  function load(): T {
    let stored: string | null = null
    try {
      stored = window.localStorage.getItem(key)
    } catch {
      // storage blocked (private mode, policy): fall back to the cookie the server used
    }
    return parse(stored ?? readCookie(key))
  }

  function emit(value: T) {
    onChange?.(value)
    listeners.forEach((listener) => listener())
  }

  function onStorage(event: StorageEvent) {
    if (event.key !== key) return
    state = { value: parse(event.newValue ?? readCookie(key)) }
    emit(state.value)
  }

  return {
    get() {
      if (!state) state = { value: load() }
      return state.value
    },
    set(value) {
      state = { value }
      const serialized = serialize(value)
      try {
        window.localStorage.setItem(key, serialized)
      } catch {
        // the cookie alone still carries it across reloads
      }
      writeCookie(key, serialized)
      emit(value)
    },
    subscribe(listener) {
      listeners.add(listener)
      if (listeners.size === 1) window.addEventListener("storage", onStorage)
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0) window.removeEventListener("storage", onStorage)
      }
    },
  }
}
