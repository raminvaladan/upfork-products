/** The shape of `src/lib/mock/credits.json`, written by `pnpm images:build` and read by `/credits` and `docs/CREDITS.md`. Types only. */

export type PhotoCredit = {
  /** `<provider>:<source>`, the same key `image-meta.json` carries on each photo. */
  key: string
  provider: string
  title: string
  author: string
  authorUrl: string | null
  /** The picture's own page, on Wikimedia Commons or wherever it came from. */
  pageUrl: string
  licence: string
  licenceUrl: string | null
  /** "CC BY", "CC BY-SA", "CC0" or "Public domain", for the counts. */
  family: string
  /** CC BY and CC BY-SA ask that changes be indicated. */
  changes: string
  slots: string[]
}

export type OtherCredit = { name: string; what: string; licence: string; licenceUrl: string; url: string; note?: string }

export type CreditsData = {
  /** `placeholders` once `pnpm images:placeholders` has swapped the photographs, so the page can say so. */
  mode: "photos" | "placeholders"
  photos: PhotoCredit[]
  counts: Record<string, number>
  others: OtherCredit[]
}
