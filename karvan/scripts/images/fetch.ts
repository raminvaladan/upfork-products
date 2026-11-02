import { statSync } from "node:fs"
import { readFile } from "node:fs/promises"
import { parseArgs } from "node:util"

import { download, exists, loadEnvLocal, pool, write } from "./lib/net"
import { candidateFile, fullFile, fullWidthFor, thumbFile } from "./lib/paths"
import { readLock } from "./lib/lock"
import { SLOTS, type Slot } from "./manifest"
import { openverse, pexels, triggerUnsplashDownload, unsplash } from "./providers/others"
import type { Candidate, ImageProvider } from "./providers/types"
import { wikimedia, wikimediaAtWidth } from "./providers/wikimedia"

/**
 * `pnpm images:fetch <search|thumbs|full> [--only <id prefix>] [--providers a,b] [--refresh]`
 *
 *   search  every slot's queries, through each provider in the brief's order (Unsplash, Pexels, Openverse, Wikimedia); the ones
 *           that don't answer are skipped for the rest of the run. Writes .cache/images/candidates/<slot>.json
 *   thumbs  330 px thumbnails of the best candidates, for the contact sheets (never full size)
 *   full    the chosen pictures in images.lock.json, at the width the build needs
 *
 * Everything is cached on disk and written through `.part` files, so a run that is cut off continues where it stopped.
 */

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { only: { type: "string" }, providers: { type: "string" }, refresh: { type: "boolean" }, rerank: { type: "boolean" }, top: { type: "string" }, concurrency: { type: "string" } },
})
loadEnvLocal()
const command = positionals[0]
const only = values.only
const top = Number(values.top ?? 18)

const selected = () => SLOTS.filter((slot) => !only || only.split(",").some((prefix) => slot.id.startsWith(prefix)))

const ORDER: ImageProvider[] = [unsplash, pexels, openverse, wikimedia]

/** Wide enough and the right way round; better-marked and earlier-query pictures first. */
const fold = (text: string) => text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

/**
 * Round-robin over the queries (the specific one first), so the first six on a sheet cover different subjects instead of
 * five shots of the same reflection; within a query, quality and featured first. A fallback query ("<place> landscape")
 * only counts when the result names the place. No more than three from one photographer.
 */
function rank(candidates: Candidate[], slot: Slot) {
  const fallbackIndex = slot.place ? slot.queries.length - 1 : -1
  const groups: Candidate[][] = slot.queries.map(() => [])
  const score = (c: Candidate) => (c.assessed.includes("featured") ? 3 : 0) + (c.assessed.includes("quality") ? 3 : 0) + (c.assessed.includes("potd") || c.assessed.includes("poty") ? 1 : 0) + (c.width >= 3000 ? 0.5 : 0)
  for (const c of candidates) {
    const ratio = c.width / c.height
    if (slot.orientation === "landscape" && (ratio < 1.25 || ratio > 2.4)) continue
    if (slot.orientation === "portrait" && ratio > 0.9) continue
    const index = Math.max(0, slot.queries.indexOf(c.query))
    if (index === fallbackIndex && slot.place) {
      const text = fold(`${c.title} ${c.description} ${c.categories.join(" ")}`)
      if (!slot.place.some((term) => text.includes(fold(term)))) continue
    }
    groups[index].push(c)
  }
  for (const group of groups) group.sort((a, b) => score(b) - score(a))
  const out: Candidate[] = []
  const seen = new Set<string>()
  const byAuthor = new Map<string, number>()
  for (let round = 0; out.length < 40; round++) {
    let any = false
    for (const group of groups) {
      const c = group[round]
      if (!c) continue
      any = true
      const key = `${c.provider}:${c.id}`
      if (seen.has(key) || (byAuthor.get(c.author) ?? 0) >= 3) continue
      seen.add(key)
      byAuthor.set(c.author, (byAuthor.get(c.author) ?? 0) + 1)
      out.push(c)
    }
    if (!any) break
  }
  return out
}

