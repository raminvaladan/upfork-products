/**
 * A route's day as a pure function of time. Position, stop progress and ETAs are all computed from the route's
 * plan plus its delay events, so "live", "replay the last 4 hours" and every screen that shows a stop agree.
 */
import type { DelayEvent, Route } from "@/lib/domain/types"
import { MINUTE } from "@/lib/data/time"

export const BREAK_MIN = 30

export type Seg =
  | { kind: "drive"; leg: number; from: number; to: number }
  | { kind: "dwell"; stop: number; from: number; to: number }
  | { kind: "break"; stop: number; from: number; to: number }

export interface Timeline {
  segs: Seg[]
  departAt: number
  endAt: number
}

/** Plans arrivals: drive legs (ms) and dwell minutes per stop, optional break after a stop. */
export function planTimeline(departAt: number, legMs: number[], dwellMin: number[], breakAfterStop: number | null, returnToBase: boolean) {
  const arrivals: number[] = []
  const segs: Seg[] = []
  let t = departAt
  for (let i = 0; i < dwellMin.length; i++) {
    const a = t + legMs[i]
    segs.push({ kind: "drive", leg: i, from: t, to: a })
    arrivals.push(a)
    t = a + dwellMin[i] * MINUTE
    segs.push({ kind: "dwell", stop: i, from: a, to: t })
    if (breakAfterStop === i) {
      segs.push({ kind: "break", stop: i, from: t, to: t + BREAK_MIN * MINUTE })
      t += BREAK_MIN * MINUTE
    }
  }
  if (returnToBase && legMs.length > dwellMin.length) {
    const end = t + legMs[dwellMin.length]
    segs.push({ kind: "drive", leg: dwellMin.length, from: t, to: end })
    t = end
  }
  return { arrivals, timeline: { segs, departAt, endAt: t } as Timeline }
}

/** Rebuilds the timeline from a stored route (arrivals + service minutes + break). */
export function routeTimeline(route: Route): Timeline {
  const segs: Seg[] = []
  let t = route.departAt
  route.stops.forEach((s, i) => {
    segs.push({ kind: "drive", leg: i, from: t, to: s.plannedAt })
    t = s.plannedAt + s.serviceMin * MINUTE
    segs.push({ kind: "dwell", stop: i, from: s.plannedAt, to: t })
    if (route.breakAfterMin !== null && breakStopIndex(route) === i) {
      segs.push({ kind: "break", stop: i, from: t, to: t + BREAK_MIN * MINUTE })
      t += BREAK_MIN * MINUTE
    }
  })
  if (route.returnToBase) segs.push({ kind: "drive", leg: route.stops.length, from: t, to: route.endAt })
  return { segs, departAt: route.departAt, endAt: route.endAt }
}

/** The stop after which the break is taken: the first stop finished `breakAfterMin` after departure. */
export function breakStopIndex(route: Route): number {
  if (route.breakAfterMin === null) return -1
  const target = route.departAt + route.breakAfterMin * MINUTE
  for (let i = 0; i < route.stops.length; i++) {
    const done = route.stops[i].plannedAt + route.stops[i].serviceMin * MINUTE
    if (done >= target) return i
  }
  return route.stops.length - 1
}

/** Minutes of delay accumulated by `t`. Each event spreads its minutes linearly over `spreadMin`. */
export function delayAt(delays: DelayEvent[], t: number): number {
  let d = 0
  for (const e of delays) {
    if (t <= e.at) continue
    const f = Math.min(1, (t - e.at) / (e.spreadMin * MINUTE))
    d += e.minutes * f
  }
  return d
}

/** Minutes of delay once every event that has started has run its course (used for ETAs). */
export function projectedDelay(delays: DelayEvent[], t: number): number {
  let d = 0
  for (const e of delays) if (t > e.at) d += e.minutes
  return d
}

/** True while a slowdown is in progress (the vehicle crawls). */
export function slowdownRate(delays: DelayEvent[], t: number): number {
  let r = 0
  for (const e of delays) if (t > e.at && t < e.at + e.spreadMin * MINUTE) r += e.minutes / e.spreadMin
  return Math.min(0.95, r)
}

export type Phase = "before" | "drive" | "dwell" | "break" | "done"

export interface RouteMoment {
  phase: Phase
  /** Leg being driven (drive) or last leg driven. */
  leg: number
  /** 0–1 of the current drive leg's planned duration. */
  legT: number
  /** Stop being served (dwell/break) or the next stop to reach. -1 = none left. */
  stop: number
  /** Stops finished (served and left). */
  done: number
  delayMin: number
  projectedMin: number
  /** Plan-equivalent time (t minus delay). */
  tau: number
}

export function momentAt(route: Route, tl: Timeline, t: number): RouteMoment {
  const delayMin = delayAt(route.delays, t)
  const projectedMin = projectedDelay(route.delays, t)
  const tau = t - delayMin * MINUTE
  const n = route.stops.length
  if (tau < tl.departAt) return { phase: "before", leg: 0, legT: 0, stop: n ? 0 : -1, done: 0, delayMin, projectedMin, tau }
  if (tau >= tl.endAt) return { phase: "done", leg: tl.segs.length ? lastLeg(tl) : 0, legT: 1, stop: -1, done: n, delayMin, projectedMin, tau }
  // Binary search would be faster; routes have < 30 segments.
  for (const s of tl.segs) {
    if (tau < s.from || tau >= s.to) continue
    if (s.kind === "drive") {
      const legT = s.to > s.from ? (tau - s.from) / (s.to - s.from) : 1
      return { phase: "drive", leg: s.leg, legT, stop: s.leg < n ? s.leg : -1, done: Math.min(s.leg, n), delayMin, projectedMin, tau }
    }
    if (s.kind === "dwell") return { phase: "dwell", leg: s.stop, legT: 1, stop: s.stop, done: s.stop, delayMin, projectedMin, tau }
    return { phase: "break", leg: s.stop, legT: 1, stop: s.stop, done: s.stop + 1, delayMin, projectedMin, tau }
  }
  return { phase: "done", leg: lastLeg(tl), legT: 1, stop: -1, done: n, delayMin, projectedMin, tau }
}

function lastLeg(tl: Timeline) {
  for (let i = tl.segs.length - 1; i >= 0; i--) {
    const s = tl.segs[i]
    if (s.kind === "drive") return s.leg
  }
  return 0
}

/** When a stop is (or was) reached and left, in real time, given the delays known at `t`. */
export function stopTimes(route: Route, i: number, t: number) {
  const s = route.stops[i]
  const arrivePlan = s.plannedAt
  const leavePlan = s.plannedAt + s.serviceMin * MINUTE
  // Real time when tau reaches a plan time: solve t' − delay(t') = plan. Delays only grow, so iterate.
  const solve = (plan: number) => {
    let x = plan
    for (let k = 0; k < 6; k++) x = plan + delayAt(route.delays, x) * MINUTE
    return x
  }
  const arrive = solve(arrivePlan)
  const leave = solve(leavePlan)
  if (arrive <= t) return { arrive, leave, eta: arrive }
  // Future: planned + every delay already started (projected).
  const eta = arrivePlan + projectedDelay(route.delays, t) * MINUTE
  return { arrive: eta, leave: eta + s.serviceMin * MINUTE, eta }
}
