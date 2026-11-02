import type { DESTINATION_PHOTO_SLOTS } from "@/lib/schemas/vocabulary"
import type { LocalizedText, PhotoId } from "@/lib/schemas/common"

/**
 * Photo slots. The book holds ids only; `resolvePhoto` turns an id into a picture. **This is the stub P2b replaces**: until
 * `src/lib/mock/image-meta.json` exists every slot answers with the one placeholder, so nothing else has to change on the day
 * the photographs arrive. The id convention, and scripts/seed/photo-slots.json, tell P2b exactly what to fetch.
 *
 *   dest-<destination slug>-<cover|landmark|street|food|nature|aerial>
 *   style-<travel style>       stay-<type>-<n>           activity-<extra name>
 *   journal-<post slug>        hero-<n>                  auth-<screen>
 *   about-<n>                  deal-<n>                  system-<screen>
 */
export type ResolvedPhoto = {
  id: PhotoId
  src: string
  width: number
  height: number
  /** A tiny inline picture for the blur-up, once P2b writes it. */
  blurDataURL: string | null
  /** Shown while it loads. */
  dominant: string | null
  alt: LocalizedText | null
  /** False until P2b has this slot. */
  ready: boolean
}

export const destinationPhotoId = (slug: string, slot: (typeof DESTINATION_PHOTO_SLOTS)[number]) => `dest-${slug}-${slot}`

export function resolvePhoto(id: PhotoId): ResolvedPhoto {
  return { id, src: "/images/placeholder.svg", width: 1600, height: 1067, blurDataURL: null, dominant: null, alt: null, ready: false }
}
