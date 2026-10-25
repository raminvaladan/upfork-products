// MapLibre runs its tile work in a separate worker file that bundlers don't ship. Copy it next to the app
// (public/maplibre/) so it loads from your own origin — no CDN at runtime. Runs on install, dev and build.
import { copyFileSync, mkdirSync, existsSync, statSync } from "node:fs"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"

const require = createRequire(import.meta.url)
const src = join(dirname(require.resolve("maplibre-gl/package.json")), "dist", "maplibre-gl-worker.mjs")
const dir = join(process.cwd(), "public", "maplibre")
const dest = join(dir, "maplibre-gl-worker.mjs")
mkdirSync(dir, { recursive: true })
if (!existsSync(dest) || statSync(dest).size !== statSync(src).size) copyFileSync(src, dest)
