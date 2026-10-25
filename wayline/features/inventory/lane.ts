import type { GeometryFile } from "@/lib/data/geometry-types"
import { WAREHOUSE_BY_CODE, type LngLat, type WarehouseCode } from "@/lib/data/network"
import { bearing, cumulative, decodePolyline, distance, estimatedPath, lerp, ROAD_FACTOR } from "@/lib/geo/geo"
import { TRAFFIC_FACTOR } from "@/lib/data/seed/generate"

/** Road geometry for a warehouse-to-warehouse lane (committed), or an estimated arc when there is none. */
export function lanePath(geo: GeometryFile | null, from: WarehouseCode, to: WarehouseCode) {
  const leg = geo?.lanes[`${from}>${to}`]
  if (leg) return { coords: decodePolyline(leg.p) as LngLat[], meters: leg.d, seconds: leg.t * TRAFFIC_FACTOR.driving, estimated: false }
  const a = WAREHOUSE_BY_CODE.get(from)!.lngLat
  const b = WAREHOUSE_BY_CODE.get(to)!.lngLat
  const meters = distance(a, b) * ROAD_FACTOR
  return { coords: estimatedPath(a, b), meters, seconds: (meters / 6.5) * 1.2, estimated: true }
}

/** Splits a path at fraction `t` of its length: the travelled part, the rest, and the point and heading there. */
export function splitAt(coords: LngLat[], t: number) {
  const cum = cumulative(coords)
  const total = cum[cum.length - 1] || 1
  const target = total * Math.max(0, Math.min(1, t))
  let i = 1
  while (i < cum.length - 1 && cum[i] < target) i++
  const seg = cum[i] - cum[i - 1] || 1
  const p = lerp(coords[i - 1], coords[i], (target - cum[i - 1]) / seg)
  return { done: [...coords.slice(0, i), p], ahead: [p, ...coords.slice(i)], point: p, heading: bearing(coords[i - 1], coords[i]) }
}

