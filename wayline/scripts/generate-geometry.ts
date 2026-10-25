/**
 * Precomputes road-snapped geometry for every route leg the demo needs and writes `data/geometry.json`.
 * Runs at development time only (`npm run geometry`); the app never calls a routing service at runtime.
 *
 * Uses the public OSRM demo servers responsibly: one request at a time, ~1.1 s apart, results cached in
 * `.cache/osrm/` so re-running only fetches what changed. Self-hosted OSRM works too: set OSRM_DRIVING / OSRM_BIKE.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs"
import { createHash } from "node:crypto"
import { join } from "node:path"
import {
  DELIVERY_SITES,
  ROUTE_TEMPLATES,
  SITE_BY_ID,
  WAREHOUSE_BY_CODE,
  WAREHOUSE_SITES,
  requiredPairs,
  type LngLat,
  type Profile,
} from "../lib/data/network"
import { encodePolyline, simplify } from "../lib/geo/geo"
import type { GeometryFile, Leg } from "../lib/data/geometry-types"

const SERVERS: Record<Profile, string> = {
  driving: process.env.OSRM_DRIVING ?? "https://router.project-osrm.org/route/v1/driving",
  bike: process.env.OSRM_BIKE ?? "https://routing.openstreetmap.de/routed-bike/route/v1/driving",
}
const CACHE = join(process.cwd(), ".cache", "osrm")
mkdirSync(CACHE, { recursive: true })

type OsrmStep = { geometry: string; duration: number; distance: number; name: string; ref?: string }
type OsrmLeg = { steps: OsrmStep[]; duration: number; distance: number }
type OsrmResponse = { code: string; routes: Array<{ legs: OsrmLeg[] }>; waypoints: Array<{ location: LngLat }> }

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
let last = 0

async function route(profile: Profile, coords: LngLat[]): Promise<OsrmResponse> {
  const path = coords.map((c) => `${c[0].toFixed(5)},${c[1].toFixed(5)}`).join(";")
  const url = `${SERVERS[profile]}/${path}?overview=false&steps=true&geometries=polyline6`
  const file = join(CACHE, createHash("sha1").update(url).digest("hex") + ".json")
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"))
  for (let attempt = 0; attempt < 5; attempt++) {
    const wait = 1100 - (Date.now() - last)
    if (wait > 0) await sleep(wait)
    last = Date.now()
    try {
      const res = await fetch(url, { headers: { "User-Agent": "wayline-template-geometry/1.0 (dev-time precompute)" } })
      if (res.ok) {
        const json = (await res.json()) as OsrmResponse
        if (json.code === "Ok") {
          writeFileSync(file, JSON.stringify(json))
          return json
        }
      }
      console.warn(`  retry ${attempt + 1}: HTTP ${res.status}`)
    } catch (e) {
      console.warn(`  retry ${attempt + 1}: ${(e as Error).message}`)
    }
    await sleep(2500 * (attempt + 1))
  }
  throw new Error(`OSRM failed for ${url}`)
}

function decode6(str: string): LngLat[] {
  const out: LngLat[] = []
  let i = 0, lat = 0, lng = 0
  const next = () => {
    let shift = 0, result = 0, b: number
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
    out.push([lng / 1e6, lat / 1e6])
  }
  return out
}

/** One OSRM leg → our compact leg: simplified path plus step breakpoints (vertex index, duration, road). */
function toLeg(leg: OsrmLeg): Leg {
  const path: LngLat[] = []
  const steps: Leg["s"] = []
  for (const step of leg.steps) {
    if (step.distance < 1 && step.duration < 1) continue
    const pts = simplify(decode6(step.geometry), 3.5)
    const start = path.length ? path.length - 1 : 0
    if (path.length) pts.shift()
    path.push(...pts)
    const road = [step.ref?.replace(/\s+/g, "-"), step.name].filter(Boolean).join(" · ")
    const prev = steps[steps.length - 1]
    // Merge consecutive steps on the same road so the breakpoint list stays short.
    if (prev && prev[2] === road) prev[1] = Math.round((prev[1] + step.duration) * 10) / 10
    else steps.push([start, Math.round(step.duration * 10) / 10, road])
  }
  return { p: encodePolyline(path), d: Math.round(leg.distance), t: Math.round(leg.duration), s: steps }
}

async function main() {
  const out: GeometryFile = { generatedAt: new Date().toISOString().slice(0, 10), routes: {}, pairs: {}, lanes: {} }

  console.log(`Routes: ${ROUTE_TEMPLATES.length}`)
  for (const r of ROUTE_TEMPLATES) {
    const base = WAREHOUSE_BY_CODE.get(r.wh)!.lngLat
    const coords: LngLat[] = [base, ...r.stops.map((s) => SITE_BY_ID.get(s)!.lngLat)]
    if (r.returnToBase) coords.push(base)
    const res = await route(r.profile, coords)
    out.routes[r.key] = {
      profile: r.profile,
      waypoints: res.waypoints.map((w) => [Math.round(w.location[0] * 1e5) / 1e5, Math.round(w.location[1] * 1e5) / 1e5]),
      legs: res.routes[0].legs.map(toLeg),
    }
    process.stdout.write(`  ${r.key} ${r.vehicle} ✓\n`)
  }

  const pairs = requiredPairs()
  console.log(`Warehouse → site pairs: ${pairs.length}`)
  for (const { wh, site } of pairs) {
    const res = await route("driving", [WAREHOUSE_BY_CODE.get(wh)!.lngLat, SITE_BY_ID.get(site)!.lngLat])
    out.pairs[`${wh}>${site}`] = { ...toLeg(res.routes[0].legs[0]), end: res.waypoints[1].location.map((v) => Math.round(v * 1e5) / 1e5) as LngLat }
  }

  console.log("Lanes between warehouses")
  for (const a of WAREHOUSE_SITES)
    for (const b of WAREHOUSE_SITES) {
      if (a.code === b.code) continue
      const res = await route("driving", [a.lngLat, b.lngLat])
      out.lanes[`${a.code}>${b.code}`] = toLeg(res.routes[0].legs[0])
    }

  mkdirSync(join(process.cwd(), "data"), { recursive: true })
  const file = join(process.cwd(), "data", "geometry.json")
  writeFileSync(file, JSON.stringify(out))
  console.log(`Wrote ${file} (${(JSON.stringify(out).length / 1024).toFixed(0)} KB, ${DELIVERY_SITES.length} sites)`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
