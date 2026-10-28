/**
 * The command palette's "Recent" group (§10.3): the last pages visited, newest first, kept in localStorage only
 * (nothing the server needs). Paths without query strings, so the global period/entity never duplicates an entry.
 */

const KEY = "meridian-recent"
const LIMIT = 5

export function readRecentPages(): string[] {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "[]")
    return Array.isArray(parsed) ? parsed.filter((entry): entry is string => typeof entry === "string").slice(0, LIMIT) : []
  } catch {
    return []
  }
}

export function rememberPage(pathname: string) {
  try {
    const next = [pathname, ...readRecentPages().filter((entry) => entry !== pathname)].slice(0, LIMIT + 1)
    window.localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    // storage blocked: the palette simply shows no recent pages
  }
}
