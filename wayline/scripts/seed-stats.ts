import { generateDb } from "../lib/data/seed/generate"
import { resolveDemoNow } from "../lib/data/time"

const { now } = resolveDemoNow(Date.now())
const t0 = performance.now()
const db = generateDb(now)
const t1 = performance.now()
console.log(`generated in ${(t1 - t0).toFixed(0)} ms for now=${new Date(now).toISOString()}`)
for (const [k, v] of Object.entries(db)) if (Array.isArray(v)) console.log(k.padEnd(12), v.length)
const today = db.routes.filter((r) => r.date >= now - 86400000 && r.date <= now)
console.log("today routes", today.length, today.map((r) => `${r.vehicle}:${r.status}`).join(" "))
const statuses: Record<string, number> = {}
for (const o of db.orders) statuses[o.status] = (statuses[o.status] ?? 0) + 1
console.log("order statuses", statuses)
const po: Record<string, number> = {}
for (const p of db.pos) po[p.status] = (po[p.status] ?? 0) + 1
console.log("po statuses", po)
console.log("json size", (JSON.stringify(db).length / 1e6).toFixed(2), "MB")
