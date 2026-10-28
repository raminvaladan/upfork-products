import { z } from "zod"

/**
 * Which collapsible sidebar groups are closed (§10.1: "collapsible groups remember state"). Saved like the
 * appearance — localStorage plus a cookie the (app) layout reads — so a closed group is closed in the first paint too.
 * Shared by server and client code.
 */
export const NAV_STATE_KEY = "meridian-nav"

const schema = z.array(z.string().max(32)).max(16).catch([])

export function parseNavState(raw: string | null | undefined): string[] {
  if (!raw) return []
  try {
    return schema.parse(JSON.parse(raw))
  } catch {
    try {
      return schema.parse(JSON.parse(decodeURIComponent(raw)))
    } catch {
      return []
    }
  }
}

export function serializeNavState(collapsed: string[]) {
  return JSON.stringify(collapsed)
}