async function search() {
  const wanted = values.providers?.split(",")
  const providers = ORDER.filter((p) => (!wanted || wanted.includes(p.name)) && p.enabled())
  const failures = new Map<string, number>()
  console.log(`providers: ${providers.map((p) => p.name).join(", ")}`)
  let done = 0
  const slots = selected()
  await pool(slots, Number(values.concurrency ?? 2), async (slot) => {
    const file = candidateFile(slot.id)
    const previous = (await exists(file)) && !values.refresh && !values.rerank ? (JSON.parse(await readFile(file, "utf8")) as { candidates: Candidate[]; providers: string[] }) : null
    const merged = new Map<string, Candidate>((previous?.candidates ?? []).map((c) => [`${c.provider}:${c.id}`, c]))
    const used = new Set(previous?.providers ?? [])
    for (const provider of providers) {
      if ((failures.get(provider.name) ?? 0) >= 3) continue
      if (used.has(provider.name) && !values.refresh && !values.rerank) continue
      let ok = true
      for (const query of slot.queries) {
        try {
          const hits = await provider.search(query, { minWidth: slot.minWidth, limit: provider.name === "wikimedia" ? 12 : 20, refresh: Boolean(values.refresh) })
          failures.set(provider.name, 0)
          for (const hit of hits) merged.set(`${hit.provider}:${hit.id}`, hit)
          if (merged.size >= 24) break
        } catch (error) {
          ok = false
          failures.set(provider.name, (failures.get(provider.name) ?? 0) + 1)
          console.error(`  ${provider.name} "${query}": ${error instanceof Error ? error.message : error}`)
          if ((failures.get(provider.name) ?? 0) >= 3) {
            console.error(`  ${provider.name} doesn't answer: skipped for the rest of this run`)
            break
          }
        }
      }
      if (ok) used.add(provider.name)
    }
    const ranked = rank([...merged.values()], slot).slice(0, 40)
    await write(file, JSON.stringify({ slot: slot.id, providers: [...used], candidates: ranked }, null, 1))
    done++
    console.log(`[${done}/${slots.length}] ${slot.id}: ${ranked.length} candidates`)
  })
}

async function thumbs() {
  const jobs: { slot: string; candidate: Candidate }[] = []
  for (const slot of selected()) {
    const file = candidateFile(slot.id)
    if (!(await exists(file))) continue
    const data = JSON.parse(await readFile(file, "utf8")) as { candidates: Candidate[] }
    for (const candidate of data.candidates.slice(0, top)) jobs.push({ slot: slot.id, candidate })
  }
  const unique = [...new Map(jobs.map((job) => [thumbFile(job.candidate), job])).values()]
  let fetched = 0
  let bytes = 0
  const started = Date.now()
  console.log(`${unique.length} thumbnails to check`)
  await pool(unique, Number(values.concurrency ?? 3), async ({ candidate }, index) => {
    const file = thumbFile(candidate)
    if (await download(candidate.thumb, file, { retries: 4, timeoutMs: 45_000 })) {
      fetched++
      bytes += statSync(file).size
    }
    if ((index + 1) % 50 === 0) console.log(`  ${index + 1}/${unique.length}, ${fetched} new, ${(bytes / 1024 / 1024).toFixed(1)} MB, ${((bytes / 1024) / ((Date.now() - started) / 1000)).toFixed(0)} KB/s`)
  })
  console.log(`thumbs done: ${fetched} new, ${(bytes / 1024 / 1024).toFixed(1)} MB in ${((Date.now() - started) / 1000).toFixed(0)} s`)
}

async function full() {
  const lock = await readLock()
  const slots = selected().filter((slot) => lock[slot.id])
  const jobs = slots.map((slot) => ({ slot, entry: lock[slot.id] }))
  const unique = [...new Map(jobs.map((job) => [`${job.entry.provider}:${job.entry.source}:${fullWidthFor(job.slot, job.entry.crop)}`, job])).values()]
  let bytes = 0
  let fetched = 0
  const started = Date.now()
  console.log(`${unique.length} full-size pictures for ${slots.length} chosen slots`)
  await pool(unique, Number(values.concurrency ?? 2), async ({ slot, entry }) => {
    const candidate = { provider: entry.provider, id: entry.source, thumb: entry.thumb, original: entry.original, width: entry.width }
    const width = fullWidthFor(slot, entry.crop)
    const file = fullFile(candidate, width)
    const url = entry.provider === "wikimedia" ? wikimediaAtWidth(candidate, width) : entry.original
    if (await download(url, file, { retries: 5, timeoutMs: 180_000 })) {
      fetched++
      bytes += statSync(file).size
      if (entry.provider === "unsplash" && entry.download) await triggerUnsplashDownload(entry.download)
      console.log(`  ${slot.id}  ${(bytes / 1024 / 1024).toFixed(1)} MB so far, ${((bytes / 1024) / ((Date.now() - started) / 1000)).toFixed(0)} KB/s`)
    }
  })
  console.log(`full done: ${fetched} new, ${(bytes / 1024 / 1024).toFixed(1)} MB in ${((Date.now() - started) / 1000).toFixed(0)} s`)
}

const run = command === "search" ? search : command === "thumbs" ? thumbs : command === "full" ? full : null
if (!run) {
  console.error("usage: images:fetch <search|thumbs|full> [--only prefix] [--providers wikimedia,openverse] [--refresh]")
  process.exit(1)
}
void run().catch((error) => {
  console.error(error)
  process.exit(1)
})
