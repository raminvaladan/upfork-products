import { readFile } from "node:fs/promises"
import path from "node:path"

import { ROOT, exists, write } from "./net"
import type { Candidate } from "../providers/types"

export const LOCK_FILE = path.join(ROOT, "scripts/images/images.lock.json")

/** What was chosen for one slot: everything needed to fetch it again and to credit it, with no cache. */
export type LockEntry = {
  provider: Candidate["provider"]
  /** Wikimedia "File:Name.jpg", or the provider's id. */
  source: string
  title: string
  pageUrl: string
  width: number
  height: number
  thumb: string
  original: string
  author: string
  authorUrl: string | null
  licence: string
  licenceUrl: string | null
  download?: string
  /** Where the eye should land, 0 to 1 from the left and the top. Mobile crops and `object-position` use it. */
  focal: [number, number]
  /** Optional crop of the source, as fractions: [left, top, width, height]. Used when a picture is reused under a different crop. */
  crop?: [number, number, number, number]
  alt: { en: string; fa: string }
  /** Set when this slot reuses another slot's picture because no good one was found. */
  reuse?: boolean
}

export type Lock = Record<string, LockEntry>

export async function readLock(): Promise<Lock> {
  return (await exists(LOCK_FILE)) ? (JSON.parse(await readFile(LOCK_FILE, "utf8")) as Lock) : {}
}

export async function writeLock(lock: Lock) {
  const sorted = Object.fromEntries(Object.entries(lock).sort(([a], [b]) => a.localeCompare(b)))
  await write(LOCK_FILE, `${JSON.stringify(sorted, null, 2)}\n`)
}
