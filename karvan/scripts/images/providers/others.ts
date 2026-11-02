import { get, getJson } from "../lib/net"
import { isAllowedLicence } from "../lib/licence"

import type { Candidate, ImageProvider, SearchOptions } from "./types"

/**
 * Openverse needs no key but is slow and flaky from this network; Unsplash and Pexels need keys (`UNSPLASH_ACCESS_KEY`,
 * `PEXELS_API_KEY` in `.env.local`) and are skipped without them. Brief §6.2 order: Unsplash, Pexels, Openverse, Wikimedia.
 * None of the three has been exercised against the live service from this machine (docs/PROGRESS.md, P2b).
 */

type OpenverseHit = {
  id: string
  title: string
  url: string
  thumbnail: string
  creator: string | null
  creator_url: string | null
  license: string
  license_version: string
  license_url: string | null
  foreign_landing_url: string
  width: number | null
  height: number | null
  tags?: { name: string }[]
}

export const openverse: ImageProvider = {
  name: "openverse",
  enabled: () => true,
  async search(query, { minWidth, limit, refresh }: SearchOptions) {
    const url = new URL("https://api.openverse.org/v1/images/")
    url.searchParams.set("q", query)
    url.searchParams.set("license", "cc0,pdm,by,by-sa")
    url.searchParams.set("size", "large")
    url.searchParams.set("page_size", String(limit))
    const data = await getJson<{ results: OpenverseHit[] }>(url.toString(), { refresh, retries: 1, timeoutMs: 30_000 })
    const out: Candidate[] = []
    for (const hit of data.results) {
      if (!hit.creator || !hit.width || !hit.height || hit.width < minWidth) continue
      const licence = hit.license === "cc0" ? "CC0 1.0" : hit.license === "pdm" ? "Public domain" : `CC ${hit.license.toUpperCase()} ${hit.license_version}`
      if (!isAllowedLicence(licence)) continue
      out.push({
        provider: "openverse",
        id: hit.id,
        title: hit.title || hit.id,
        pageUrl: hit.foreign_landing_url,
        width: hit.width,
        height: hit.height,
        thumb: hit.thumbnail,
        original: hit.url,
        author: hit.creator,
        authorUrl: hit.creator_url,
        licence,
        licenceUrl: hit.license_url,
        description: (hit.tags ?? []).map((tag) => tag.name).join(", ").slice(0, 400),
        categories: [],
        assessed: [],
        query,
      })
    }
    return out
  },
}

type UnsplashHit = {
  id: string
  width: number
  height: number
  alt_description: string | null
  description: string | null
  urls: { raw: string; small: string }
  user: { name: string; links: { html: string } }
  links: { html: string; download_location: string }
}

export const unsplash: ImageProvider = {
  name: "unsplash",
  enabled: () => Boolean(process.env.UNSPLASH_ACCESS_KEY),
  async search(query, { minWidth, limit, refresh }: SearchOptions) {
    const url = new URL("https://api.unsplash.com/search/photos")
    url.searchParams.set("query", query)
    url.searchParams.set("orientation", "landscape")
    url.searchParams.set("content_filter", "high")
    url.searchParams.set("per_page", String(limit))
    const data = await getJson<{ results: UnsplashHit[] }>(url.toString(), { refresh, retries: 1, timeoutMs: 20_000, headers: { Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}` } })
    return data.results
      .filter((hit) => hit.width >= minWidth)
      .map((hit) => ({
        provider: "unsplash" as const,
        id: hit.id,
        title: hit.alt_description ?? hit.description ?? hit.id,
        pageUrl: hit.links.html,
        width: hit.width,
        height: hit.height,
        thumb: hit.urls.small,
        original: hit.urls.raw,
        author: hit.user.name,
        authorUrl: hit.user.links.html,
        licence: "Unsplash License",
        licenceUrl: "https://unsplash.com/license",
        description: (hit.description ?? hit.alt_description ?? "").slice(0, 400),
        categories: [],
        assessed: [],
        query,
        // Unsplash's guidelines: call the download endpoint when a photo is used. `fetch full` does, for chosen photos only.
        download: hit.links.download_location,
      }))
  },
}

/** Called once for a chosen Unsplash photo (their API guidelines). */
export async function triggerUnsplashDownload(location: string) {
  await get(location, { headers: { Authorization: `Client-ID ${process.env.UNSPLASH_ACCESS_KEY}` }, retries: 1 })
}

type PexelsHit = {
  id: number
  width: number
  height: number
  url: string
  alt: string
  photographer: string
  photographer_url: string
  src: { original: string; medium: string }
}

export const pexels: ImageProvider = {
  name: "pexels",
  enabled: () => Boolean(process.env.PEXELS_API_KEY),
  async search(query, { minWidth, limit, refresh }: SearchOptions) {
    const url = new URL("https://api.pexels.com/v1/search")
    url.searchParams.set("query", query)
    url.searchParams.set("orientation", "landscape")
    url.searchParams.set("per_page", String(limit))
    const data = await getJson<{ photos: PexelsHit[] }>(url.toString(), { refresh, retries: 1, timeoutMs: 20_000, headers: { Authorization: process.env.PEXELS_API_KEY ?? "" } })
    return data.photos
      .filter((hit) => hit.width >= minWidth)
      .map((hit) => ({
        provider: "pexels" as const,
        id: String(hit.id),
        title: hit.alt || String(hit.id),
        pageUrl: hit.url,
        width: hit.width,
        height: hit.height,
        thumb: hit.src.medium,
        original: hit.src.original,
        author: hit.photographer,
        authorUrl: hit.photographer_url,
        licence: "Pexels License",
        licenceUrl: "https://www.pexels.com/license/",
        description: hit.alt.slice(0, 400),
        categories: [],
        assessed: [],
        query,
      }))
  },
}
