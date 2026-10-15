// Downloads and processes every photo Roofline uses, from the curated list in scripts/media-picks.json.
//
//   node scripts/fetch-media.mjs           fetch what is missing, (re)write what is out of date
//   node scripts/fetch-media.mjs --force   download and write everything again
//
// Sources are free photos from Unsplash (https://unsplash.com/license), fetched from images.unsplash.com.
// Raw downloads are cached in scripts/.media-cache/ (git-ignored). The script writes:
//   public/images/property/<listing-id>-1600.webp / -640.webp       one hero per listing (16:10)
//   public/images/property/pool/<type>-<nn>-1600.webp / -640.webp   15 gallery photos per listing type
//   public/images/agents/<agent-id>.webp                            256 × 256 face crop
//   public/images/reviewers/<reviewer-id>.webp                      128 × 128 face crop
//   components/explorer/data/media.ts                               gallery keys per listing + blurred previews
//   public/images/CREDITS.md                                        photographer and source of every image
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import sharp from "sharp"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const force = process.argv.includes("--force")
const cacheDir = path.join(root, "scripts", ".media-cache")
const out = (...p) => path.join(root, ...p)

const picks = JSON.parse(fs.readFileSync(out("scripts", "media-picks.json"), "utf8"))
const listingsSource = fs.readFileSync(out("components", "explorer", "data", "listings.ts"), "utf8")

// ── Read the listings without importing the TypeScript ────────────────────────────────────────────
// Works whether each object sits on one line or is spread over many: the source is cut into the three
// exported arrays, each array into one chunk per `id:`, and the fields are read from each chunk.
function section(name) {
  const start = listingsSource.indexOf(`export const ${name}`)
  if (start < 0) return ""
  const next = listingsSource.indexOf("export const ", start + 1)
  return listingsSource.slice(start, next < 0 ? undefined : next)
}
function records(name) {
  const text = section(name)
  const starts = [...text.matchAll(/\bid:\s*"/g)].map((m) => m.index)
  return starts.map((s, i) => text.slice(s, starts[i + 1]))
}
const field = (chunk, key) => chunk.match(new RegExp(`\\b${key}:\\s*"([^"]*)"`))?.[1]
const listings = records("listings").map((chunk) => ({
  id: field(chunk, "id"),
  name: field(chunk, "name"),
  city: field(chunk, "city"),
  type: field(chunk, "type"),
  amenities: [...(chunk.match(/\bamenities:\s*\[([^\]]*)\]/)?.[1] ?? "").matchAll(/"([^"]+)"/g)].map((m) => m[1]),
}))
const agentIds = records("agents").map((chunk) => ({ id: field(chunk, "id"), name: field(chunk, "name") }))
const reviewerIds = records("reviewers").map((chunk) => ({ id: field(chunk, "id"), name: field(chunk, "name") }))
const TYPES = ["apartment", "studio", "villa", "commercial"]
const POOL_SIZE = 15

// ── Check the picks against the data before touching the network ─────────────────────────────────
const problems = []
for (const l of listings) if (!picks.heroes?.[l.id]) problems.push(`no hero for listing ${l.id}`)
for (const t of TYPES)
  if ((picks.pools?.[t] ?? []).length !== POOL_SIZE)
    problems.push(`pool ${t} has ${(picks.pools?.[t] ?? []).length} photos, expected ${POOL_SIZE}`)
for (const a of agentIds) if (!picks.agents?.[a.id]) problems.push(`no photo for agent ${a.id}`)
for (const r of reviewerIds) if (!picks.reviewers?.[r.id]) problems.push(`no photo for reviewer ${r.id}`)
const allPicks = [
  ...Object.values(picks.heroes ?? {}),
  ...TYPES.flatMap((t) => picks.pools?.[t] ?? []),
  ...Object.values(picks.agents ?? {}),
  ...Object.values(picks.reviewers ?? {}),
]
const seenFiles = new Map()
for (const p of allPicks) {
  if (!/^photo-[\w-]+$/.test(p.file)) problems.push(`bad file id ${p.file}`)
  if (seenFiles.has(p.file)) problems.push(`photo used twice: ${p.file}`)
  seenFiles.set(p.file, true)
}
if (listings.length === 0 || agentIds.length === 0 || reviewerIds.length === 0) problems.push("could not read listings.ts")
for (const l of listings)
  if (!l.id || !l.name || !l.city || !TYPES.includes(l.type)) problems.push(`could not read listing ${l.id ?? "(no id)"}`)
if (problems.length) {
  console.error("media-picks.json does not match the data:\n  " + problems.join("\n  "))
  process.exit(1)
}

// ── Download (cached) ─────────────────────────────────────────────────────────────────────────────
const PROPERTY_QUERY = "w=2000&q=85&fm=jpg"
const FACE_QUERY = "w=640&h=640&fit=crop&crop=faces&q=85&fm=jpg"
fs.mkdirSync(cacheDir, { recursive: true })
fs.writeFileSync(path.join(cacheDir, ".gitignore"), "*\n")

async function download(file, query) {
  const kind = query === FACE_QUERY ? "face" : "full"
  const target = path.join(cacheDir, `${file}.${kind}.jpg`)
  if (!force && fs.existsSync(target) && fs.statSync(target).size > 1000) return target
  const url = `https://images.unsplash.com/${file}?${query}`
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const buf = Buffer.from(await res.arrayBuffer())
      if (buf.length < 1000) throw new Error("empty response")
      fs.writeFileSync(target, buf)
      return target
    } catch (err) {
      if (attempt >= 4) throw new Error(`download failed for ${url}: ${err.message}`)
      await new Promise((r) => setTimeout(r, 800 * attempt))
    }
  }
}

