import { createHash } from "node:crypto"

import { formatDay, formatInstant } from "../../src/lib/format"
import { buildDb } from "../../src/lib/mock/db"

/** Prints the book's fingerprint for a day, for the determinism test: `tsx scripts/seed/hash.ts 2026-11-02`. */
const day = process.argv[2] as string
const db = buildDb(day)
const hash = createHash("sha256").update(JSON.stringify(db)).digest("hex")
console.log(
  JSON.stringify({
    hash,
    offset: new Date("2026-01-15T12:00:00Z").getTimezoneOffset(),
    formatted: [formatDay("en", day, "long"), formatDay("fa", day, "long"), formatInstant("en", "2026-11-02T21:30:00.000Z"), formatInstant("fa", "2026-11-02T21:30:00.000Z")],
  }),
)
