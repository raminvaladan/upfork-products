"use client"

import { useEffect, useState } from "react"
import type { GeometryFile } from "@/lib/data/geometry-types"
import { geometryReady, loadGeometry } from "./paths"
import { decodePolyline } from "@/lib/geo/geo"
import type { LngLat, WarehouseCode } from "@/lib/data/network"
import { SITE_BY_ID, WAREHOUSE_BY_CODE } from "@/lib/data/network"
import { estimatedPath, ROAD_FACTOR, distance } from "@/lib/geo/geo"

/** The committed road geometry, loaded lazily (null until it arrives). */
export function useGeometry(): GeometryFile | null {
  const [g, setG] = useState<GeometryFile | null>(geometryReady())
  useEffect(() => {
    if (!g) loadGeometry().then(setG)
  }, [g])
  return g
}

/** Warehouse → site road path, its length and drive time; estimated when no geometry exists. */
export function pairPath(g: GeometryFile | null, wh: WarehouseCode, site: string) {
  const a = WAREHOUSE_BY_CODE.get(wh)!.lngLat
  const b = SITE_BY_ID.get(site)?.lngLat ?? a
  const leg = g?.pairs[`${wh}>${site}`]
  if (leg) {
    const roads = [...new Set(leg.s.map((s) => s[2]).filter((r) => /I-\d|Expressway|Parkway|Turnpike|Bridge|Tunnel/.test(r)))]
    return { coords: decodePolyline(leg.p) as LngLat[], meters: leg.d, seconds: leg.t * 1.45, estimated: false, roads }
  }
  const meters = distance(a, b) * ROAD_FACTOR
  return { coords: estimatedPath(a, b), meters, seconds: (meters / 6.5) * 1.2, estimated: true, roads: [] as string[] }
}

/** Crossing estimate for the toll line on order and route pages (bridges and tunnels into Manhattan or NJ). */
export function tollEstimate(roads: string[]): number {
  let t = 0
  for (const r of roads) {
    if (/Lincoln Tunnel|Holland Tunnel|George Washington Bridge|Goethals|Bayonne Bridge|Outerbridge/.test(r)) t += 17.63
    else if (/Verrazzano|Robert F\. Kennedy|Throgs Neck|Bronx-Whitestone|Queens-Midtown|Hugh L\. Carey/.test(r)) t += 11.19
  }
  return Math.round(t * 100) / 100
}
