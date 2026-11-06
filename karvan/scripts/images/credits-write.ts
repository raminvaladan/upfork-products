import { writeFileSync } from "node:fs"
import path from "node:path"

import { ROOT } from "./lib/net"
import { readLock } from "./lib/lock"
import { creditsData, creditsMarkdown } from "./credits"
import { SLOTS } from "./manifest"

/**
 * Writes `docs/CREDITS.md` from the lock and `credits.ts`'s other credits, without fetching or resizing a photograph: for a change to the
 * "Everything else" list (P6a added the map's countries). `pnpm images:check` compares the file with the same function.
 *
 *   npx tsx scripts/images/credits-write.ts
 */
async function main() {
  const lock = await readLock()
  const fresh = creditsData(lock, new Map(SLOTS.filter((slot) => lock[slot.id]).map((slot) => [slot.id, 0])))
  writeFileSync(path.join(ROOT, "docs/CREDITS.md"), creditsMarkdown({ ...fresh, mode: "photos" }))
  console.log("docs/CREDITS.md written")
}

void main()
