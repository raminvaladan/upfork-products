import { addDays, demoToday } from "../../src/lib/clock"
import { buildDb } from "../../src/lib/mock/db"

import { checkInvariants } from "./invariants"

/** `pnpm seed:sweep [days] [step]`: the invariants on every step-th day from today, because a visitor can open the demo on any day. */
const days = Number(process.argv[2] ?? 730)
const step = Number(process.argv[3] ?? 7)
const started = performance.now()
const seen = new Map<string, string[]>()
let checked = 0
for (let offset = 0; offset < days; offset += step) {
  const day = addDays(demoToday(), offset)
  checked += 1
  for (const problem of checkInvariants(buildDb(day))) {
    const kind = problem.replace(/\d{4}-\d{2}-\d{2}|TRV-\w+|dep_\d+_\w+|rfd-\d+|\d+/g, "#")
    seen.set(kind, [...(seen.get(kind) ?? []), `${day}: ${problem}`])
  }
}
const seconds = Math.round((performance.now() - started) / 1000)
console.log(`${checked} days checked in ${seconds} s. ${seen.size === 0 ? "Every number agrees on all of them." : `${seen.size} kinds of problem:`}`)
for (const [, list] of seen) console.log(`  ${list.length} × ${list[0]}`)
if (seen.size > 0) process.exit(1)
