import { blurs } from "../data/media"

const PROPERTY = "/images/property/"
const POOL = "/images/property/pool/"
const AGENTS = "/images/agents/"
const REVIEWERS = "/images/reviewers/"

const isPool = (key: string) => /^(apartment|studio|villa|commercial)-\d{2}$/.test(key)

/** Photos come in two widths: 640 (cards, thumbnails) and 1600 (the detail panel and the lightbox). */
export function photoUrl(key: string, width: 640 | 1600, base = "") {
  return `${base}${isPool(key) ? POOL : PROPERTY}${key}-${width}.webp`
}

export const photoSrcSet = (key: string, base = "") => `${photoUrl(key, 640, base)} 640w, ${photoUrl(key, 1600, base)} 1600w`

export const blurOf = (key: string) => blurs[key]

export const agentPhoto = (id: string, base = "") => `${base}${AGENTS}${id}.webp`
export const reviewerPhoto = (id: string, base = "") => `${base}${REVIEWERS}${id}.webp`
