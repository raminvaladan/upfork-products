import type { LngLat, Profile } from "./network"

/**
 * One road leg. `p` is an encoded polyline (precision 5); `s` lists step breakpoints as
 * [first vertex index, step duration in seconds, road label]; `d`/`t` are total metres/seconds (free flow).
 */
export interface Leg {
  p: string
  d: number
  t: number
  s: Array<[number, number, string]>
}

export interface RouteGeometry {
  profile: Profile
  /** Snapped positions of base, stops… (and base again when the route returns). */
  waypoints: LngLat[]
  legs: Leg[]
}

export interface GeometryFile {
  generatedAt: string
  routes: Record<string, RouteGeometry>
  /** `${warehouse}>${siteId}` → leg, with the snapped site position. */
  pairs: Record<string, Leg & { end: LngLat }>
  /** `${from}>${to}` warehouse lanes, used by stock transfers. */
  lanes: Record<string, Leg>
}