async function inPool(items, size, fn) {
  let next = 0
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < items.length) await fn(items[next++])
    }),
  )
}

// A manifest in the cache remembers which source each output was made from, so changing a pick (even to
// a photo that is already cached) rewrites that output, and an unchanged pick is skipped.
const manifestPath = path.join(cacheDir, "manifest.json")
const manifest = (() => {
  try {
    return JSON.parse(fs.readFileSync(manifestPath, "utf8"))
  } catch {
    return {}
  }
})()
function stale(src, dest) {
  const key = path.relative(root, dest).split(path.sep).join("/")
  const made = path.basename(src)
  if (!force && fs.existsSync(dest) && manifest[key] === made) return false
  manifest[key] = made
  return true
}

async function property(src, base) {
  fs.mkdirSync(path.dirname(base), { recursive: true })
  const big = `${base}-1600.webp`
  const small = `${base}-640.webp`
  if (stale(src, big)) await sharp(src).rotate().resize(1600, 1000, { fit: "cover", position: "centre" }).webp({ quality: 72 }).toFile(big)
  if (stale(src, small))
    await sharp(src).rotate().resize(640, 400, { fit: "cover", position: "centre" }).webp({ quality: 70 }).toFile(small)
  const blur = await sharp(small).resize(16, 10, { fit: "cover" }).webp({ quality: 40 }).toBuffer()
  return `data:image/webp;base64,${blur.toString("base64")}`
}

async function face(src, dest, size, quality) {
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  if (stale(src, dest)) await sharp(src).rotate().resize(size, size, { fit: "cover", position: "centre" }).webp({ quality }).toFile(dest)
}

// ── Jobs ──────────────────────────────────────────────────────────────────────────────────────────
const blurs = {}
const credits = [] // [localPaths[], pick]
const jobs = []
for (const l of listings) {
  const pick = picks.heroes[l.id]
  const base = out("public", "images", "property", l.id)
  credits.push([[`property/${l.id}-1600.webp`, `property/${l.id}-640.webp`], pick, `${l.name} (${l.type})`])
  jobs.push(async () => (blurs[l.id] = await property(await download(pick.file, PROPERTY_QUERY), base)))
}
for (const t of TYPES) {
  picks.pools[t].forEach((pick, i) => {
    const key = `${t}-${String(i + 1).padStart(2, "0")}`
    const base = out("public", "images", "property", "pool", key)
    credits.push([[`property/pool/${key}-1600.webp`, `property/pool/${key}-640.webp`], pick, `gallery, ${t}`])
    jobs.push(async () => (blurs[key] = await property(await download(pick.file, PROPERTY_QUERY), base)))
  })
}
for (const a of agentIds) {
  const pick = picks.agents[a.id]
  credits.push([[`agents/${a.id}.webp`], pick, `agent ${a.name}`])
  jobs.push(async () => face(await download(pick.file, FACE_QUERY), out("public", "images", "agents", `${a.id}.webp`), 256, 80))
}
for (const r of reviewerIds) {
  const pick = picks.reviewers[r.id]
  credits.push([[`reviewers/${r.id}.webp`], pick, `reviewer ${r.name}`])
  jobs.push(async () => face(await download(pick.file, FACE_QUERY), out("public", "images", "reviewers", `${r.id}.webp`), 128, 78))
}

let done = 0
await inPool(jobs, 6, async (job) => {
  await job()
  if (++done % 25 === 0 || done === jobs.length) console.log(`  ${done}/${jobs.length} photos`)
})
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n")

