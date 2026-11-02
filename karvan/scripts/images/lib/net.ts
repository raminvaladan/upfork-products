import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"
import { mkdir, readFile, rename, stat, writeFile } from "node:fs/promises"
import path from "node:path"

/** Wikimedia asks for a descriptive User-Agent with a way to reach us. */
export const USER_AGENT = "KarvanTemplateBot/0.1 (https://upfork.dev; hello@upfork.dev) node-fetch"

/** Scripts run through pnpm, from the project folder. */
export const ROOT = process.cwd()
export const CACHE = path.join(ROOT, ".cache/images")

export const sha1 = (text: string) => createHash("sha1").update(text).digest("hex").slice(0, 16)
export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export async function exists(file: string) {
  try {
    await stat(file)
    return true
  } catch {
    return false
  }
}

/** Runs `worker` over `items`, `limit` at a time, and never throws: a failure is reported and the run goes on. */
export async function pool<T>(items: T[], limit: number, worker: (item: T, index: number) => Promise<void>) {
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const index = next++
        try {
          await worker(items[index], index)
        } catch (error) {
          console.error(`  ! ${error instanceof Error ? error.message : String(error)}`)
        }
      }
    }),
  )
}

type Options = { headers?: Record<string, string>; retries?: number; timeoutMs?: number }

/** One GET with a timeout, retries with backoff, and a pause for a 429's Retry-After. */
export async function get(url: string, { headers = {}, retries = 5, timeoutMs = 60_000 }: Options = {}) {
  let lastError: unknown
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(url, { headers: { "User-Agent": USER_AGENT, ...headers }, signal: AbortSignal.timeout(timeoutMs) })
      if (response.status === 429 || response.status >= 500) {
        const wait = Number(response.headers.get("retry-after")) || 2 ** attempt * 2
        lastError = new Error(`${response.status} ${url}`)
        await sleep(Math.min(wait, 60) * 1000)
        continue
      }
      if (!response.ok) throw Object.assign(new Error(`${response.status} ${url}`), { fatal: true })
      return response
    } catch (error) {
      if (error instanceof Error && "fatal" in error) throw error
      lastError = error
      await sleep(2 ** attempt * 1000)
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError))
}

/** A JSON GET cached on disk by URL, so a cut-off run resumes without asking again. */
export async function getJson<T>(url: string, options: Options & { refresh?: boolean } = {}): Promise<T> {
  const file = path.join(CACHE, "api", `${sha1(url)}.json`)
  if (!options.refresh && (await exists(file))) return JSON.parse(await readFile(file, "utf8")) as T
  const data = (await (await get(url, options)).json()) as T
  await write(file, JSON.stringify(data))
  return data
}

/** Writes through a `.part` file so a cut-off run never leaves half a picture that looks finished. */
export async function write(file: string, data: Buffer | string) {
  await mkdir(path.dirname(file), { recursive: true })
  const part = `${file}.part`
  await writeFile(part, data)
  await rename(part, file)
}

export async function download(url: string, file: string, options: Options = {}) {
  if (await exists(file)) return false
  const response = await get(url, options)
  const buffer = Buffer.from(await response.arrayBuffer())
  const expected = Number(response.headers.get("content-length"))
  if (expected && buffer.length !== expected) throw new Error(`short read ${buffer.length}/${expected} ${url}`)
  await write(file, buffer)
  return true
}

/** `.env.local` (UNSPLASH_ACCESS_KEY, PEXELS_API_KEY): tsx doesn't load it the way Next does. Values already in the environment win. */
export function loadEnvLocal() {
  try {
    for (const line of readFileSync(path.join(ROOT, ".env.local"), "utf8").split(/\r?\n/)) {
      const match = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line)
      if (match && !(match[1] in process.env)) process.env[match[1]] = match[2].replace(/^["']|["']$/g, "")
    }
  } catch {
    // no .env.local: every provider that needs a key is skipped
  }
}
