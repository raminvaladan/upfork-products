/**
 * Where to go after signing in: `?next=` is a path on this site, or nothing. Anything a browser could read as another site is
 * refused: `//evil.example` and `/\evil.example` (a browser treats a backslash as a slash), `https://…`, `javascript:` and any
 * scheme, control characters, and each of those percent-encoded once or more. The result never carries a locale: the router
 * adds the page's own, so a Persian visitor stays Persian.
 *
 * The path is checked twice: as typed, and again as it will be used, after `URL` has resolved its dot segments and the locale is off.
 * `/x/..//evil.example` and `/fa//evil.example` pass the first look and come out as `//evil.example`, which a browser reads as
 * another site (LESSONS P5b.14).
 */

const BASE = "https://karvan.invalid"
const MAX_DECODES = 4

/** Decodes until nothing changes, so `%252F%252F` can't hide two slashes behind two layers. Null when it can't be decoded. */
function fullyDecoded(value: string): string | null {
  let current = value
  for (let round = 0; round < MAX_DECODES; round++) {
    let next: string
    try {
      next = decodeURIComponent(current)
    } catch {
      return null
    }
    if (next === current) return current
    current = next
  }
  return null
}

/** One leading slash, then anything but a second slash or a backslash: a path, never another site. */
const ONE_SLASH = /^\/(?![/\\])/

export function safeNext(raw: string | null | undefined): string | null {
  if (!raw || raw.length > 512) return null
  const decoded = fullyDecoded(raw.trim())
  if (decoded === null) return null
  // Only a path, with no control characters or spaces at the start.
  if (!ONE_SLASH.test(decoded) || /[\\\u0000-\u001f\u007f]/.test(decoded)) return null
  let url: URL
  try {
    url = new URL(decoded, BASE)
  } catch {
    return null
  }
  if (url.origin !== BASE) return null
  const path = url.pathname.replace(/^\/fa(?=\/|$)/, "") || "/"
  // Again, on what will be used: resolving `..` or taking off the locale can leave two slashes in front.
  if (!ONE_SLASH.test(path)) return null
  // The sign-in pages themselves would send someone round in a circle.
  if (/^\/(login|register|forgot-password|reset-password|verify-email|two-factor|magic-link)(\/|$)/.test(path)) return null
  return `${path}${url.search}${url.hash}`
}

/** `/login?next=…` for a path, so a guard and a header link build it the same way. */
export const loginHref = (next: string | null, page = "/login") => {
  const safe = safeNext(next)
  return safe && safe !== "/" ? `${page}?next=${encodeURIComponent(safe)}` : page
}
