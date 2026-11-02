import { existsSync } from "node:fs"
import { mkdir, readFile, readdir, rm, stat } from "node:fs/promises"
import path from "node:path"
import { parseArgs } from "node:util"

import sharp from "sharp"

import { ROOT, exists, write } from "./lib/net"
import { readLock, type LockEntry } from "./lib/lock"
import { fullFile, fullWidthFor } from "./lib/paths"
import { creditsMarkdown, creditsData } from "./credits"
import { SLOTS } from "./manifest"

/**
 * `pnpm images:build [--quality 76] [--budget 56]` turns the chosen pictures in the cache into what ships:
 *
 *   public/images/<category>/<id>.webp   one stored format (docs/PHASES.md, P2b rules): next/image serves AVIF at runtime
 *   src/lib/mock/image-meta.json         alt in both languages and the credit key, for the server only
 *   src/lib/mock/image-lite.json         what a client component may carry: size, dominant colour, blur grid, focal point
 *   src/lib/mock/credits.json, docs/CREDITS.md
 *
 * The quality drops by 4 until the folder fits the budget (MB). `--meta-only` rewrites the three JSON files and CREDITS.md from the
 * pictures already in public/images, without encoding anything again.
 */
const { values } = parseArgs({ options: { quality: { type: "string" }, budget: { type: "string" }, only: { type: "string" }, "meta-only": { type: "boolean" } } })
const budgetMb = Number(values.budget ?? 58)

const GRID = [4, 3] as const

type Built = { slot: (typeof SLOTS)[number]; entry: LockEntry; bytes: number; width: number; height: number; dominant: string; blur: string }

const hex2 = (n: number) => n.toString(16).padStart(2, "0")
/** The blur grid keeps four bits a channel: three hex digits a cell, 36 characters a picture. */
const hex1 = (n: number) => Math.min(15, Math.round(n / 17)).toString(16)

/** The mean colour is the box's colour before the picture arrives: sharp's `stats().dominant` is a coarse histogram bin and answered #080808 for 38 of 284 (docs/LESSONS.md P2b.9). */
async function buildOne(slot: (typeof SLOTS)[number], entry: LockEntry, quality: number): Promise<Built> {
  if (values["meta-only"]) return describe(slot, entry, await readFile(path.join(ROOT, "public/images", slot.category, `${slot.id}.webp`)))
  const source = fullFile({ provider: entry.provider, id: entry.source }, fullWidthFor(slot, entry.crop))
  if (!(await exists(source))) throw new Error(`${slot.id}: ${path.relative(ROOT, source)} is not downloaded yet (pnpm images:fetch full)`)
  const meta = await sharp(source).metadata()
  const swap = (meta.orientation ?? 1) >= 5
  const sw = swap ? meta.height! : meta.width!
  const sh = swap ? meta.width! : meta.height!
  let pipeline = sharp(source, { failOn: "none" }).rotate()
  if (entry.crop) {
    const [l, t, w, h] = entry.crop
    pipeline = pipeline.extract({ left: Math.round(l * sw), top: Math.round(t * sh), width: Math.max(1, Math.round(w * sw)), height: Math.max(1, Math.round(h * sh)) })
  }
  const out = await pipeline
    .resize({ width: slot.maxWidth, withoutEnlargement: true, kernel: "lanczos3" })
    .webp({ quality, effort: 5, smartSubsample: true })
    .toBuffer({ resolveWithObject: true })
  const file = path.join(ROOT, "public/images", slot.category, `${slot.id}.webp`)
  await write(file, out.data)
  return describe(slot, entry, out.data)
}

async function describe(slot: (typeof SLOTS)[number], entry: LockEntry, data: Buffer): Promise<Built> {
  const info = await sharp(data).metadata()
  const grid = await sharp(data).resize(GRID[0], GRID[1], { fit: "fill", kernel: "lanczos3" }).removeAlpha().raw().toBuffer()
  let blur = ""
  for (const value of grid) blur += hex1(value)
  const mean = await sharp(data).resize(1, 1, { fit: "fill", kernel: "cubic" }).removeAlpha().raw().toBuffer()
  return { slot, entry, bytes: data.length, width: info.width!, height: info.height!, dominant: `${hex2(mean[0])}${hex2(mean[1])}${hex2(mean[2])}`, blur }
}

