import type { DESTINATION_PHOTO_SLOTS } from "@/lib/schemas/vocabulary"
import type { LocalizedText, PhotoId } from "@/lib/schemas/common"

import lite from "./image-lite.json"

/**
 * Photo slots. The book holds ids only; `resolvePhoto` turns an id into a picture.
 *
 *   dest-<destination slug>-<cover|landmark|street|food|nature|aerial>
 *   style-<travel style>       stay-<type>-<n>           activity-<extra name>
 *   journal-<post slug>        hero-<n>                  auth-<screen>
 *   about-<n>                  deal-<n>                  system-<screen>
 *
 * **This file is the only door a client component may use, so it carries only what a picture needs to be laid out and
 * to fade in without a jump:** size, dominant colour, a 4 x 3 grid of colours for the blur, and the focal point. That is
 * 60 characters a picture. The alt text in both languages, the credits and everything else live in `image-meta.json`,
 * which only the server reads (`lib/api/photos.server.ts`): a client bundle never carries them (`pnpm images:check --bundle`).
 */
export type ResolvedPhoto = {
  id: PhotoId
  src: string
  width: number
  height: number
  /** A tiny inline picture for the blur-up, built from the 4 x 3 grid. */
  blurDataURL: string | null
  /** The colour behind the picture while it loads, `#rrggbb`. */
  dominant: string | null
  /** Where the eye should land, in per cent from the left and the top: the `object-position` of every crop. */
  focal: readonly [number, number]
  /** Only the server knows it: see `photoAlt` in `lib/api/photos.server.ts`. */
  alt: LocalizedText | null
  /** False when this slot has no picture yet. */
  ready: boolean
}

export const destinationPhotoId = (slug: string, slot: (typeof DESTINATION_PHOTO_SLOTS)[number]) => `dest-${slug}-${slot}`

/** [width, height, dominant `rrggbb`, 12 cells x 3 hex digits, focal x %, focal y %] */
type Lite = readonly [number, number, string, string, number, number]
const table = lite as unknown as Record<string, Lite>

const FOLDERS: [prefix: string, folder: string][] = [
  ["dest-", "destinations"],
  ["hero-", "heroes"],
  ["style-", "styles"],
  ["stay-", "stays"],
  ["activity-", "activities"],
  ["journal-", "journal"],
  ["auth-", "auth"],
  ["about-", "about"],
  ["deal-", "deals"],
  ["system-", "system"],
]

export function photoFolder(id: PhotoId) {
  return FOLDERS.find(([prefix]) => id.startsWith(prefix))?.[1] ?? "destinations"
}

export const photoSrc = (id: PhotoId) => `/images/${photoFolder(id)}/${id}.webp`

/** The grid as a 4 x 3 SVG, drawn stretched under a CSS blur: about 600 bytes of text instead of a 10 px picture. */
export function blurDataUrl(grid: string) {
  let rects = ""
  for (let i = 0; i < 12; i++) {
    const [r, g, b] = [grid[i * 3], grid[i * 3 + 1], grid[i * 3 + 2]]
    rects += `<rect x='${i % 4}' y='${Math.floor(i / 4)}' width='1.02' height='1.02' fill='%23${r}${r}${g}${g}${b}${b}'/>`
  }
  return `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 4 3' preserveAspectRatio='none'%3E${rects.replace(/</g, "%3C").replace(/>/g, "%3E")}%3C/svg%3E`
}

const cache = new Map<string, ResolvedPhoto>()

export function resolvePhoto(id: PhotoId): ResolvedPhoto {
  const known = cache.get(id)
  if (known) return known
  const row = table[id]
  const photo: ResolvedPhoto = row
    ? { id, src: photoSrc(id), width: row[0], height: row[1], blurDataURL: blurDataUrl(row[3]), dominant: `#${row[2]}`, focal: [row[4], row[5]], alt: null, ready: true }
    : { id, src: "/images/placeholder.svg", width: 1600, height: 1067, blurDataURL: null, dominant: null, focal: [50, 50], alt: null, ready: false }
  cache.set(id, photo)
  return photo
}

/** Ids that have a picture, for the design system and the checks. */
export const photoIds = () => Object.keys(table)
