import { copyFile, mkdir, readFile, readdir } from "node:fs/promises"
import path from "node:path"

import sharp from "sharp"

import { ROOT, exists, write } from "./lib/net"

/**
 * `pnpm images:placeholders` swaps every photograph in public/images for a branded placeholder, so the template can ship
 * without the demo photographs (brief §6.5; they keep their own licences, see docs/CREDITS.md). The originals go to
 * `.cache/images-originals`, which is not published. Same names, same shapes, same dominant colours: nothing else changes.
 * `pnpm images:restore` puts them back, or tells you to run `images:fetch full` and `images:build` if the cache is gone.
 */
const IMAGES = path.join(ROOT, "public/images")
const BACKUP = path.join(ROOT, ".cache/images-originals")
const CREDITS = path.join(ROOT, "src/lib/mock/credits.json")
const MARKER = path.join(IMAGES, ".placeholders")

type Lite = Record<string, [number, number, string, string, number, number]>

/** A soft light-to-dark wash of the picture's own colour, a topographic ring or two, and the route-line motif. */
function placeholderSvg(width: number, height: number, dominant: string, id: string) {
  const w = 960
  const h = Math.round((w * height) / width)
  const seed = [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0)
  const x0 = w * (0.1 + (seed % 7) * 0.02)
  const y0 = h * 0.78
  const x1 = w * (0.88 - (seed % 5) * 0.02)
  const y1 = h * 0.24
  const rings = [0.18, 0.3, 0.42, 0.55, 0.7]
    .map((r, i) => `<ellipse cx="${(w * (0.62 + (seed % 3) * 0.05)).toFixed(0)}" cy="${(h * 0.4).toFixed(0)}" rx="${(w * r).toFixed(0)}" ry="${(h * r * 0.8).toFixed(0)}" fill="none" stroke="#fff" stroke-opacity="${(0.1 - i * 0.012).toFixed(3)}" stroke-width="2"/>`)
    .join("")
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#${dominant}" stop-opacity="0.78"/><stop offset="1" stop-color="#${dominant}"/></linearGradient>
<radialGradient id="l" cx="0.3" cy="0.2" r="0.9"><stop offset="0" stop-color="#fff" stop-opacity="0.38"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
<rect width="${w}" height="${h}" fill="url(#g)"/><rect width="${w}" height="${h}" fill="url(#l)"/>${rings}
<path d="M${x0} ${y0} C ${w * 0.3} ${h * 0.45}, ${w * 0.45} ${h * 0.9}, ${w * 0.55} ${h * 0.55} S ${w * 0.8} ${h * 0.3}, ${x1} ${y1}" fill="none" stroke="#fff" stroke-opacity="0.85" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 16"/>
<circle cx="${x0}" cy="${y0}" r="11" fill="#fff" fill-opacity="0.9"/><circle cx="${x1}" cy="${y1}" r="11" fill="none" stroke="#fff" stroke-width="4" stroke-opacity="0.9"/><circle cx="${x1}" cy="${y1}" r="3.5" fill="#fff"/>
</svg>`
}

async function setMode(mode: "photos" | "placeholders") {
  const credits = JSON.parse(await readFile(CREDITS, "utf8")) as { mode: string }
  credits.mode = mode
  await write(CREDITS, `${JSON.stringify(credits, null, 1)}\n`)
}

async function placeholders() {
  const lite = JSON.parse(await readFile(path.join(ROOT, "src/lib/mock/image-lite.json"), "utf8")) as Lite
  if (await exists(MARKER)) {
    console.log("already placeholders: nothing to do")
    return
  }
  let count = 0
  for (const folder of await readdir(IMAGES, { withFileTypes: true })) {
    if (!folder.isDirectory()) continue
    for (const file of await readdir(path.join(IMAGES, folder.name))) {
      if (!file.endsWith(".webp")) continue
      const id = file.replace(/\.webp$/, "")
      const original = path.join(IMAGES, folder.name, file)
      const backup = path.join(BACKUP, folder.name, file)
      await mkdir(path.dirname(backup), { recursive: true })
      if (!(await exists(backup))) await copyFile(original, backup)
      const row = lite[id] ?? [1600, 1067, "d9d2c3", "", 50, 50]
      const out = await sharp(Buffer.from(placeholderSvg(row[0], row[1], row[2], id))).webp({ quality: 70 }).toBuffer()
      await write(original, out)
      count++
    }
  }
  await write(MARKER, "The photographs in this folder are placeholders. `pnpm images:restore` brings the demo photographs back.\n")
  await setMode("placeholders")
  console.log(`${count} photographs replaced by placeholders; the originals are in ${path.relative(ROOT, BACKUP)}`)
}

async function restore() {
  if (!(await exists(MARKER)) && !(await exists(BACKUP))) {
    console.log("nothing to restore")
    return
  }
  if (!(await exists(BACKUP))) {
    console.error("the originals are not here (.cache/images-originals): run `pnpm images:fetch full` and then `pnpm images:build`")
    process.exit(1)
  }
  let count = 0
  for (const folder of await readdir(BACKUP, { withFileTypes: true })) {
    if (!folder.isDirectory()) continue
    for (const file of await readdir(path.join(BACKUP, folder.name))) {
      await mkdir(path.join(IMAGES, folder.name), { recursive: true })
      await copyFile(path.join(BACKUP, folder.name, file), path.join(IMAGES, folder.name, file))
      count++
    }
  }
  const { rm } = await import("node:fs/promises")
  await rm(MARKER, { force: true })
  await setMode("photos")
  console.log(`${count} photographs restored`)
}

const command = process.argv[2]
void (command === "placeholders" ? placeholders() : command === "restore" ? restore() : Promise.reject(new Error("usage: placeholders.ts <placeholders|restore>"))).catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
