/**
 * Road paths for today's routes, decoded from the committed geometry file and annotated with a time profile
 * (seconds along each leg, from OSRM's step durations) so a vehicle moves fast on highways and slow in streets.
 */
import type { GeometryFile, Leg } from "@/lib/data/geometry-types"
import type { LngLat } from "@/lib/data/network"
import type { DB } from "@/lib/data/db-types"
import type { Route } from "@/lib/domain/types"
import { SITE_BY_ID, WAREHOUSE_BY_CODE } from "@/lib/data/network"
import { bearing, cumulative, decodePolyline, distance, estimatedPath, lerp } from "@/lib/geo/geo"

export interface LegPath {
  pts: LngLat[]
  /** Cumulative metres per vertex. */
  d: number[]
  /** Cumulative seconds (free flow) per vertex. */
  t: number[]
  total: number
  roads: Array<{ from: number; road: string }>
  estimated: boolean
}

let geometry: GeometryFile | null = null
let loading: Promise<GeometryFile> | null = null

/** Loads the committed road geometry once (a lazy chunk, only on map screens). */
export function loadGeometry(): Promise<GeometryFile> {
  if (geometry) return Promise.resolve(geometry)
  if (!loading)
    loading = import("@/data/geometry.json").then((m) => {
      geometry = (m.default ?? m) as unknown as GeometryFile
      return geometry
    })
  return loading
}

export const geometryReady = () => geometry

function fromLeg(leg: Leg): LegPath {
  const pts = decodePolyline(leg.p)
  const d = cumulative(pts)
  const t = new Array<number>(pts.length).fill(0)
  // Distribute each step's duration over its vertices by distance.
  for (let s = 0; s < leg.s.length; s++) {
    const [start, dur] = leg.s[s]
    const end = s + 1 < leg.s.length ? leg.s[s + 1][0] : pts.length - 1
    const t0 = t[start]
    const span = d[end] - d[start] || 1
    for (let i = start + 1; i <= end; i++) t[i] = t0 + dur * ((d[i] - d[start]) / span)
  }
  return { pts, d, t, total: t[t.length - 1] || 1, roads: leg.s.map(([from, , road]) => ({ from, road })), estimated: false }
}

function estimated(a: LngLat, b: LngLat): LegPath {
  const pts = estimatedPath(a, b)
  const d = cumulative(pts)
  return { pts, d, t: d.map((x) => x), total: d[d.length - 1] || 1, roads: [], estimated: true }
}

const cache = new WeakMap<Route, LegPath[]>()

/** One path per leg (base → stop 1 → … → base). Road geometry when the route matches its committed plan. */
export function routeLegs(db: DB, r: Route): LegPath[] {
  const hit = cache.get(r)
  if (hit) return hit
  const base = WAREHOUSE_BY_CODE.get(r.warehouse)!.lngLat
  const g = r.geometry && geometry ? geometry.routes[r.geometry] : null
  let legs: LegPath[]
  if (g && g.legs.length === r.stops.length + (r.returnToBase ? 1 : 0)) {
    legs = g.legs.map(fromLeg)
  } else {
    // Planned or re-sequenced: real warehouse→site legs where we have them, gentle curves otherwise.
    const pts: LngLat[] = [base, ...r.stops.map((s) => SITE_BY_ID.get(s.site)?.lngLat ?? base)]
    if (r.returnToBase) pts.push(base)
    legs = []
    for (let i = 1; i < pts.length; i++) {
      const pair = geometry?.pairs[`${r.warehouse}>${r.stops[i - 1]?.site}`]
      legs.push(i === 1 && pair ? fromLeg(pair) : estimated(pts[i - 1], pts[i]))
    }
  }
  cache.set(r, legs)
  return legs
}

/** Point at fraction `f` (0–1) of a leg's *time*. */
export function pointAtTime(leg: LegPath, f: number): { p: LngLat; i: number } {
  const target = Math.max(0, Math.min(1, f)) * leg.total
  let lo = 0
  let hi = leg.t.length - 1
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1
    if (leg.t[mid] <= target) lo = mid
    else hi = mid
  }
  const span = leg.t[hi] - leg.t[lo] || 1
  return { p: lerp(leg.pts[lo], leg.pts[hi], (target - leg.t[lo]) / span), i: lo }
}

export function headingAt(leg: LegPath, i: number): number {
  const a = leg.pts[Math.max(0, Math.min(i, leg.pts.length - 2))]
  const b = leg.pts[Math.max(1, Math.min(i + 1, leg.pts.length - 1))]
  return bearing(a, b)
}

export function roadAt(leg: LegPath, i: number): string {
  let road = ""
  for (const r of leg.roads) if (r.from <= i) road = r.road
  return road
}

/** Splits a route into the part already driven and the part ahead (for solid vs dashed lines). */
export function splitRoute(legs: LegPath[], legIndex: number, at: { p: LngLat; i: number } | null): { done: LngLat[]; ahead: LngLat[] } {
  const done: LngLat[] = []
  const ahead: LngLat[] = []
  legs.forEach((leg, li) => {
    if (li < legIndex) done.push(...leg.pts)
    else if (li > legIndex) ahead.push(...leg.pts)
    else if (at) {
      done.push(...leg.pts.slice(0, at.i + 1), at.p)
      ahead.push(at.p, ...leg.pts.slice(at.i + 1))
    } else ahead.push(...leg.pts)
  })
  return { done, ahead }
}

export function lengthOf(pts: LngLat[]) {
  let m = 0
  for (let i = 1; i < pts.length; i++) m += distance(pts[i - 1], pts[i])
  return m
}
