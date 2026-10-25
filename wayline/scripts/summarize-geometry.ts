/**
 * Writes `data/legs.json`: per-leg distance, free-flow duration and the named highways on it (for anchoring the
 * story vehicle). The seed needs only this to plan today's routes; the full polylines in `data/geometry.json`
 * load lazily with the map. Run after generate-geometry.
 */
import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import type { GeometryFile, Leg } from "../lib/data/geometry-types"

const geo = JSON.parse(readFileSync(join(process.cwd(), "data", "geometry.json"), "utf8")) as GeometryFile
const MAJOR = /I-\d|Expressway|Parkway|Turnpike|Bridge|Tunnel|Highway/

function highways(leg: Leg): Array<[number, number, string]> {
  const out: Array<[number, number, string]> = []
  let t = 0
  for (const [, dur, road] of leg.s) {
    if (MAJOR.test(road)) out.push([Math.round(t), Math.round(dur), road])
    t += dur
  }
  return out
}

const out = {
  routes: Object.fromEntries(Object.entries(geo.routes).map(([k, r]) => [k, r.legs.map((l) => [l.d, l.t, highways(l)])])),
  pairs: Object.fromEntries(Object.entries(geo.pairs).map(([k, l]) => [k, [l.d, l.t]])),
  lanes: Object.fromEntries(Object.entries(geo.lanes).map(([k, l]) => [k, [l.d, l.t]])),
}
writeFileSync(join(process.cwd(), "data", "legs.json"), JSON.stringify(out))
console.log(`Wrote data/legs.json (${(JSON.stringify(out).length / 1024).toFixed(1)} KB)`)
