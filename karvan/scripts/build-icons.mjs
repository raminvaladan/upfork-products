#!/usr/bin/env node
/**
 * The favicon set, drawn from the same mark as src/components/brand/logo.tsx (pnpm icons:build; brief §2):
 * favicon.ico (16 + 32), icon.svg, apple-touch-icon, and any-purpose and maskable PWA icons at 192 and 512.
 * Raster icons can't read CSS, so these carry Firouzeh's colours as literals.
 */
import { mkdirSync, writeFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

import sharp from "sharp"

const icons = fileURLToPath(new URL("../public/icons/", import.meta.url))
const publicDir = fileURLToPath(new URL("../public/", import.meta.url))
mkdirSync(icons, { recursive: true })

const FIROUZEH = "#0B7A75"
const SAFFRON = "#F2A33A"
const PAPER = "#FBF8F3"

const stem = "M13 7.5V40.5"
const arm = "M13 26.5C20.5 25.5 28 20 33.6 12.2"
const leg = "M20.8 24.4C26.8 27.8 31.6 33.4 35 40.5"
const dot = { cx: 36.6, cy: 8.4, r: 4.6 }

/** At small sizes the dotted leg turns solid and the strokes grow, so the K stays a K. */
function mark({ solidLeg, weight }) {
  const dash = solidLeg ? "" : 'stroke-dasharray="0.1 8.2"'
  return `<g fill="none" stroke="${PAPER}" stroke-linecap="round" stroke-width="${weight}">
    <path d="${stem}"/><path d="${arm}"/><path d="${leg}" ${dash}/>
  </g><circle cx="${dot.cx}" cy="${dot.cy}" r="${dot.r + (solidLeg ? 0.6 : 0)}" fill="${SAFFRON}"/>`
}

/** The mark on a tile. `inset` is the share of the tile the mark may fill; a maskable icon keeps it inside the 80% safe zone. */
function tile({ inset, radius, solidLeg, weight }) {
  const scale = (48 * inset) / 48
  const offset = (48 - 48 * scale) / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="512" height="512">
  <rect width="48" height="48" rx="${radius}" fill="${FIROUZEH}"/>
  <g transform="translate(${offset} ${offset}) scale(${scale})">${mark({ solidLeg, weight })}</g>
</svg>`
}

const png = (svg, size) => sharp(Buffer.from(svg)).resize(size, size).png({ compressionLevel: 9 }).toBuffer()

const small = tile({ inset: 0.86, radius: 10.5, solidLeg: true, weight: 6.4 })
const regular = tile({ inset: 0.74, radius: 11, solidLeg: false, weight: 5.4 })
const maskable = tile({ inset: 0.56, radius: 0, solidLeg: false, weight: 5.4 })
const apple = tile({ inset: 0.68, radius: 0, solidLeg: false, weight: 5.4 })

writeFileSync(`${icons}icon.svg`, small)
writeFileSync(`${icons}apple-touch-icon.png`, await png(apple, 180))
writeFileSync(`${icons}icon-192.png`, await png(regular, 192))
writeFileSync(`${icons}icon-512.png`, await png(regular, 512))
writeFileSync(`${icons}icon-maskable-192.png`, await png(maskable, 192))
writeFileSync(`${icons}icon-maskable-512.png`, await png(maskable, 512))

// .ico: a small directory in front of PNG payloads, which every current browser reads.
const entries = await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png(small, size) })))
const header = Buffer.alloc(6 + 16 * entries.length)
header.writeUInt16LE(0, 0)
header.writeUInt16LE(1, 2)
header.writeUInt16LE(entries.length, 4)
let offset = header.length
entries.forEach(({ size, data }, index) => {
  const at = 6 + 16 * index
  header.writeUInt8(size, at)
  header.writeUInt8(size, at + 1)
  header.writeUInt16LE(1, at + 4)
  header.writeUInt16LE(32, at + 6)
  header.writeUInt32LE(data.length, at + 8)
  header.writeUInt32LE(offset, at + 12)
  offset += data.length
})
writeFileSync(`${publicDir}favicon.ico`, Buffer.concat([header, ...entries.map((entry) => entry.data)]))
console.log("Icons written: favicon.ico, icons/icon.svg, apple-touch-icon, icon-192/512, icon-maskable-192/512.")
