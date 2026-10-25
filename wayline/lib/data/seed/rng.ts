/** Deterministic randomness: the same seed always builds the same company. */
export type Rng = ReturnType<typeof createRng>

export function createRng(seed: number) {
  let s = seed >>> 0
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const rng = {
    next,
    float: (min: number, max: number) => min + next() * (max - min),
    int: (min: number, max: number) => Math.floor(min + next() * (max - min + 1)),
    chance: (p: number) => next() < p,
    pick: <T,>(arr: readonly T[]): T => arr[Math.floor(next() * arr.length)],
    weighted: <T,>(items: readonly T[], weight: (t: T) => number): T => {
      let total = 0
      for (const i of items) total += weight(i)
      let r = next() * total
      for (const i of items) {
        r -= weight(i)
        if (r <= 0) return i
      }
      return items[items.length - 1]
    },
    shuffle: <T,>(arr: readonly T[]): T[] => {
      const a = arr.slice()
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1))
        ;[a[i], a[j]] = [a[j], a[i]]
      }
      return a
    },
    sample: <T,>(arr: readonly T[], n: number): T[] => rng.shuffle(arr).slice(0, Math.max(0, Math.min(n, arr.length))),
    /** Roughly normal, via the sum of three uniforms. */
    normal: (mean: number, sd: number) => mean + ((next() + next() + next() - 1.5) / 0.5) * sd,
    fork: (salt: number) => createRng((seed ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0),
  }
  return rng
}

/** Stable hash of a string, for per-entity sub-seeds. */
export function hashString(str: string): number {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}
