import { getJson } from "../lib/net"
import { firstLink, isAllowedLicence, plain } from "../lib/licence"

import type { Candidate, ImageProvider, SearchOptions } from "./types"

const API = "https://commons.wikimedia.org/w/api.php"
const QUALITY = "haswbstatement:P6731=Q63348049|Q63348069" // quality image | featured picture

/** Things that are never a travel photograph, however well they match the words. */
const REJECT = /\b(map|maps|flag|flags|logo|coat of arms|stamp|postcard|poster|diagram|plan|drawing|painting|illustration|engraving|lithograph|print|collage|montage|hdr|panoramic mosaic|cartoon|icon|screenshot|sign|signage|currency|banknote|coin|portrait|president|king|queen|emperor|prime minister|military|army|soldier|tank|navy|warship|missile|bomb|war|protest|demonstration|memorial plaque)\b/i

type Page = {
  index?: number
  title: string
  imageinfo?: {
    url: string
    thumburl?: string
    descriptionurl: string
    width: number
    height: number
    mime: string
    extmetadata?: Record<string, { value?: string }>
  }[]
}

function toCandidate(page: Page, query: string): Candidate | null {
  const info = page.imageinfo?.[0]
  if (!info || info.mime !== "image/jpeg" || !info.thumburl) return null
  const meta = info.extmetadata ?? {}
  const licence = plain(meta.LicenseShortName?.value)
  if (!isAllowedLicence(licence)) return null
  const artistHtml = meta.Artist?.value
  const author = plain(artistHtml) || plain(meta.Credit?.value)
  if (!author || /^unknown/i.test(author)) return null
  const categories = plain(meta.Categories?.value).split("|").filter(Boolean)
  const description = plain(meta.ImageDescription?.value).slice(0, 400)
  const title = page.title.replace(/^File:/, "")
  if (REJECT.test(title) || categories.some((c) => /black and white|hdr|panoramas? of|collage|photomontage|flags? of|maps? of/i.test(c))) return null
  return {
    provider: "wikimedia",
    id: page.title,
    title,
    pageUrl: info.descriptionurl,
    width: info.width,
    height: info.height,
    thumb: info.thumburl,
    original: info.url,
    author: author.slice(0, 160),
    authorUrl: firstLink(artistHtml, info.descriptionurl),
    licence,
    licenceUrl: plain(meta.LicenseUrl?.value) || null,
    description,
    categories: categories.slice(0, 12),
    assessed: plain(meta.Assessments?.value).split("|").filter(Boolean),
    query,
  }
}

async function run(search: string, limit: number, refresh: boolean) {
  const url = new URL(API)
  const params = {
    action: "query",
    format: "json",
    generator: "search",
    gsrsearch: search,
    gsrnamespace: "6",
    gsrlimit: String(limit),
    prop: "imageinfo",
    iiprop: "url|size|mime|extmetadata",
    iiurlwidth: "330",
    iiextmetadatafilter: "ImageDescription|Artist|LicenseShortName|LicenseUrl|Credit|Categories|Assessments",
  }
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  const data = await getJson<{ query?: { pages?: Record<string, Page> } }>(url.toString(), { refresh })
  return Object.values(data.query?.pages ?? {}).sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
}

export const wikimedia: ImageProvider = {
  name: "wikimedia",
  enabled: () => true,
  async search(query: string, { minWidth, limit, refresh }: SearchOptions) {
    // Quality and featured pictures first, then anything wide enough; the sheet shows the best six.
    const [assessed, plainHits] = [await run(`${query} ${QUALITY}`, limit, refresh), await run(`${query} filew:>${minWidth - 1}`, limit, refresh)]
    const seen = new Set<string>()
    const out: Candidate[] = []
    for (const page of [...assessed, ...plainHits]) {
      if (seen.has(page.title)) continue
      seen.add(page.title)
      const candidate = toCandidate(page, query)
      if (candidate && candidate.width >= minWidth) out.push(candidate)
    }
    return out
  },
}

/** The URL of a Wikimedia thumbnail at another standard width (330, 500, 960, 1280, 1920, 3840), derived from the one the API gave. */
export function wikimediaAtWidth(candidate: Pick<Candidate, "thumb" | "original" | "width">, width: number) {
  if (candidate.width <= width) return candidate.original
  return candidate.thumb.replace(/\/\d+px-/, `/${width}px-`).replace(/\?.*$/, "")
}
