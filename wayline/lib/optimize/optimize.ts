/**
 * Route sequencing: nearest-neighbour construction, then 2-opt improvement, scored on drive distance plus a
 * heavy penalty for arriving after a stop's window. Capacity is never exceeded: stops that don't fit are
 * returned as `dropped`. Simple, explainable heuristics — labelled as such in the UI.
 */
import type { LngLat } from "@/lib/data/network"
import { distance, ROAD_FACTOR } from "@/lib/geo/geo"

export interface OptStop {
  id: string
  lngLat: LngLat
  windowFrom: number
  windowTo: number
  serviceMin: number
  kg: number
}

export interface OptInput {
  depot: LngLat
  stops: OptStop[]
  departAt: number
  capacityKg: number
  returnToBase: boolean
}

export interface Schedule {
  order: string[]
  arrivals: number[]
  meters: number
  endAt: number
  lateStops: number
  lateMinutes: number
}

export interface OptResult {
  before: Schedule
  after: Schedule
  dropped: string[]
  iterations: number
}

/** Road-ish drive time: slow in town, faster on longer hops. */
export function driveMs(a: LngLat, b: LngLat): number {
  const m = distance(a, b) * ROAD_FACTOR
  const speed = 5 + 7 * (1 - Math.exp(-m / 12000))
  return (m / speed) * 1000 * 1.15
}

export function schedule(input: OptInput, order: string[]): Schedule {
  const byId = new Map(input.stops.map((s) => [s.id, s]))
  let t = input.departAt
  let at = input.depot
  let meters = 0
  let lateStops = 0
  let lateMinutes = 0
  const arrivals: number[] = []
  for (const id of order) {
    const s = byId.get(id)!
    meters += distance(at, s.lngLat) * ROAD_FACTOR
    t += driveMs(at, s.lngLat)
    if (t < s.windowFrom) t = s.windowFrom // wait for the window to open
    arrivals.push(t)
    if (t > s.windowTo) {
      lateStops++
      lateMinutes += (t - s.windowTo) / 60000
    }
    t += s.serviceMin * 60000
    at = s.lngLat
  }
  if (input.returnToBase) {
    meters += distance(at, input.depot) * ROAD_FACTOR
    t += driveMs(at, input.depot)
  }
  return { order, arrivals, meters, endAt: t, lateStops, lateMinutes }
}

const cost = (s: Schedule) => s.meters + s.lateMinutes * 2000 + s.lateStops * 5000

export function optimize(input: OptInput, current: string[]): OptResult {
  const before = schedule(input, current)
  // Capacity: keep the most urgent stops that fit, drop the rest.
  const byUrgency = [...input.stops].sort((a, b) => a.windowTo - b.windowTo)
  let load = 0
  const keep = new Set<string>()
  const dropped: string[] = []
  for (const s of byUrgency) {
    if (load + s.kg <= input.capacityKg) {
      keep.add(s.id)
      load += s.kg
    } else dropped.push(s.id)
  }
  const stops = input.stops.filter((s) => keep.has(s.id))
  // Nearest neighbour, nudged by window urgency.
  const left = new Set(stops.map((s) => s.id))
  const byId = new Map(stops.map((s) => [s.id, s]))
  let at = input.depot
  let t = input.departAt
  const nn: string[] = []
  while (left.size) {
    let best = ""
    let bestScore = Infinity
    for (const id of left) {
      const s = byId.get(id)!
      const arrive = t + driveMs(at, s.lngLat)
      const slack = (s.windowTo - arrive) / 60000
      const score = distance(at, s.lngLat) + (slack < 0 ? 50_000 : 0) + Math.max(0, 240 - slack) * 8
      if (score < bestScore) {
        bestScore = score
        best = id
      }
    }
    const s = byId.get(best)!
    t = Math.max(t + driveMs(at, s.lngLat), s.windowFrom) + s.serviceMin * 60000
    at = s.lngLat
    nn.push(best)
    left.delete(best)
  }
  // 2-opt.
  let route = nn
  let bestCost = cost(schedule({ ...input, stops }, route))
  let improved = true
  let iterations = 0
  while (improved && iterations < 400) {
    improved = false
    for (let i = 0; i < route.length - 1; i++) {
      for (let k = i + 1; k < route.length; k++) {
        iterations++
        const next = [...route.slice(0, i), ...route.slice(i, k + 1).reverse(), ...route.slice(k + 1)]
        const c = cost(schedule({ ...input, stops }, next))
        if (c + 1 < bestCost) {
          route = next
          bestCost = c
          improved = true
        }
      }
    }
  }
  let after = schedule({ ...input, stops }, route)
  // Never hand back something worse than what the planner already had (when nothing was dropped).
  if (!dropped.length && cost(after) > cost(before)) after = before
  return { before, after, dropped, iterations }
}
