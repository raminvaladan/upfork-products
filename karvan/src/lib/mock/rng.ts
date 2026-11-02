/**
 * Deterministic randomness. Every record draws from its own stream, named by what it is ("booking", 42), so nothing depends
 * on generation order or on today: adding a record elsewhere or building on another day can't change this one's draws
 * (DECISIONS P2a.2). mulberry32 is small, fast and good enough for mock data.
 */

function mulberry32(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** FNV-1a over the parts. */
export function hashOf(...parts: (string | number)[]) {
  let hash = 0x811c9dc5
  for (const char of parts.join("|")) {
    hash ^= char.charCodeAt(0)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

export type Rng = {
  next: () => number
  /** An integer in [min, max]. */
  int: (min: number, max: number) => number
  pick: <T>(items: readonly T[]) => T
  chance: (probability: number) => boolean
  /** An item by relative weight. */
  weighted: <T>(items: readonly (readonly [T, number])[]) => T
  /** A shuffled copy. */
  shuffle: <T>(items: readonly T[]) => T[]
  /** `count` different items. */
  sample: <T>(items: readonly T[], count: number) => T[]
}

export function createRng(...parts: (string | number)[]): Rng {
  const next = mulberry32(hashOf(...parts))
  const int = (min: number, max: number) => Math.floor(min + next() * (max - min + 1))
  const shuffle = <T>(items: readonly T[]) => {
    const copy = [...items]
    for (let i = copy.length - 1; i > 0; i--) {
      const j = int(0, i)
      ;[copy[i], copy[j]] = [copy[j] as T, copy[i] as T]
    }
    return copy
  }
  return {
    next,
    int,
    pick: (items) => items[Math.floor(next() * items.length)] as (typeof items)[number],
    chance: (probability) => next() < probability,
    weighted: (items) => {
      const total = items.reduce((sum, [, weight]) => sum + weight, 0)
      let roll = next() * total
      for (const [item, weight] of items) {
        roll -= weight
        if (roll < 0) return item
      }
      return (items[items.length - 1] as (typeof items)[number])[0]
    },
    shuffle,
    sample: (items, count) => shuffle(items).slice(0, count),
  }
}

/** Letters and digits a person can read back: no 0, O, 1 or I (DECISIONS B17). */
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

export function codeOf(length: number, ...parts: (string | number)[]) {
  const rng = createRng("code", ...parts)
  let code = ""
  for (let i = 0; i < length; i++) code += CODE_ALPHABET[rng.int(0, CODE_ALPHABET.length - 1)]
  return code
}
