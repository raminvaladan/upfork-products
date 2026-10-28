/**
 * Deterministic randomness for the demo data (§13): the same seed gives the same workspace on every machine and in
 * every screenshot. mulberry32 is small, fast and good enough for mock data.
 */

export function mulberry32(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** FNV-1a over the parts, so `createRng("ledger", "holdings", 3)` is its own stream. */
export function hashSeed(...parts: (string | number)[]) {
  let hash = 0x811c9dc5
  for (const char of parts.join("|")) {
    hash ^= char.charCodeAt(0)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

export type Rng = {
  next: () => number
  /** A float in [min, max). */
  between: (min: number, max: number) => number
  /** An integer in [min, max]. */
  int: (min: number, max: number) => number
  pick: <T>(items: readonly T[]) => T
  chance: (probability: number) => boolean
  /** Around `value`, ± `spread` as a share (0.1 = ±10%). */
  jitter: (value: number, spread: number) => number
}

export function createRng(...parts: (string | number)[]): Rng {
  const next = mulberry32(hashSeed(...parts))
  return {
    next,
    between: (min, max) => min + next() * (max - min),
    int: (min, max) => Math.floor(min + next() * (max - min + 1)),
    pick: (items) => items[Math.floor(next() * items.length)],
    chance: (probability) => next() < probability,
    jitter: (value, spread) => value * (1 + (next() * 2 - 1) * spread),
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Money in cents: every total is a sum of parts, so sums are done in integers and never drift by a cent.

export const toCents = (value: number) => Math.round(value * 100)
export const fromCents = (cents: number) => cents / 100
/** Rounds to cents. */
export const money = (value: number) => fromCents(toCents(value))

export function sumMoney(values: Iterable<number>) {
  let cents = 0
  for (const value of values) cents += toCents(value)
  return fromCents(cents)
}

/** Sum of `get(item)` over items, in cents. */
export function sumBy<T>(items: readonly T[], get: (item: T) => number) {
  return sumMoney(items.map(get))
}

/**
 * Splits `total` into parts proportional to `weights`, in cents, so the parts add up to `total` exactly (the
 * rounding remainder goes to the largest part).
 */
export function splitMoney(total: number, weights: readonly number[]): number[] {
  const totalCents = toCents(total)
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0) || 1
  const cents = weights.map((weight) => Math.floor((totalCents * weight) / weightSum))
  const remainder = totalCents - cents.reduce((sum, value) => sum + value, 0)
  const largest = weights.indexOf(Math.max(...weights))
  cents[largest] += remainder
  return cents.map(fromCents)
}

/** Percent share, guarded against a zero whole. */
export const share = (part: number, whole: number) => (whole === 0 ? 0 : (part / whole) * 100)

/** Percent change from `previous` to `current` (null when there is nothing to compare against). */
export const change = (current: number, previous: number) =>
  previous === 0 ? null : ((current - previous) / Math.abs(previous)) * 100
