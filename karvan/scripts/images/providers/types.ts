export type Provider = "wikimedia" | "openverse" | "unsplash" | "pexels"

export type Candidate = {
  provider: Provider
  /** Wikimedia: "File:Name.jpg". Others: the provider's own id. */
  id: string
  title: string
  pageUrl: string
  width: number
  height: number
  /** About 330 px wide, for the contact sheet. */
  thumb: string
  /** The original file; Wikimedia thumbnails at other widths are derived from `thumb`. */
  original: string
  author: string
  authorUrl: string | null
  licence: string
  licenceUrl: string | null
  description: string
  categories: string[]
  /** Wikimedia's own marks: quality, featured, potd, poty, valued. */
  assessed: string[]
  query: string
  /** Unsplash only: the endpoint their guidelines ask us to call for a photo we use. */
  download?: string
}

export type SearchOptions = { minWidth: number; limit: number; refresh: boolean }

export interface ImageProvider {
  name: Provider
  /** False when it needs a key that isn't set. */
  enabled(): boolean
  search(query: string, options: SearchOptions): Promise<Candidate[]>
}
