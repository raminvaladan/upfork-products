#!/usr/bin/env node
/**
 * The travel map's countries (P6a, §9.1): `public/maps/world.json`, from Natural Earth's 1:110m countries as the `world-atlas` package
 * ships them (public domain data; ISC package, © Michael Bostock). Run it with the path to that file:
 *
 *   node scripts/build-world-map.mjs <path to world-atlas/countries-110m.json>
 *
 * It decodes the TopoJSON, projects it plate carrée from 84°N to 58°S (Antarctica is left out: no tour goes there and it would take a
 * fifth of the height), and writes one path for all land plus one path for each country a Karvan destination is in, keyed by its
 * alpha-2 code. A map keeps north up and east to the right in any language, so it's drawn left to right on a Persian page too.
 */
import { readFileSync, writeFileSync, mkdirSync } from "node:fs"
import { dirname } from "node:path"
import { fileURLToPath } from "node:url"

const source = process.argv[2]
if (!source) {
  console.error("usage: node scripts/build-world-map.mjs <countries-110m.json>")
  process.exit(1)
}

/** The destinations' countries (src/lib/mock/content), by ISO 3166 numeric. The Maldives are too small for this scale: the map draws a dot there. */
const COUNTRIES = { jp: "392", id: "360", vn: "704", in: "356", gr: "300", it: "380", fr: "250", ch: "756", is: "352", no: "578", tr: "792", ir: "364", ae: "784", jo: "400", ma: "504", eg: "818", ke: "404", za: "710", tz: "834", pe: "604", cl: "152", us: "840", ca: "124", nz: "554", au: "036" }

const W = 1000
const NORTH = 84
const SOUTH = -58
const K = W / 360
const H = Math.round((NORTH - SOUTH) * K * 10) / 10

const topo = JSON.parse(readFileSync(source, "utf8"))
const [sx, sy] = topo.transform.scale
const [tx, ty] = topo.transform.translate

const arcs = topo.arcs.map((arc) => {
  let x = 0
  let y = 0
  return arc.map(([dx, dy]) => {
    x += dx
    y += dy
    return [x * sx + tx, y * sy + ty]
  })
})

const project = ([lon, lat]) => [(lon + 180) * K, (NORTH - Math.max(SOUTH, Math.min(NORTH, lat))) * K]

/** A ring that crosses the antimeridian (Russia's far east, Fiji) is unwrapped past 180°, off the right edge, instead of drawing a line across the world. */
function ring(indexes) {
  const points = []
  for (const index of indexes) {
    const arc = index >= 0 ? arcs[index] : [...arcs[~index]].reverse()
    points.push(...(points.length ? arc.slice(1) : arc))
  }
  const crosses = points.some(([lon], i) => i > 0 && Math.abs(lon - points[i - 1][0]) > 180)
  return points.map(([lon, lat]) => project([crosses && lon < 0 ? lon + 360 : lon, lat]))
}

/** A ring as a path: absolute first point, then relative steps of a tenth of a unit, dropping steps shorter than 0.5 units. */
function ringPath(points) {
  if (points.length < 3) return ""
  const round = (value) => Math.round(value * 10) / 10
  let [px, py] = [round(points[0][0]), round(points[0][1])]
  let d = `M${px} ${py}`
  let steps = 0
  for (const [x, y] of points.slice(1)) {
    const [rx, ry] = [round(x), round(y)]
    if (Math.hypot(rx - px, ry - py) < 0.5) continue
    d += `l${round(rx - px)} ${round(ry - py)}`
    px = rx
    py = ry
    steps += 1
  }
  return steps >= 2 ? `${d}z` : ""
}

function geometryPath(geometry) {
  const polygons = geometry.type === "Polygon" ? [geometry.arcs] : geometry.type === "MultiPolygon" ? geometry.arcs : []
  return polygons.flatMap((polygon) => polygon.map((indexes) => ringPath(ring(indexes)))).join("")
}

const geometries = topo.objects.countries.geometries.filter((geometry) => geometry.id !== "010")
const land = geometries.map(geometryPath).join("")
const countries = {}
for (const [code, numeric] of Object.entries(COUNTRIES)) {
  const geometry = geometries.find((item) => item.id === numeric)
  if (!geometry) throw new Error(`no country ${numeric} for ${code}`)
  countries[code] = geometryPath(geometry)
}

const out = fileURLToPath(new URL("../public/maps/world.json", import.meta.url))
mkdirSync(dirname(out), { recursive: true })
const body = JSON.stringify({ w: W, h: H, north: NORTH, south: SOUTH, land, countries })
writeFileSync(out, body)
console.log(`public/maps/world.json: ${body.length} bytes, ${Object.keys(countries).length} countries, viewBox 0 0 ${W} ${H}`)
