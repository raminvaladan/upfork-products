#!/usr/bin/env node
/**
 * Draws the two pattern textures into public/textures/ (pnpm textures:build). They are masks: only their shape counts,
 * the colour comes from the element's text colour, so every preset restyles them (src/styles/utilities.css).
 *
 * topo.svg: real contour lines, marched from a periodic height field, so the tile repeats without a seam.
 * girih.svg: an eight-pointed star-and-cross tile, the classic khatam geometry.
 */
import { mkdirSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const out = fileURLToPath(new URL("../public/textures/", import.meta.url))
mkdirSync(out, { recursive: true })

const SIZE = 900
const GRID = 110
const STEP = SIZE / GRID
const LEVELS = 9

// Integer frequencies keep the field periodic over the tile.
const waves = [
  [1, 1, 0.3, 1.0],
  [2, 1, 1.7, 0.72],
  [1, 2, 4.1, 0.66],
  [3, 2, 2.2, 0.38],
  [2, 3, 5.3, 0.34],
  [4, 1, 0.9, 0.2],
  [1, 4, 3.3, 0.18],
]
const TAU = Math.PI * 2
const height = (x, y) =>
  waves.reduce((sum, [fx, fy, phase, amp]) => sum + amp * Math.sin((TAU * (fx * x + fy * y)) / SIZE + phase), 0)

const field = []
for (let j = 0; j <= GRID; j++) {
  const row = []
  for (let i = 0; i <= GRID; i++) row.push(height(i * STEP, j * STEP))
  field.push(row)
}
const values = field.flat()
const min = Math.min(...values)
const max = Math.max(...values)

const key = (p) => `${p[0].toFixed(2)},${p[1].toFixed(2)}`
function march(level) {
  const segments = []
  const lerp = (a, b) => (level - a) / (b - a)
  for (let j = 0; j < GRID; j++) {
    for (let i = 0; i < GRID; i++) {
      const [a, b, c, d] = [field[j][i], field[j][i + 1], field[j + 1][i + 1], field[j + 1][i]]
      const x = i * STEP
      const y = j * STEP
      const top = [x + lerp(a, b) * STEP, y]
      const right = [x + STEP, y + lerp(b, c) * STEP]
      const bottom = [x + lerp(d, c) * STEP, y + STEP]
      const left = [x, y + lerp(a, d) * STEP]
      const code = (a > level ? 8 : 0) | (b > level ? 4 : 0) | (c > level ? 2 : 0) | (d > level ? 1 : 0)
      const cases = {
        1: [[left, bottom]],
        2: [[bottom, right]],
        3: [[left, right]],
        4: [[top, right]],
        5: [
          [left, top],
          [bottom, right],
        ],
        6: [[top, bottom]],
        7: [[left, top]],
        8: [[left, top]],
        9: [[top, bottom]],
        10: [
          [left, bottom],
          [top, right],
        ],
        11: [[top, right]],
        12: [[left, right]],
        13: [[bottom, right]],
        14: [[left, bottom]],
      }
      for (const segment of cases[code] ?? []) segments.push(segment)
    }
  }
  return segments
}

/** Joins segments that share an end into polylines. */
function stitch(segments) {
  const ends = new Map()
  const add = (k, i) => ends.set(k, [...(ends.get(k) ?? []), i])
  segments.forEach(([a, b], i) => {
    add(key(a), i)
    add(key(b), i)
  })
  const used = new Set()
  const lines = []
  const walk = (start, from) => {
    const line = [start]
    let at = from
    for (;;) {
      line.push(at)
      const next = (ends.get(key(at)) ?? []).find((i) => !used.has(i))
      if (next === undefined) return line
      used.add(next)
      const [a, b] = segments[next]
      at = key(a) === key(at) ? b : a
    }
  }
  segments.forEach(([a, b], i) => {
    if (used.has(i)) return
    used.add(i)
    const forward = walk(a, b)
    const back = walk(a, a).slice(2).reverse()
    lines.push([...back, ...forward])
  })
  return lines
}

const round = (v) => Math.round(v * 10) / 10
function smooth(line) {
  if (line.length < 3) return ""
  // Thin, then a quadratic through the midpoints: contours read as drawn lines rather than a grid's staircase.
  const pts = line.filter((_, i) => i % 2 === 0 || i === line.length - 1)
  let d = `M${round(pts[0][0])} ${round(pts[0][1])}`
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2
    const my = (pts[i][1] + pts[i + 1][1]) / 2
    d += `Q${round(pts[i][0])} ${round(pts[i][1])} ${round(mx)} ${round(my)}`
  }
  const last = pts[pts.length - 1]
  return `${d}L${round(last[0])} ${round(last[1])}`
}

const paths = []
for (let n = 1; n <= LEVELS; n++) {
  const level = min + ((max - min) * n) / (LEVELS + 1)
  for (const line of stitch(march(level))) {
    const d = smooth(line)
    if (d) paths.push(d)
  }
}
const topo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}" width="${SIZE}" height="${SIZE}"><path d="${paths.join("")}" fill="none" stroke="black" stroke-width="1.1" stroke-linejoin="round"/></svg>\n`
writeFileSync(`${out}topo.svg`, topo)
console.log(`topo.svg: ${paths.length} contour lines, ${(topo.length / 1024).toFixed(1)} KB`)

const TILE = 96
const center = TILE / 2
const OUTER = center
const INNER = OUTER * (Math.SQRT2 / 2) * (1 / Math.cos(Math.PI / 8))
const polar = (radius, turn) => {
  const angle = (turn * Math.PI) / 8
  return [center + radius * Math.cos(angle), center + radius * Math.sin(angle)]
}
const star = (scale) => Array.from({ length: 16 }, (_, i) => polar((i % 2 === 0 ? OUTER : INNER) * scale, i))
const poly = (points) => `M${points.map((p) => `${round(p[0])} ${round(p[1])}`).join("L")}Z`
const outer = star(1)
const inner = star(0.5)
// The strapwork: each inner point of the big star runs to the matching tip of the small one.
const straps = outer
  .map((p, i) =>
    i % 2 === 1 ? `M${round(p[0])} ${round(p[1])}L${round(inner[i - 1][0])} ${round(inner[i - 1][1])}` : "",
  )
  .join("")
const girih = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${TILE} ${TILE}" width="${TILE}" height="${TILE}"><path d="${poly(outer)}${poly(inner)}${straps}" fill="none" stroke="black" stroke-width="1" stroke-linejoin="round"/></svg>\n`
writeFileSync(`${out}girih.svg`, girih)
console.log(`girih.svg: ${(girih.length / 1024).toFixed(1)} KB`)
