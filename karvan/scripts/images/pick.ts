import { readFile, readdir } from "node:fs/promises"
import path from "node:path"

import { ROOT, exists } from "./lib/net"
import { readLock, writeLock, type LockEntry } from "./lib/lock"
import { SLOT_BY_ID } from "./manifest"
import { candidateFile } from "./lib/paths"
import type { Candidate } from "./providers/types"

/**
 * `pnpm images:pick [file…]` turns the editor's choices into `images.lock.json`. A picks file (default: everything in
 * .cache/picks) has one slot per line:
 *
 *   <slot id> <candidate number from the sheet> <fx>,<fy>  | <alt, English> | <alt, Persian>
 *   <slot id> <other slot id>:<n> <fx>,<fy>   (candidate n from another slot's sheet)
 *   <slot id> =<other slot id> <fx>,<fy> crop=<l>,<t>,<w>,<h> | …   (reuse another slot's picture under a different crop)
 *   <slot id> -                                                      (take a slot out of the lock)
 *
 * The number is the one printed on the contact sheet. The focal point is where the eye should land, 0 to 1 from the left and top.
 */

const PICKS = path.join(ROOT, ".cache/picks")

async function main() {
  const args = process.argv.slice(2)
  const files = args.length > 0 ? args : (await exists(PICKS)) ? (await readdir(PICKS)).filter((f) => f.endsWith(".txt")).sort().map((f) => path.join(PICKS, f)) : []
  const lock = await readLock()
  let changed = 0
  for (const file of files) {
    for (const [lineNo, raw] of (await readFile(file, "utf8")).split(/\r?\n/).entries()) {
      const line = raw.trim()
      if (!line || line.startsWith("#")) continue
      const [head, en, fa] = line.split("|").map((part) => part.trim())
      const [id, ref, focal, ...rest] = head.split(/\s+/)
      const where = `${path.basename(file)}:${lineNo + 1} ${id}`
      if (!SLOT_BY_ID.has(id)) throw new Error(`${where}: not a slot`)
      if (ref === "-") {
        delete lock[id]
        changed++
        continue
      }
      const [fx, fy] = (focal ?? "0.5,0.5").split(",").map(Number)
      if (!(fx >= 0 && fx <= 1 && fy >= 0 && fy <= 1)) throw new Error(`${where}: focal point "${focal}"`)
      const cropArg = rest.find((r) => r.startsWith("crop="))
      const crop = cropArg ? (cropArg.slice(5).split(",").map(Number) as [number, number, number, number]) : undefined
      if (crop && (crop.length !== 4 || crop.some((n) => !(n >= 0 && n <= 1)))) throw new Error(`${where}: crop`)
      if (!en || !fa) throw new Error(`${where}: alt text in both languages is required`)
      let base: Omit<LockEntry, "focal" | "crop" | "alt" | "reuse">
      let reuse = false
      if (ref.startsWith("=")) {
        const other = lock[ref.slice(1)]
        if (!other) throw new Error(`${where}: ${ref.slice(1)} isn't chosen yet`)
        base = { provider: other.provider, source: other.source, title: other.title, pageUrl: other.pageUrl, width: other.width, height: other.height, thumb: other.thumb, original: other.original, author: other.author, authorUrl: other.authorUrl, licence: other.licence, licenceUrl: other.licenceUrl, ...(other.download ? { download: other.download } : {}) }
        reuse = ref.slice(1) !== id
      } else {
        // "<other slot>:<n>" takes candidate n from another slot's sheet (the same photograph seen under another query)
        const [from, n] = ref.includes(":") ? ref.split(":") : [id, ref]
        const file2 = candidateFile(from)
        const candidates = (JSON.parse(await readFile(file2, "utf8")) as { candidates: Candidate[] }).candidates
        const c = candidates[Number(n) - 1]
        if (!c) throw new Error(`${where}: no candidate ${ref} (there are ${candidates.length})`)
        base = { provider: c.provider, source: c.id, title: c.title, pageUrl: c.pageUrl, width: c.width, height: c.height, thumb: c.thumb, original: c.original, author: c.author, authorUrl: c.authorUrl, licence: c.licence, licenceUrl: c.licenceUrl, ...(c.download ? { download: c.download } : {}) }
      }
      lock[id] = { ...base, focal: [fx, fy], ...(crop ? { crop } : {}), alt: { en, fa }, ...(reuse ? { reuse: true } : {}) }
      changed++
    }
  }
  await writeLock(lock)
  console.log(`${changed} lines applied; ${Object.keys(lock).length} slots in the lock`)
}

void main().catch((error) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
