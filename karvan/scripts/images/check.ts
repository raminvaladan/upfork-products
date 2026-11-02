import { readFileSync, readdirSync, statSync } from "node:fs"
import path from "node:path"
import { gzipSync } from "node:zlib"
import { parseArgs } from "node:util"

import sharp from "sharp"

import { ROOT, exists } from "./lib/net"
import { isAllowedLicence, licenceFamily } from "./lib/licence"
import { readLock } from "./lib/lock"
import { creditsData, creditsMarkdown } from "./credits"
import { SLOTS } from "./manifest"

/**
 * `pnpm images:check` fails on a missing slot, a missing credit, an NC or ND licence, a picture over the budget, or a credits
 * file that has gone stale; and prints slots filled / total, MB stored and the count per licence (docs/PHASES.md, P2b).
 * `--bundle` also scans the production build (`.next/static`) and fails if the alt texts or credits reached a client chunk.
 */
const { values } = parseArgs({ options: { bundle: { type: "boolean" }, budget: { type: "string" } } })
const BUDGET_MB = Number(values.budget ?? 60)

const problems: string[] = []
const fail = (message: string) => problems.push(message)

async function main() {
  const lock = await readLock()
  const meta = JSON.parse(readFileSync(path.join(ROOT, "src/lib/mock/image-meta.json"), "utf8")) as Record<string, { alt: { en: string; fa: string }; width: number; height: number; credit: string }>
  const lite = JSON.parse(readFileSync(path.join(ROOT, "src/lib/mock/image-lite.json"), "utf8")) as Record<string, unknown[]>
  const credits = JSON.parse(readFileSync(path.join(ROOT, "src/lib/mock/credits.json"), "utf8")) as ReturnType<typeof creditsData>

  // The seed's ids are all in the manifest, so nothing the book points at can be missing from the pipeline.
  const seed = JSON.parse(readFileSync(path.join(ROOT, "scripts/seed/photo-slots.json"), "utf8")) as Record<string, string[]>
  const manifestIds = new Set(SLOTS.map((slot) => slot.id))
  for (const id of Object.values(seed).flat()) if (!manifestIds.has(id)) fail(`${id}: the seed points at it but the manifest has no slot`)

  let filled = 0
  let bytes = 0
  const family: Record<string, number> = {}
  const sources = new Set<string>()
  let reused = 0
  for (const slot of SLOTS) {
    const entry = lock[slot.id]
    const file = path.join(ROOT, "public/images", slot.category, `${slot.id}.webp`)
    if (!entry) {
      fail(`${slot.id}: no picture chosen`)
      continue
    }
    if (!(await exists(file))) {
      fail(`${slot.id}: ${path.relative(ROOT, file)} is missing (pnpm images:build)`)
      continue
    }
    filled++
    bytes += statSync(file).size
    for (const [field, value] of [["author", entry.author], ["licence", entry.licence], ["page link", entry.pageUrl], ["title", entry.title]] as const) if (!value?.trim()) fail(`${slot.id}: no ${field} in the credit`)
    if (!entry.licenceUrl && licenceFamily(entry.licence) !== "Public domain") fail(`${slot.id}: no link to the licence ${entry.licence}`)
    if (!isAllowedLicence(entry.licence)) fail(`${slot.id}: licence "${entry.licence}" is not allowed (CC0, public domain, CC BY, CC BY-SA only)`)
    if (!entry.alt?.en || entry.alt.en.length < 24 || !entry.alt?.fa || entry.alt.fa.length < 14) fail(`${slot.id}: alt text missing or too short in en or fa`)
    if (entry.reuse) reused++
    const key = `${entry.provider}:${entry.source}`
    sources.add(key)
    if (!meta[slot.id] || meta[slot.id].credit !== key) fail(`${slot.id}: image-meta.json is stale (pnpm images:build)`)
    if (!lite[slot.id]) fail(`${slot.id}: image-lite.json is stale (pnpm images:build)`)
    if (!credits.photos.some((photo) => photo.key === key && photo.slots.includes(slot.id))) fail(`${slot.id}: not in credits.json (pnpm images:build)`)
    const info = await sharp(file).metadata()
    const minimum = Math.min(slot.minWidth, entry.width * (entry.crop?.[2] ?? 1))
    if ((info.width ?? 0) < Math.min(slot.maxWidth, minimum) - 1) fail(`${slot.id}: only ${info.width}px wide (wanted ${Math.min(slot.maxWidth, minimum)})`)
  }
  for (const photo of credits.photos) family[photo.family] = (family[photo.family] ?? 0) + 1
  for (const id of Object.keys(lock)) if (!manifestIds.has(id)) fail(`${id}: in the lock but not a slot`)

  const mb = bytes / 1024 / 1024
  if (mb > BUDGET_MB) fail(`${mb.toFixed(1)} MB stored, over the ${BUDGET_MB} MB budget`)

  // CREDITS.md and credits.json must be what the lock says, so a credit can't go stale unseen.
  const fresh = creditsData(lock, new Map(SLOTS.filter((slot) => lock[slot.id]).map((slot) => [slot.id, 0])))
  if (JSON.stringify({ ...fresh, mode: credits.mode }) !== JSON.stringify(credits)) fail("credits.json differs from the lock (pnpm images:build)")
  const md = readFileSync(path.join(ROOT, "docs/CREDITS.md"), "utf8")
  if (md !== creditsMarkdown({ ...fresh, mode: "photos" })) fail("docs/CREDITS.md differs from the lock (pnpm images:build)")

  console.log(`slots filled: ${filled} / ${SLOTS.length}   (${reused} reuse another picture under a different crop)`)
  console.log(`stored: ${mb.toFixed(1)} MB of ${BUDGET_MB} MB budget, ${sources.size} distinct photographs`)
  console.log(`licences: ${Object.entries(family).map(([name, count]) => `${name} ${count}`).join(", ")}  (no NC, no ND)`)

  if (values.bundle) bundle(lock)

  if (problems.length > 0) {
    console.error(`\n${problems.length} problem(s):`)
    for (const problem of problems.slice(0, 60)) console.error(`  - ${problem}`)
    process.exit(1)
  }
  console.log("images: ok")
}

