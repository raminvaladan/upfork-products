import { existsSync } from "node:fs"
import { readFile } from "node:fs/promises"
import path from "node:path"
import { parseArgs } from "node:util"

import sharp, { type OverlayOptions } from "sharp"

import { CACHE, ROOT, exists, write } from "./lib/net"
import { SLOTS } from "./manifest"
import { candidateFile, thumbFile } from "./lib/paths"
import type { Candidate } from "./providers/types"

/**
 * `pnpm images:sheets [--only prefix] [--from 1] [--rows 5]` : candidate sheets, one row per slot, six pictures per row,
 * numbered, so a choice is "slot 3". Files: .cache/contact-sheets/pick-NNN.jpg
 * `pnpm images:sheets --built [--only prefix | --ids a,b,c] [--name prefix]` : the finished files from public/images, 4 × 3 per sheet, for the last look.
 */
const { values } = parseArgs({ options: { only: { type: "string" }, from: { type: "string" }, rows: { type: "string" }, built: { type: "boolean" }, name: { type: "string" }, ids: { type: "string" } } })
const only = values.only?.split(",")
const exact = values.ids?.split(",")
const slots = SLOTS.filter((slot) => (exact ? exact.includes(slot.id) : !only || only.some((prefix) => slot.id.startsWith(prefix))))
const OUT = path.join(CACHE, "..", "contact-sheets")

const esc = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
const label = (x: number, y: number, text: string, size = 11, fill = "#fff", weight = "normal") =>
  `<text x="${x}" y="${y}" font-family="Arial, Helvetica, sans-serif" font-size="${size}" font-weight="${weight}" fill="${fill}">${esc(text)}</text>`

async function pickSheets() {
  const COLS = 6
  const W = 250
  const H = 167
  const ROW = 18 + H + 14
  const rows = Number(values.rows ?? 5)
  const from = Number(values.from ?? 1) - 1
  const withCandidates: { id: string; list: Candidate[] }[] = []
  for (const slot of slots) {
    const file = candidateFile(slot.id)
    const list = (await exists(file)) ? (JSON.parse(await readFile(file, "utf8")) as { candidates: Candidate[] }).candidates : []
    withCandidates.push({ id: slot.id, list })
  }
  const names: string[] = []
  for (let start = 0; start < withCandidates.length; start += rows) {
    const group = withCandidates.slice(start, start + rows)
    const height = group.length * ROW
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${COLS * W}" height="${height}">`
    const composites: OverlayOptions[] = []
    for (const [r, { id, list }] of group.entries()) {
      const top = r * ROW
      svg += label(4, top + 13, `${id}   (${list.length} candidates, from ${from + 1})`, 13, "#ffd27a", "bold")
      for (let c = 0; c < COLS; c++) {
        const candidate = list[from + c]
        if (!candidate) continue
        const x = c * W
        const y = top + 18
        const file = thumbFile(candidate)
        if (await exists(file)) {
          try {
            const buffer = await sharp(file).resize(W - 4, H - 2, { fit: "inside", background: "#1b1b1b" }).toBuffer()
            composites.push({ input: buffer, left: x + 2, top: y })
          } catch {
            svg += label(x + 8, y + 40, "unreadable thumb", 11, "#f88")
          }
        } else {
          svg += label(x + 8, y + 40, "no thumb yet", 11, "#f88")
        }
        const marks = `${candidate.assessed.includes("featured") ? "F" : ""}${candidate.assessed.includes("quality") ? "Q" : ""}`
        svg += `<rect x="${x + 2}" y="${y}" width="${marks ? 40 : 22}" height="18" fill="#000" fill-opacity="0.75"/>` + label(x + 6, y + 13, `${from + c + 1}${marks ? ` ${marks}` : ""}`, 13, "#fff", "bold")
        svg += label(x + 3, y + H + 11, `${candidate.title.slice(0, 44)}  ${candidate.width}`, 9.5, "#bbb")
      }
    }
    svg += "</svg>"
    const overlay = Buffer.from(svg)
    const name = `${values.name ?? "pick"}-${String(Math.floor(start / rows) + 1).padStart(3, "0")}-${group[0].id}.jpg`
    await write(path.join(OUT, name), await sharp({ create: { width: COLS * W, height: group.length * ROW, channels: 3, background: "#1b1b1b" } }).composite([...composites, { input: overlay }]).jpeg({ quality: 88 }).toBuffer())
    names.push(name)
  }
  console.log(`${names.length} sheets in ${OUT}`)
  for (const name of names) console.log(name)
}

async function builtSheets() {
  const COLS = 4
  const W = 360
  const H = 240
  const ROW = H + 20
  const per = COLS * 3
  const fileOf = (slot: (typeof SLOTS)[number]) => path.join(ROOT, "public/images", slot.category, `${slot.id}.webp`)
  const built = slots.filter((slot) => existsSync(fileOf(slot)))
  const ids = built.map((slot) => slot.id)
  const names: string[] = []
  for (let start = 0; start < ids.length; start += per) {
    const group = ids.slice(start, start + per)
    const rows = Math.ceil(group.length / COLS)
    let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${COLS * W}" height="${rows * ROW}">`
    const composites: OverlayOptions[] = []
    for (const [i, id] of group.entries()) {
      const x = (i % COLS) * W
      const y = Math.floor(i / COLS) * ROW
      const buffer = await sharp(fileOf(built[start + i])).resize(W - 4, H - 2, { fit: "cover" }).toBuffer()
      composites.push({ input: buffer, left: x + 2, top: y })
      svg += `<rect x="${x + 2}" y="${y}" width="${id.length * 6.4 + 8}" height="16" fill="#000" fill-opacity="0.7"/>` + label(x + 5, y + 12, id, 11, "#fff", "bold")
    }
    svg += "</svg>"
    const overlay = Buffer.from(svg)
    const name = `${values.name ?? "built"}-${String(Math.floor(start / per) + 1).padStart(3, "0")}-${group[0]}.jpg`
    await write(path.join(OUT, name), await sharp({ create: { width: COLS * W, height: rows * ROW, channels: 3, background: "#1b1b1b" } }).composite([...composites, { input: overlay }]).jpeg({ quality: 88 }).toBuffer())
    names.push(name)
  }
  console.log(`${names.length} built sheets in ${OUT}`)
  for (const name of names) console.log(name)
}

void (values.built ? builtSheets() : pickSheets()).catch((error) => {
  console.error(error)
  process.exit(1)
})
