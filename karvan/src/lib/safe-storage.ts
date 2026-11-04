/**
 * localStorage that can't throw. Blocked site data throws just for touching `window.localStorage`, and a full disk throws on
 * `setItem`. It falls back to memory for the session, so a feature keeps working and only the reload forgets.
 *
 * Use it for every zustand `persist` store: `storage: createJSONStorage(() => safeStorage)`. With zustand's default, blocked
 * storage leaves `store.persist` undefined and `store.persist.rehydrate()` takes the whole page down (docs/LESSONS.md, P2a).
 */

const memory = new Map<string, string>()

function real(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage
  } catch {
    return null
  }
}

export const safeStorage = {
  getItem(key: string): string | null {
    try {
      const value = real()?.getItem(key)
      if (value !== undefined && value !== null) return value
    } catch {
      // Falls through to what this session has.
    }
    return memory.get(key) ?? null
  },
  setItem(key: string, value: string) {
    memory.set(key, value)
    try {
      real()?.setItem(key, value)
    } catch {
      // Kept in memory.
    }
  },
  removeItem(key: string) {
    memory.delete(key)
    try {
      real()?.removeItem(key)
    } catch {
      // Gone from memory, which is all this session reads.
    }
  },
}

/** The same for this tab only: gone when it closes. For what a person typed and shouldn't outlive the visit. */
export const safeSession = {
  getItem(key: string): string | null {
    try {
      const value = typeof window === "undefined" ? null : window.sessionStorage.getItem(key)
      if (value !== null) return value
    } catch {
      // Falls through to what this visit has.
    }
    return memory.get(`session:${key}`) ?? null
  },
  setItem(key: string, value: string) {
    memory.set(`session:${key}`, value)
    try {
      window.sessionStorage.setItem(key, value)
    } catch {
      // Kept in memory.
    }
  },
  removeItem(key: string) {
    memory.delete(`session:${key}`)
    try {
      window.sessionStorage.removeItem(key)
    } catch {
      // Nothing to remove.
    }
  },
}
