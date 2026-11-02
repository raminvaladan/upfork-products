import { Avatar, Style } from "@dicebear/core"
import lorelei from "@dicebear/styles/lorelei.json"

/**
 * `/api/avatar/<seed>.svg`: a person's avatar, drawn on the server from the seed (brief §6.6). The style is Lorelei by Lisa
 * Wischofsky (CC0, credited in docs/CREDITS.md), kept off the client entirely: its definition is 118 KB of paths. The same
 * seed is the same face for ever, so the answer is cached for a year. No real person's photograph is ever attached to a name.
 */
const style = new Style(lorelei)

/** Warm, quiet surfaces so a column of avatars reads as one set, in light and in dark. */
const SURFACES = ["f1e6d3", "ead9c0", "e5decb", "dde5e0", "ecdfd6", "efe0c9", "e3dccf", "d9e2e6"]

const SEED = /^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,63}$/u

export async function GET(_request: Request, context: { params: Promise<{ seed: string }> }) {
  const { seed: raw } = await context.params
  let seed: string
  try {
    seed = decodeURIComponent(raw).replace(/\.svg$/i, "")
  } catch {
    return new Response("Bad seed", { status: 400 })
  }
  if (!SEED.test(seed)) return new Response("Bad seed", { status: 400 })
  const svg = new Avatar(style, { seed, size: 128, backgroundColor: SURFACES }).toString()
  return new Response(svg, {
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
      "X-Content-Type-Options": "nosniff",
    },
  })
}
