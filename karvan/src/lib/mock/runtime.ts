import { readOverlay, overlayVersion } from "@/lib/api/overlay-store"
import { demoToday, type ISODate } from "@/lib/clock"

import * as bodies from "./bodies"
import { byId, dbFor, type Db } from "./db"
import * as mutations from "./mutations"
import { applyOverlay } from "./overlay"
import * as catalog from "./selectors/catalog"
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

export { bodies, byId, catalog, core, dashboard, mutations, ops }
