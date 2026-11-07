import { ApiError } from "./errors"
import type { ApiErrorCode } from "./errors"

/**
 * The service layer's plumbing. Every service is an interface with two adapters: a mock one over the seeded book, which
 * simulates a network, and an HTTP one. Going live means setting NEXT_PUBLIC_API_MODE=http and answering the requests
 * `httpAdapter` sends; the pages, hooks and types stay as they are (brief §0.1).
 */

export { ApiError, type ApiErrorCode }

/** The mock backend, loaded on first use. A chunk of its own; see DECISIONS P2a.3 before importing it any other way. */
export const loadBook = () => import("@/lib/mock/runtime")
export type Book = Awaited<ReturnType<typeof loadBook>>

// ---- Simulated network ------------------------------------------------------------------------------------------------

export type NetworkOptions = {
  /** A wait between these, in ms. */
  latency: readonly [number, number]
  /** The share of calls that fail, 0 to 1, to demo error states. */
  errorRate: number
}

const NETWORK_KEY = "karvan:demo-network"
const parseLatency = (value: string | undefined): readonly [number, number] => {
  const match = /^(\d+)-(\d+)$/.exec(value ?? "")
  return match ? [Number(match[1]), Number(match[2])] : [150, 600]
}

const defaults: NetworkOptions = { latency: parseLatency(process.env.NEXT_PUBLIC_DEMO_LATENCY), errorRate: 0 }
let options: NetworkOptions | null = null

function currentOptions(): NetworkOptions {
  if (options) return options
  options = defaults
  try {
    const saved = typeof window === "undefined" ? null : window.localStorage.getItem(NETWORK_KEY)
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<NetworkOptions>
      options = { ...defaults, ...parsed }
    }
  } catch {
    // Storage blocked or a bad value: the defaults are fine.
  }
  return options
}

/** The Demo Navigator's switches. Kept across pages so an error state can be walked through. */
export function configureNetwork(next: Partial<NetworkOptions>) {
  options = { ...currentOptions(), ...next }
  try {
    window.localStorage.setItem(NETWORK_KEY, JSON.stringify(options))
  } catch {
    // Works for this page view anyway.
  }
  // A page already on screen shows or drops its designed error at once.
  if (typeof window !== "undefined") window.dispatchEvent(new Event("karvan:network-changed"))
}

export const networkOptions = () => currentOptions()

// Another tab (the Demo Navigator open in one, the console in another) changed the switches: read them again here (P7a).
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== NETWORK_KEY) return
    options = null
    window.dispatchEvent(new Event("karvan:network-changed"))
  })
}

let calls = 0

/** A wait and perhaps a failure, in the browser only: the server and tests read the book directly. */
async function simulateNetwork(name: string) {
  if (typeof window === "undefined") return
  const { latency, errorRate } = currentOptions()
  const [min, max] = latency
  calls += 1
  // Seeded, so a demo of the error state behaves the same way each time.
  const roll = ((calls * 2654435761) >>> 0) / 4294967296
  if (max > 0) await new Promise((resolve) => setTimeout(resolve, min + roll * (max - min)))
  if (errorRate > 0 && roll < errorRate) throw new ApiError("network", `Simulated failure: ${name}`)
}

/** A read or a write against the book, behind the simulated network. */
export async function withBook<T>(name: string, run: (book: Book) => T | Promise<T>): Promise<T> {
  await simulateNetwork(name)
  return run(await loadBook())
}

// ---- Choosing an adapter --------------------------------------------------------------------------------------------------

type AnyApi = Record<string, (...args: never[]) => Promise<unknown>>

/**
 * The real thing's stand-in: `POST <NEXT_PUBLIC_API_URL>/<domain>/<method>` with the arguments as JSON, answered with the same
 * shapes the mock returns. Replace it per service if a backend prefers REST.
 */
function httpAdapter<T extends AnyApi>(domain: string): T {
  return new Proxy({} as T, {
    get: (_, method: string) => async (...args: unknown[]) => {
      const base = process.env.NEXT_PUBLIC_API_URL
      if (!base) throw new ApiError("not_configured", "NEXT_PUBLIC_API_URL is not set")
      const response = await fetch(`${base}/${domain}/${method}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(args),
      })
      if (!response.ok) throw new ApiError(response.status === 404 ? "not_found" : "network", `${domain}.${method}: ${response.status}`)
      return response.json()
    },
  })
}

/** A service: its mock adapter, or the HTTP one when the app is pointed at a real backend. */
export function service<T extends AnyApi>(domain: string, mockAdapter: T): T {
  return process.env.NEXT_PUBLIC_API_MODE === "http" ? httpAdapter<T>(domain) : mockAdapter
}

// ---- Lists ---------------------------------------------------------------------------------------------------------------

export type Page<T> = { items: T[]; total: number; page: number; pageSize: number; pageCount: number }

export type ListQuery<T> = {
  /** Matches any string or `{ en, fa }` field, case-insensitively. */
  search?: string
  /** Exact matches. An array means any of its values. */
  filter?: { [K in keyof T]?: T[K] | readonly T[K][] }
  sort?: { by: keyof T & string; direction?: "asc" | "desc" }
  page?: number
  /** 0 returns everything. */
  pageSize?: number
}

const searchableText = (value: unknown): string => {
  if (typeof value === "string") return value
  if (typeof value === "number") return String(value)
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const text = value as Record<string, unknown>
    if (typeof text.en === "string" && typeof text.fa === "string") return `${text.en} ${text.fa}`
  }
  return ""
}

/** Search, filter, sort and page any rows. The DataTable (P7a) can do this on the server's behalf the same way. */
export function paginate<T extends object>(rows: readonly T[], query: ListQuery<T> = {}): Page<T> {
  let result = [...rows]
  if (query.search) {
    const needle = query.search.toLocaleLowerCase()
    result = result.filter((row) => Object.values(row).some((value) => searchableText(value).toLocaleLowerCase().includes(needle)))
  }
  if (query.filter) {
    for (const [key, wanted] of Object.entries(query.filter)) {
      if (wanted === undefined) continue
      result = result.filter((row) => {
        const value = (row as Record<string, unknown>)[key]
        return Array.isArray(wanted) ? wanted.includes(value) : value === wanted
      })
    }
  }
  if (query.sort) {
    const { by, direction = "asc" } = query.sort
    const sign = direction === "asc" ? 1 : -1
    result.sort((a, b) => {
      const left = a[by]
      const right = b[by]
      if (typeof left === "number" && typeof right === "number") return (left - right) * sign
      return String(left).localeCompare(String(right)) * sign
    })
  }
  const pageSize = query.pageSize ?? 25
  const page = Math.max(1, query.page ?? 1)
  const items = pageSize === 0 ? result : result.slice((page - 1) * pageSize, page * pageSize)
  return { items, total: result.length, page, pageSize, pageCount: pageSize === 0 ? 1 : Math.max(1, Math.ceil(result.length / pageSize)) }
}
