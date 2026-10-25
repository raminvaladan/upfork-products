"use client"

/**
 * Client state: the materialised DB (seed + the viewer's changes), the simulation clock and the mock API's
 * write path. Reads go through selectors; writes go through `lib/api` so a real backend can replace this store.
 */
import { create } from "zustand"
import type { DB } from "./db-types"
import { generateDb } from "./seed/generate"
import { apply, keepMutation, type Mutation, type Overlay } from "./mutations"
import { dayStart, resolveDemoNow, DEFAULT_TZ, MINUTE } from "./time"

const STORAGE_KEY = "wayline:changes:v1"
const ANCHOR_KEY = "wayline:anchor:v1"

export type Speed = 1 | 5 | 20

interface ClockState {
  /** Simulation time, updated once a second. */
  now: number
  speed: Speed
  paused: boolean
  pinned: boolean
  /** Anchors for per-frame interpolation: sim time = baseSim + (performance.now() − baseReal) × speed. */
  baseSim: number
  baseReal: number
  setSpeed: (s: Speed) => void
  setPaused: (p: boolean) => void
  jump: (to: number) => void
}

export const useClock = create<ClockState>((set) => ({
  now: 0,
  speed: 1,
  paused: false,
  pinned: false,
  baseSim: 0,
  baseReal: 0,
  setSpeed: (speed) => {
    const now = simTime()
    set({ speed, baseSim: now, baseReal: performance.now(), now })
  },
  setPaused: (paused) => {
    const now = simTime()
    set({ paused, baseSim: now, baseReal: performance.now(), now })
  },
  jump: (to) => set({ now: to, baseSim: to, baseReal: performance.now() }),
}))

/** Continuous simulation time (for 60 fps marker interpolation). */
export function simTime(): number {
  const s = useClock.getState()
  if (s.paused || !s.baseReal) return s.baseSim || s.now
  return s.baseSim + (performance.now() - s.baseReal) * s.speed
}

interface DataState {
  status: "idle" | "loading" | "ready" | "error"
  db: DB | null
  /** Bumps on every change, for memo keys. */
  version: number
  mutations: Mutation[]
  overlay: Overlay
  error: string | null
  boot: () => void
  commit: (m: Mutation | Mutation[]) => void
  undo: (count?: number) => void
  /** Removes these exact changes (Undo on a toast) and rebuilds. */
  revert: (list: Mutation[]) => void
  reset: () => void
}

function loadMutations(): Mutation[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as Mutation[]) : []
  } catch {
    return []
  }
}

function saveMutations(list: Mutation[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list))
  } catch {
    // Storage full or blocked: changes still live for this session.
  }
}

/** How long a reload keeps the same company: about as long as today's routes stay busy after it was generated. */
const ANCHOR_KEEP = 75 * MINUTE

/**
 * The company is generated around the moment of the first visit (its "anchor"). A reload within 75 minutes keeps
 * that same company and continues its clock, so record links and the viewer's changes stay valid. After that, or on
 * another day, a fresh, busy operation starts with a clean slate (`fresh`), since old changes point at old records.
 */
function sessionAnchor(): { anchor: number; now: number; pinned: boolean; fresh: boolean } {
  const real = Date.now()
  const fresh = resolveDemoNow(real, DEFAULT_TZ)
  if (process.env.NEXT_PUBLIC_DEMO_NOW) return { anchor: fresh.now, now: fresh.now, pinned: true, fresh: false }
  try {
    const saved = JSON.parse(localStorage.getItem(ANCHOR_KEY) ?? "null") as { anchor: number; realAt: number; pinned: boolean } | null
    if (saved) {
      const now = saved.anchor + (real - saved.realAt)
      if (real >= saved.realAt && real - saved.realAt < ANCHOR_KEEP && dayStart(now, DEFAULT_TZ) === dayStart(saved.anchor, DEFAULT_TZ)) return { anchor: saved.anchor, now, pinned: saved.pinned, fresh: false }
    }
    localStorage.setItem(ANCHOR_KEY, JSON.stringify({ anchor: fresh.now, realAt: real, pinned: fresh.pinned }))
  } catch {
    // Storage blocked: every visit starts fresh.
  }
  return { anchor: fresh.now, now: fresh.now, pinned: fresh.pinned, fresh: true }
}

