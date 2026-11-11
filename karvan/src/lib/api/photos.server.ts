import "server-only"

import creditsFile from "@/lib/mock/credits.json"
import metaFile from "@/lib/mock/image-meta.json"
import { resolvePhoto, type ResolvedPhoto } from "@/lib/mock/photos"
import type { Locale } from "@/lib/i18n/locales"
import type { CreditsData, PhotoCredit } from "@/lib/photo-credits"
import type { LocalizedText, PhotoId } from "@/lib/schemas/common"

/**
 * What only the server knows about a picture: its alt text in both languages and who took it. A page resolves the picture
 * here and hands the client component a string, so no client bundle carries `image-meta.json` or `credits.json`
 * (`pnpm images:check --bundle` proves it on the production build).
 */

type Meta = { alt: LocalizedText; credit: string }
const meta = metaFile as unknown as Record<string, Meta>
const credits = creditsFile as unknown as CreditsData
const byKey = new Map(credits.photos.map((photo) => [photo.key, photo]))

/** The alt text for a picture, in the language of the page. An empty string for a slot with no picture yet. */
export const photoAlt = (id: PhotoId, locale: Locale) => meta[id]?.alt[locale] ?? ""

/** `resolvePhoto` with the alt text filled in, for a server component. */
export function resolvePhotoServer(id: PhotoId): ResolvedPhoto {
  return { ...resolvePhoto(id), alt: meta[id]?.alt ?? null }
}

export const photoCredit = (id: PhotoId): PhotoCredit | null => {
  const key = meta[id]?.credit
  return key ? (byKey.get(key) ?? null) : null
}

/** Everything `/credits` shows. */
export const creditsPage = (): CreditsData => credits

/** Every photograph the site has, as the console's picker lists them (P7c's `/api/photos`): id, category, size and alt in both languages. */
export function photoLibrary() {
  const all = metaFile as unknown as Record<string, { category: string; width: number; height: number; alt: LocalizedText }>
  return Object.entries(all).map(([id, item]) => ({ id, category: item.category, width: item.width, height: item.height, alt: item.alt }))
}
