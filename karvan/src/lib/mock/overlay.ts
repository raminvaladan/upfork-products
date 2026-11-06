import type { Overlay } from "@/lib/api/overlay-store"
import { buildDeparture } from "@/lib/mock/gen/departures"
import type { Departure } from "@/lib/schemas/catalog"
import type { Booking } from "@/lib/schemas/commerce"

import { applyCollection } from "./apply"
import { byId, type CollectionName, type Db } from "./db"

/** The seed with the visitor's changes on it, as a new Db. The seed itself is never touched, so "Reset" is just dropping them. */

/** "dep_07_20270305" back into a departure: a booking saved days ago can point at one the seed no longer lists (DECISIONS P2a.2). */
function restoreDeparture(db: Db, id: string): Departure | null {
  const match = /^dep_(\d{2})_(\d{4})(\d{2})(\d{2})$/.exec(id)
  if (!match) return null
  const tour = db.tours.find((item) => item.code === Number(match[1]))
  return tour ? buildDeparture(tour, `${match[2]}-${match[3]}-${match[4]}`, db.destinations, id) : null
}

export function applyOverlay(seed: Db, overlay: Overlay): Db {
  const names = Object.keys(overlay.collections) as CollectionName[]
  if (names.length === 0) return seed
  const next = { ...seed } as Db
  for (const name of names) {
    const rows = seed[name] as readonly { id: string }[] | undefined
    const change = overlay.collections[name]
    if (!rows || !change) continue
    ;(next as Record<string, unknown>)[name] = applyCollection(rows, change)
  }
  // Every booking keeps a departure to stand on, even one that has since left the seed's window.
  const missing = new Set((next.bookings as Booking[]).map((booking) => booking.departureId).filter((id) => !byId(next.departures, id)))
  if (missing.size > 0) {
    const restored = [...missing].map((id) => restoreDeparture(next, id)).filter((item): item is Departure => item !== null)
    next.departures = [...next.departures, ...restored].sort((a, b) => a.startDate.localeCompare(b.startDate) || a.id.localeCompare(b.id))
  }
  return next
}
