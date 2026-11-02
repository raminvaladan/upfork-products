/** The licences this template may redistribute with a credit (docs/PHASES.md, P2b rules): CC0, public domain, CC BY, CC BY-SA. Never NC or ND. */
const ALLOWED = [/^unsplash license$/i, /^pexels license$/i, /^cc0\b/i, /^cc[- ]by(?:[- ]sa)?\b/i, /^public domain\b/i, /^pd\b/i, /^pd-/i]
const FORBIDDEN = /(?:^|[-\s])(?:nc|nd)(?:[-\s]|$)/i

export function isAllowedLicence(name: string) {
  const text = name.trim()
  return ALLOWED.some((pattern) => pattern.test(text)) && !FORBIDDEN.test(text)
}

/** The licence as a family, for the counts: "CC BY-SA 4.0" and "CC BY-SA 3.0" are both "CC BY-SA". */
export function licenceFamily(name: string) {
  const text = name.trim()
  if (/^cc0\b/i.test(text)) return "CC0"
  if (/^cc[- ]by[- ]sa\b/i.test(text)) return "CC BY-SA"
  if (/^cc[- ]by\b/i.test(text)) return "CC BY"
  return "Public domain"
}

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", "#39": "'" }

/** Wikimedia's metadata is HTML. We want the words, and the first link as the author's page. */
export function plain(html: string | undefined) {
  return (html ?? "")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&(#?\w+);/g, (match, name: string) => ENTITIES[name] ?? (name.startsWith("#x") ? String.fromCodePoint(parseInt(name.slice(2), 16)) : name.startsWith("#") ? String.fromCodePoint(Number(name.slice(1))) : match))
    .replace(/\s+/g, " ")
    .trim()
}

export function firstLink(html: string | undefined, base: string) {
  const match = /href="([^"]+)"/i.exec(html ?? "")
  if (!match) return null
  const href = match[1].replace(/&amp;/g, "&")
  try {
    return new URL(href, base).toString()
  } catch {
    return null
  }
}
