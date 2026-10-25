/**
 * Where every vehicle is at time t, computed from its route plan, delays and road geometry. Used at 60 fps by
 * the map and at any past time by Replay.
 */
import type { DB } from "@/lib/data/db-types"
import type { Route, Vehicle } from "@/lib/domain/types"
import type { LngLat } from "@/lib/data/network"
import { SITE_BY_ID, WAREHOUSE_BY_CODE } from "@/lib/data/network"
import { momentAt, slowdownRate } from "@/lib/data/sim/timeline"
import { ix_ } from "@/lib/data/selectors/ops"
import { headingAt, pointAtTime, roadAt, routeLegs, type LegPath } from "./paths"

export interface VehiclePos {
  id: string
  lngLat: LngLat
  heading: number
  speedKmh: number
  road: string
  moving: boolean
  route: Route | null
  leg: number
  at: { p: LngLat; i: number } | null
  legs: LegPath[] | null
}

const PARK_RADIUS = 0.0009

function parked(home: LngLat, index: number, total: number): LngLat {
  const a = (index / Math.max(1, total)) * Math.PI * 2
  return [home[0] + Math.cos(a) * PARK_RADIUS * 1.3, home[1] + Math.sin(a) * PARK_RADIUS]
}

export function vehiclePositions(db: DB, t: number): Map<string, VehiclePos> {
  const ix = ix_(db, t)
  const out = new Map<string, VehiclePos>()
  const byHome = new Map<string, Vehicle[]>()
  for (const v of db.vehicles) byHome.set(v.home, [...(byHome.get(v.home) ?? []), v])
  for (const v of db.vehicles) {
    const home = WAREHOUSE_BY_CODE.get(v.home)!.lngLat
    const siblings = byHome.get(v.home)!
    const r = ix.todayRouteByVehicle.get(v.id) ?? null
    const rest: VehiclePos = { id: v.id, lngLat: parked(home, siblings.indexOf(v), siblings.length), heading: 0, speedKmh: 0, road: "", moving: false, route: r, leg: 0, at: null, legs: null }
    if (!r || r.status === "cancelled" || r.status === "draft") {
      out.set(v.id, rest)
      continue
    }
    const legs = routeLegs(db, r)
    const m = momentAt(r, ix.timeline(r), t)
    if (m.phase === "before" || m.phase === "done") {
      out.set(v.id, { ...rest, legs, leg: m.phase === "done" ? legs.length - 1 : 0, at: m.phase === "done" ? { p: legs[legs.length - 1]?.pts.at(-1) ?? home, i: (legs[legs.length - 1]?.pts.length ?? 1) - 1 } : null })
      continue
    }
    if (m.phase === "dwell" || m.phase === "break") {
      const leg = legs[m.leg]
      const p = leg?.pts[leg.pts.length - 1] ?? SITE_BY_ID.get(r.stops[m.stop]?.site ?? "")?.lngLat ?? home
      out.set(v.id, { id: v.id, lngLat: p, heading: leg ? headingAt(leg, leg.pts.length - 2) : 0, speedKmh: 0, road: leg ? roadAt(leg, leg.pts.length - 1) : "", moving: false, route: r, leg: m.leg, at: leg ? { p, i: leg.pts.length - 1 } : null, legs })
      continue
    }
    const leg = legs[m.leg]
    if (!leg) {
      out.set(v.id, rest)
      continue
    }
    const at = pointAtTime(leg, m.legT)
    // Speed from the time profile around this vertex, slowed by any congestion in progress.
    // Average over a few vertices either side so short segments don't read as a standstill.
    const i = at.i
    const a = Math.max(0, i - 3)
    const b = Math.min(leg.d.length - 1, i + 4)
    const dd = leg.d[b] - leg.d[a]
    const dt = leg.t[b] - leg.t[a]
    const seg = r.stops[m.leg]
    const planned = seg ? seg.plannedAt - (m.leg === 0 ? r.departAt : r.stops[m.leg - 1].plannedAt + r.stops[m.leg - 1].serviceMin * 60_000) : 1
    const stretch = leg.estimated ? 1 : Math.max(1, planned / 1000 / leg.total)
    const base = dt > 0 ? (dd / dt) * 3.6 / stretch : 0
    const speed = base * (1 - slowdownRate(r.delays, t))
    out.set(v.id, { id: v.id, lngLat: at.p, heading: headingAt(leg, i), speedKmh: Math.max(0, speed), road: roadAt(leg, i), moving: true, route: r, leg: m.leg, at, legs })
  }
  return out
}
