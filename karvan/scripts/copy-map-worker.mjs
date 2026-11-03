#!/usr/bin/env node
// maplibre-gl 6 needs its worker from our own origin under Next 16 (UpFork L-B0WD). It's generated, so it's copied on install and build, not committed.
import { copyFileSync, existsSync, mkdirSync } from "node:fs"
import { join } from "node:path"

const from = join("node_modules", "maplibre-gl", "dist", "maplibre-gl-worker.mjs")
const to = join("public", "maplibre")
if (!existsSync(from)) {
  console.error(`copy-map-worker: ${from} is missing; run pnpm install`)
  process.exit(1)
}
mkdirSync(to, { recursive: true })
copyFileSync(from, join(to, "maplibre-gl-worker.mjs"))