async function main() {
  const lock = await readLock()
  const only = values.only?.split(",")
  const slots = SLOTS.filter((slot) => lock[slot.id] && (!only || only.some((prefix) => slot.id.startsWith(prefix)))).filter((slot) => !only || existsSync(fullFile({ provider: lock[slot.id].provider, id: lock[slot.id].source }, fullWidthFor(slot, lock[slot.id].crop))))
  let quality = Number(values.quality ?? 62)
  let built: Built[] = []
  for (;;) {
    built = []
    for (const slot of slots) built.push(await buildOne(slot, lock[slot.id], quality))
    const total = built.reduce((sum, item) => sum + item.bytes, 0) / 1024 / 1024
    console.log(`quality ${quality}: ${built.length} files, ${total.toFixed(1)} MB`)
    if (total <= budgetMb || quality <= 44 || only || values["meta-only"]) break
    quality -= 4
  }

  // Files for slots that left the lock must not linger.
  const wanted = new Set(slots.map((slot) => `${slot.category}/${slot.id}.webp`))
  for (const category of await readdir(path.join(ROOT, "public/images"), { withFileTypes: true })) {
    if (!category.isDirectory()) continue
    for (const file of await readdir(path.join(ROOT, "public/images", category.name))) {
      if (!only && !wanted.has(`${category.name}/${file}`)) await rm(path.join(ROOT, "public/images", category.name, file))
    }
  }

  const metaFile = path.join(ROOT, "src/lib/mock/image-meta.json")
  const liteFile = path.join(ROOT, "src/lib/mock/image-lite.json")
  const previousMeta = only && (await exists(metaFile)) ? (JSON.parse(await readFile(metaFile, "utf8")) as Record<string, unknown>) : {}
  const previousLite = only && (await exists(liteFile)) ? (JSON.parse(await readFile(liteFile, "utf8")) as Record<string, unknown>) : {}
  const full: Record<string, unknown> = { ...previousMeta }
  const lite: Record<string, unknown> = { ...previousLite }
  for (const item of built) {
    const { slot, entry } = item
    const [fx, fy] = entry.focal
    full[slot.id] = { category: slot.category, width: item.width, height: item.height, dominant: item.dominant, focal: [fx, fy], alt: entry.alt, credit: `${entry.provider}:${entry.source}` }
    lite[slot.id] = [item.width, item.height, item.dominant, item.blur, Math.round(fx * 100), Math.round(fy * 100)]
  }
  const sorted = (object: Record<string, unknown>) => Object.fromEntries(Object.entries(object).sort(([a], [b]) => a.localeCompare(b)))
  await write(metaFile, `${JSON.stringify(sorted(full), null, 1)}\n`)
  await write(liteFile, `${JSON.stringify(sorted(lite))}\n`)

  // Credits cover every slot that has a file, not only the ones this run rebuilt (`--only` rebuilds a few).
  const bytesBySlot = new Map(SLOTS.filter((slot) => lock[slot.id] && existsSync(path.join(ROOT, "public/images", slot.category, `${slot.id}.webp`))).map((slot) => [slot.id, 1]))
  const data = creditsData(lock, bytesBySlot)
  await write(path.join(ROOT, "src/lib/mock/credits.json"), `${JSON.stringify(data, null, 1)}\n`)
  await write(path.join(ROOT, "docs/CREDITS.md"), creditsMarkdown(data))
  await mkdir(path.join(ROOT, "public/images"), { recursive: true })
  const bytes = (await Promise.all(built.map((item) => stat(path.join(ROOT, "public/images", item.slot.category, `${item.slot.id}.webp`))))).reduce((sum, s) => sum + s.size, 0)
  console.log(`${built.length} pictures, ${(bytes / 1024 / 1024).toFixed(1)} MB at quality ${quality}; ${data.photos.length} credited sources`)
}

void main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