/** Alt texts and credits are server-only. Prove it on the build: none of their text is in any script a browser downloads. */
function bundle(lock: Awaited<ReturnType<typeof readLock>>) {
  const root = path.join(ROOT, ".next/static")
  if (!statSyncSafe(root)) {
    fail("no production build to scan: run pnpm build first")
    return
  }
  const files: string[] = []
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name)
      if (statSync(full).isDirectory()) walk(full)
      else if (name.endsWith(".js")) files.push(full)
    }
  }
  walk(root)
  const needles = Object.values(lock).flatMap((entry) => [entry.alt.en.slice(0, 40), entry.alt.fa.slice(0, 24), entry.author.slice(0, 30)]).filter((text) => text.length >= 18)
  const metaProbe = Object.entries(lock).slice(0, 1).map(([id, entry]) => `${id}`.length > 0 && entry.source)[0]
  let hits = 0
  let scripts = 0
  for (const file of files) {
    const text = readFileSync(file, "utf8")
    scripts++
    const found = needles.filter((needle) => text.includes(needle)).length + (metaProbe && text.includes(metaProbe) ? 1 : 0)
    if (found > 0) {
      hits++
      fail(`${path.relative(ROOT, file)} carries ${found} alt/credit string(s): image-meta.json or credits.json reached a client bundle`)
    }
  }
  // A positive control, so "0 carry alt text" can't mean the scan looks in the wrong place: the lite table IS in a client chunk.
  const liteRow = (JSON.parse(readFileSync(path.join(ROOT, "src/lib/mock/image-lite.json"), "utf8")) as Record<string, unknown[]>)["dest-isfahan-cover"][3] as string
  const withLite = files.filter((file) => readFileSync(file, "utf8").includes(liteRow))
  if (withLite.length === 0) fail("the positive control failed: image-lite.json is in no client script, so the scan proves nothing")
  for (const file of withLite) console.log(`  image-lite.json travels in ${path.relative(ROOT, file)}: ${(statSync(file).size / 1024).toFixed(0)} KB, ${(gzipSync(readFileSync(file)).length / 1024).toFixed(0)} KB gzip (the chunk's own size, not the table's)`)
  const liteJson = readFileSync(path.join(ROOT, "src/lib/mock/image-lite.json"))
  const metaJson = readFileSync(path.join(ROOT, "src/lib/mock/image-meta.json"))
  console.log(`bundle scan: ${scripts} client scripts, ${hits} carry alt text or credits (image-meta.json is ${(metaJson.length / 1024).toFixed(0)} KB, kept on the server)`)
  console.log(`  what a client component may carry, image-lite.json: ${(liteJson.length / 1024).toFixed(1)} KB, ${(gzipSync(liteJson).length / 1024).toFixed(1)} KB gzip`)
}

function statSyncSafe(file: string) {
  try {
    return statSync(file)
  } catch {
    return null
  }
}

void main().catch((error) => {
  console.error(error)
  process.exit(1)
})
