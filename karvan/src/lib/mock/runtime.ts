import { readOverlay, overlayVersion } from "@/lib/api/overlay-store"
import { demoToday, nowInstant, type ISODate } from "@/lib/clock"

import * as bodies from "./bodies"
import { byId, dbFor, type Db } from "./db"
import * as mutations from "./mutations"
import { applyOverlay } from "./overlay"
import * as catalog from "./selectors/catalog"
import * as catalogAdmin from "./selectors/catalog-admin"
import * as core from "./selectors/core"
import * as dashboard from "./selectors/dashboard"
import * as ops from "./selectors/console"

/**
 * The whole mock backend, and the one thing the service layer imports. Services take it with a dynamic `import()`, so it is a
 * chunk of its own: a client component that imports a service doesn't pay for it until a hook really asks (DECISIONS P2a.3).
 *
 * On the server `live()` is the seed. In the browser it's the seed plus the visitor's overlay. Same call, same shapes (B3).
 */

let cached: { today: ISODate; version: number; db: Db } | undefined

export function live(): Db {
  const today = demoToday()
  const version = overlayVersion()
  if (cached?.today === today && cached.version === version) return cached.db
  const db = applyOverlay(dbFor(today), readOverlay())
  cached = { today, version, db }
  return db
}

let shown: { from: Db; ids: string; db: Db } | undefined

/**
 * The book as the public site reads it (P7c): only the tours on sale now. A draft, an archived tour or one scheduled for later is the console's
 * alone. With every tour on sale (the seed) it is the live book itself, so the selectors' caches are shared.
 */
export function site(): Db {
  const db = live()
  const now = nowInstant()
  const tours = db.tours.filter((tour) => core.onSale(tour, now))
  if (tours.length === db.tours.length) return db
  const ids = tours.map((tour) => tour.id).join(",")
  if (shown?.from === db && shown.ids === ids) return shown.db
  shown = { from: db, ids, db: { ...db, tours } }
  return shown.db
}

export { bodies, byId, catalog, catalogAdmin, core, dashboard, mutations, ops }
