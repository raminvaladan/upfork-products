/**
 * Small geodesy helpers. Enough for this app (fleet within ~60 km), so no turf dependency: distances use the
 * haversine formula, paths are polylines of [lng, lat] pairs, and simplification works in a local metric plane.
 */
import type { LngLat } from "@/lib/data/network"

const R = 6371008.8
const rad = (d: number) => (d * Math.PI) / 180
const deg = (r: number) => (r * 180) / Math.PI

export function distance(a: LngLat, b: LngLat): number {
  const dLat = rad(b[1] - a[1])
  const dLng = rad(b[0] - a[0])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)))
}

/** Initial bearing from a to b in degrees, 0 = north, clockwise. */
export function bearing(a: LngLat, b: LngLat): number {
  const y = Math.sin(rad(b[0] - a[0])) * Math.cos(rad(b[1]))
  const x = Math.cos(rad(a[1])) * Math.sin(rad(b[1])) - Math.sin(rad(a[1])) * Math.cos(rad(b[1])) * Math.cos(rad(b[0] - a[0]))
  return (deg(Math.atan2(y, x)) + 360) % 360
}

export function lerp(a: LngLat, b: LngLat, t: number): LngLat {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
}

export function pathLength(path: LngLat[]): number {
  let d = 0
  for (let i = 1; i < path.length; i++) d += distance(path[i - 1], path[i])
  return d
}

export function cumulative(path: LngLat[]): number[] {
  const out = new Array<number>(path.length)
  out[0] = 0
  for (let i = 1; i < path.length; i++) out[i] = out[i - 1] + distance(path[i - 1], path[i])
  return out
}

export function bbox(points: LngLat[]): [LngLat, LngLat] {
  let w = Infinity, s = Infinity, e = -Infinity, n = -Infinity
  for (const [x, y] of points) {
    if (x < w) w = x
    if (x > e) e = x
    if (y < s) s = y
    if (y > n) n = y
  }
  return [[w, s], [e, n]]
}

/** Google polyline algorithm, precision 5 (≈1 m): compact enough for committed geometry files. */
export function encodePolyline(path: LngLat[], precision = 5): string {
  const f = 10 ** precision
  let out = ""
  let pLat = 0
  let pLng = 0
  const enc = (v: number) => {
    let n = v < 0 ? ~(v << 1) : v << 1
    while (n >= 0x20) {
      out += String.fromCharCode((0x20 | (n & 0x1f)) + 63)
      n >>= 5
    }
    out += String.fromCharCode(n + 63)
  }
  for (const [lng, lat] of path) {
    const la = Math.round(lat * f)
    const ln = Math.round(lng * f)
    enc(la - pLat)
    enc(ln - pLng)
    pLat = la
    pLng = ln
  }
  return out
}

export function decodePolyline(str: string, precision = 5): LngLat[] {
  const f = 10 ** precision
  const out: LngLat[] = []
  let i = 0
  let lat = 0
  let lng = 0
  const next = () => {
    let shift = 0
    let result = 0
    let b: number
    do {
      b = str.charCodeAt(i++) - 63
      result |= (b & 0x1f) << shift
      shift += 5
    } while (b >= 0x20)
    return result & 1 ? ~(result >> 1) : result >> 1
  }
  while (i < str.length) {
    lat += next()
    lng += next()
    out.push([lng / f, lat / f])
  }
  return out
}

/** Douglas–Peucker in a local equirectangular plane; `tolerance` in metres. Keeps both ends. */
export function simplify(path: LngLat[], tolerance: number): LngLat[] {
  if (path.length <= 2) return path.slice()
  const lat0 = rad(path[0][1])
  const kx = R * Math.cos(lat0) * (Math.PI / 180)
  const ky = R * (Math.PI / 180)
  const pts = path.map(([x, y]) => [x * kx, y * ky] as const)
  const keep = new Uint8Array(path.length)
  keep[0] = keep[path.length - 1] = 1
  const stack: Array<[number, number]> = [[0, path.length - 1]]
  const t2 = tolerance * tolerance
  while (stack.length) {
    const [a, b] = stack.pop()!
    const [ax, ay] = pts[a]
    const [bx, by] = pts[b]
    const dx = bx - ax
    const dy = by - ay
    const len2 = dx * dx + dy * dy
    let max = 0
    let idx = -1
    for (let i = a + 1; i < b; i++) {
      const [px, py] = pts[i]
      let t = len2 ? ((px - ax) * dx + (py - ay) * dy) / len2 : 0
      t = Math.max(0, Math.min(1, t))
      const ex = ax + t * dx - px
      const ey = ay + t * dy - py
      const d2 = ex * ex + ey * ey
      if (d2 > max) {
        max = d2
        idx = i
      }
    }
    if (idx !== -1 && max > t2) {
      keep[idx] = 1
      stack.push([a, idx], [idx, b])
    }
  }
  return path.filter((_, i) => keep[i])
}

/** A gentle curve between two points for routes that have no road geometry yet ("estimated"). */
export function estimatedPath(a: LngLat, b: LngLat, segments = 24): LngLat[] {
  const mid = lerp(a, b, 0.5)
  const d = [b[0] - a[0], b[1] - a[1]]
  const bend = 0.12
  const ctrl: LngLat = [mid[0] - d[1] * bend, mid[1] + d[0] * bend]
  const out: LngLat[] = []
  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const u = 1 - t
    out.push([u * u * a[0] + 2 * u * t * ctrl[0] + t * t * b[0], u * u * a[1] + 2 * u * t * ctrl[1] + t * t * b[1]])
  }
  return out
}

/** Road factor applied to straight-line distance for estimated legs. */
export const ROAD_FACTOR = 1.3
