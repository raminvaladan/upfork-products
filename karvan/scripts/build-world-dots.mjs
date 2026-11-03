#!/usr/bin/env node
/**
 * Writes public/textures/world-dots.svg, the land as a grid of dots on a 2:1 map: the explorer's still map (§8.1 row 4). The land comes from the same texture cobe draws the globe with
 * (cobe is MIT, its map from Wikipedia's "World map blank without borders"), so the still map and the globe agree. Run it only if cobe changes; the result is committed.
 *
 *   node scripts/build-world-dots.mjs
 */
import { readFileSync, writeFileSync } from "node:fs"
import sharp from "sharp"

const source = readFileSync("node_modules/cobe/dist/index.esm.js", "utf8")
const match = source.match(/data:image\/png;base64,([A-Za-z0-9+/=]+)/)
if (!match) throw new Error("cobe's texture wasn't in its bundle")
const { data, info } = await sharp(Buffer.from(match[1], "base64")).greyscale().raw().toBuffer({ resolveWithObject: true })

const COLUMNS = 128
const ROWS = 64
const land = (u, v) => {
  const x = Math.min(info.width - 1, Math.floor(u * info.width))
  const y = Math.min(info.height - 1, Math.floor(v * info.height))
  return data[y * info.width * info.channels + x * info.channels] > 96
}
let path = ""
let dots = 0
for (let row = 0; row < ROWS; row++) {
  // Staggered rows, like a screen's halftone: a straight grid shows moire when the mask is scaled.
  for (let column = 0; column < COLUMNS; column++) {
    const u = (column + (row % 2 === 0 ? 0.25 : 0.75)) / COLUMNS
    const v = (row + 0.5) / ROWS
    if (land(u, v)) {
      path += `M${(u * 720).toFixed(1).replace(/\.0$/, "")} ${(v * 360).toFixed(1).replace(/\.0$/, "")}h0`
      dots += 1
    }
  }
}
writeFileSync("public/textures/world-dots.svg", `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 360"><path d="${path}" stroke="#000" stroke-width="3.2" stroke-linecap="round" fill="none"/></svg>\n`)
console.log(`${dots} dots, texture ${info.width} x ${info.height}, ${readFileSync("public/textures/world-dots.svg").length} bytes`)