// ── Galleries: 4 pool photos per listing ──────────────────────────────────────────────────────────
// Deterministic. Each listing gets 4 distinct photos from its own type's pool; listings of the same
// city never share a photo; the least-used photos are taken first so use is spread evenly. Two
// refinements keep galleries believable: pool photos whose note mentions a pool only go to listings
// with the "pool" amenity, and retail photos (shop, store, boutique, showroom) only go to listings
// named "Retail", which in turn only get retail photos.
const hash = (s) => {
  let h = 2166136261
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0
  return h
}
const isPoolPhoto = (pick) => /\bpools?\b/i.test(pick.note)
const isRetailPhoto = (pick) => /\b(retail|shop|store|boutique|showroom)\b/i.test(pick.note)
const galleries = {}
for (const t of TYPES) {
  const keys = picks.pools[t].map((pick, i) => ({ key: `${t}-${String(i + 1).padStart(2, "0")}`, pick }))
  const uses = new Map(keys.map((k) => [k.key, 0]))
  const pairs = new Map()
  const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`)
  const byCity = new Map()
  for (const l of listings.filter((x) => x.type === t)) {
    const taken = byCity.get(l.city) ?? new Set()
    const retail = /\bretail\b/i.test(l.name)
    const eligible = (k) =>
      !taken.has(k.key) &&
      (isPoolPhoto(k.pick) ? l.amenities.includes("pool") : true) &&
      (t !== "commercial" || isRetailPhoto(k.pick) === retail)
    // Photos are taken one at a time: least used first, then the one that has appeared least often
    // alongside the photos already chosen (so two listings rarely end up with the same set).
    const chosen = []
    const score = (k) => uses.get(k.key) * 2 + chosen.reduce((n, c) => n + (pairs.get(pairKey(c.key, k.key)) ?? 0), 0)
    const pickFrom = (list) => {
      while (chosen.length < 4) {
        const left = list.filter((k) => !chosen.includes(k))
        if (!left.length) break
        left.sort((a, b) => score(a) - score(b) || hash(l.id + a.key) - hash(l.id + b.key))
        chosen.push(left[0])
      }
    }
    pickFrom(keys.filter(eligible))
    // Not enough photos that fit: top up with any photo of the type the city has not used.
    pickFrom(keys.filter((k) => !taken.has(k.key)))
    if (chosen.length < 4) throw new Error(`not enough ${t} pool photos for ${l.id}`)
    for (const k of chosen) {
      uses.set(k.key, uses.get(k.key) + 1)
      taken.add(k.key)
      for (const c of chosen) if (c !== k) pairs.set(pairKey(c.key, k.key), (pairs.get(pairKey(c.key, k.key)) ?? 0) + 0.5)
    }
    byCity.set(l.city, taken)
    galleries[l.id] = chosen.map((k) => k.key)
  }
  console.log(`  ${t} pool use: ${[...uses.values()].join(" ")}`)
}

// ── media.ts ──────────────────────────────────────────────────────────────────────────────────────
const blurKeys = [
  ...listings.map((l) => l.id),
  ...TYPES.flatMap((t) => picks.pools[t].map((_, i) => `${t}-${String(i + 1).padStart(2, "0")}`)),
]
const ts = [
  "// Generated by scripts/fetch-media.mjs from scripts/media-picks.json. Do not edit by hand.",
  "",
  "/** Gallery photos per listing: 4 keys from the type's pool, after the listing's own hero. */",
  "export const galleries: Record<string, string[]> = {",
  ...listings.map((l) => `  ${JSON.stringify(l.id)}: [${galleries[l.id].map((k) => JSON.stringify(k)).join(", ")}],`),
  "}",
  "",
  "/** Tiny blurred previews (16×10 WebP data URLs) for every photo key: listing ids (heroes) and pool keys. */",
  "export const blurs: Record<string, string> = {",
  ...blurKeys.map((k) => `  ${JSON.stringify(k)}: ${JSON.stringify(blurs[k])},`),
  "}",
  "",
].join("\n")
fs.writeFileSync(out("components", "explorer", "data", "media.ts"), ts)

// ── CREDITS.md ────────────────────────────────────────────────────────────────────────────────────
const cell = (s) => String(s).replace(/\|/g, "\\|").replace(/\n/g, " ")
const md = [
  "# Image credits",
  "",
  "Every photo in Roofline is a free photo from [Unsplash](https://unsplash.com), used under the",
  "[Unsplash License](https://unsplash.com/license): free to use, including commercially, with no permission or",
  "attribution required (credited here anyway). None is an Unsplash+ (premium) photo.",
  "",
  "The listings, agents and reviewers are invented. The places and people pictured have no connection to them and",
  "do not endorse this product; replace the photos with your own (and your people's permission) before you use the",
  "explorer with real data.",
  "",
  "All files are produced by `scripts/fetch-media.mjs` from the list in `scripts/media-picks.json`",
  "(`node scripts/fetch-media.mjs --force` fetches them again). Paths are relative to `public/images/`.",
  "",
  "| File | Used for | What it shows | Photographer | Unsplash page |",
  "| --- | --- | --- | --- | --- |",
  ...credits.map(
    ([files, pick, use]) =>
      `| ${files.map((f) => "`" + f + "`").join("<br>")} | ${cell(use)} | ${cell(pick.note)} | [${cell(pick.author)}](${pick.authorUrl}) | ${pick.page} |`,
  ),
  "",
].join("\n")
fs.writeFileSync(out("public", "images", "CREDITS.md"), md)

console.log(
  `Done: ${listings.length} heroes, ${TYPES.length * POOL_SIZE} pool photos, ${agentIds.length} agents, ${reviewerIds.length} reviewers.`,
)