let seedCache: { anchor: number; db: DB } | null = null

function materialise(anchor: number, mutations: Mutation[]) {
  if (!seedCache || seedCache.anchor !== anchor) seedCache = { anchor, db: generateDb(anchor, DEFAULT_TZ) }
  const overlay: Overlay = { exceptions: {}, read: new Set() }
  let db = seedCache.db
  for (const m of mutations) {
    try {
      db = apply(db, m, overlay)
    } catch {
      // A change that no longer applies (its record moved with the seed) is skipped.
    }
  }
  return { db, overlay }
}

let ticker: ReturnType<typeof setInterval> | null = null

export const useData = create<DataState>((set, get) => ({
  status: "idle",
  db: null,
  version: 0,
  mutations: [],
  overlay: { exceptions: {}, read: new Set() },
  error: null,
  boot: () => {
    if (get().status !== "idle") return
    set({ status: "loading" })
    const { anchor, now, pinned, fresh } = sessionAnchor()
    if (fresh) saveMutations([])
    // `?speed=5` or `?speed=20` starts the simulation fast (demos, screenshots, videos).
    const asked = Number(new URLSearchParams(location.search).get("speed"))
    const speed: Speed = asked === 5 || asked === 20 ? asked : 1
    useClock.setState({ now, pinned, speed, baseSim: now, baseReal: performance.now() })
    // Let the shell paint its skeletons first.
    const run = () => {
      try {
        const today = dayStart(now, DEFAULT_TZ)
        const mutations = loadMutations().filter((m) => keepMutation(m, today))
        const { db, overlay } = materialise(anchor, mutations)
        set({ status: "ready", db, mutations, overlay, version: 1 })
      } catch (e) {
        set({ status: "error", error: (e as Error).message })
      }
    }
    if (typeof requestIdleCallback === "function") requestIdleCallback(run, { timeout: 120 })
    else setTimeout(run, 0)
    if (!ticker)
      ticker = setInterval(() => {
        const c = useClock.getState()
        if (c.paused) return
        useClock.setState({ now: Math.round(simTime() / 1000) * 1000 })
      }, 1000)
  },
  commit: (m) => {
    const list = Array.isArray(m) ? m : [m]
    const s = get()
    if (!s.db) return
    let db = s.db
    const overlay = { exceptions: { ...s.overlay.exceptions }, read: new Set(s.overlay.read) }
    for (const x of list) db = apply(db, x, overlay)
    const mutations = [...s.mutations, ...list]
    saveMutations(mutations)
    set({ db, overlay, mutations, version: s.version + 1 })
  },
  undo: (count = 1) => {
    const s = get()
    const mutations = s.mutations.slice(0, Math.max(0, s.mutations.length - count))
    saveMutations(mutations)
    const { db, overlay } = materialise(seedCache!.anchor, mutations)
    set({ db, overlay, mutations, version: s.version + 1 })
  },
  revert: (list) => {
    const s = get()
    const drop = new Set(list)
    const mutations = s.mutations.filter((m) => !drop.has(m))
    saveMutations(mutations)
    const { db, overlay } = materialise(seedCache!.anchor, mutations)
    set({ db, overlay, mutations, version: s.version + 1 })
  },
  reset: () => {
    saveMutations([])
    try {
      localStorage.removeItem(ANCHOR_KEY)
    } catch {}
    const anchor = seedCache?.anchor ?? Date.now()
    const { db, overlay } = materialise(anchor, [])
    set({ db, overlay, mutations: [], version: get().version + 1 })
  },
}))

/** The DB, once ready. Components under <DataGate> can rely on it. */
export function useDb(): DB {
  const db = useData((s) => s.db)
  if (!db) throw new Error("useDb used outside <DataGate>")
  return db
}

/** Simulation time rounded to `granularityMs`, re-rendering only when that bucket changes. */
export function useNow(granularityMs = 1000): number {
  return useClock((s) => Math.floor(s.now / granularityMs) * granularityMs)
}
