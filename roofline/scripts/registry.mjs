#!/usr/bin/env node
/**
 * Writes registry/: what UpFork lists, laid out the way its importer reads a dropped project.
 *
 *   node scripts/registry.mjs        (or: pnpm registry)
 *
 * - registry/components/explorer/…  the explorer as it is (it uses the buyer's own shadcn/ui components);
 * - registry/demos/…                the demos the live preview shows.
 *
 * The photos and style previews stay in public/ at the project's root: the code names their folders
 * ("/images/property/", "/images/agents/", …), which is how UpFork finds them, hosts them and points the code at the
 * hosted copies. Drop the whole project folder (or roofline.zip) on Admin → New product: with registry/ there, only it
 * is listed.
 */
import fs from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const out = path.join(root, "registry")
const from = path.join(root, "components", "explorer")

await fs.rm(out, { recursive: true, force: true })
await fs.cp(from, path.join(out, "components", "explorer"), { recursive: true })

// Each demo wears Roofline's palette while it's on the page: roofline-theme.css scopes it to html.roofline-demo (a
// product's stylesheet may not restyle a whole site), and the demo puts that class on <html> before it paints.
const page = (body) => `// @upfork layout=full-page
import "./roofline-theme.css"
import { useLayoutEffect } from "react"
${body.trim()}
`
const wear = `  useLayoutEffect(() => {
    document.documentElement.classList.add("roofline-demo")
    return () => document.documentElement.classList.remove("roofline-demo")
  }, [])
`
const demos = {
  default: page(`
import { PropertyExplorer } from "@/components/explorer/explorer"

/** The explorer with the demo's 60 listings across 19 cities. */
export default function Demo() {
${wear}  return (
    <div className="h-dvh w-full">
      <PropertyExplorer syncUrl={false} />
    </div>
  )
}
`),
  "new-york": page(`
import { PropertyExplorer } from "@/components/explorer/explorer"

/** A page that opens on one city with a property already open, as a /rent/new-york/chelsea-studio route would. */
export default function Demo() {
${wear}  return (
    <div className="h-dvh w-full">
      <PropertyExplorer syncUrl={false} initialFilters={{ city: "New York" }} initialPropertyId="chelsea-studio" />
    </div>
  )
}
`),
  "your-data": page(`
import { PropertyExplorer } from "@/components/explorer/explorer"
import { listings } from "@/components/explorer/data/listings"

// Your own listings (here a slice of the demo's), your brand, and your handler for visit requests.
const coast = listings.filter((l) => ["Dubai", "Barcelona", "Lisbon", "Cape Town"].includes(l.city))

export default function Demo() {
${wear}  return (
    <div className="h-dvh w-full">
      <PropertyExplorer
        listings={coast}
        brand="Coastline Homes"
        storagePrefix="coastline"
        syncUrl={false}
        initialFilters={{ sortBy: "price-desc" }}
        onRequestVisit={async (request) => {
          await new Promise((resolve) => setTimeout(resolve, 700))
          console.info("Visit requested", request)
        }}
      />
    </div>
  )
}
`),
}
await fs.mkdir(path.join(out, "demos"), { recursive: true })
// The demos show Roofline's own palette; installed, the explorer follows the buyer's shadcn/ui theme.
const globals = await fs.readFile(path.join(root, "app", "globals.css"), "utf8")
const block = (selector) => globals.slice(globals.indexOf(`${selector} {`), globals.indexOf("}", globals.indexOf(`${selector} {`)) + 1)
await fs.writeFile(
  path.join(out, "demos", "roofline-theme.css"),
  `/* The demos' palette: Roofline's emerald theme. Demo-only, never installed: in your app the explorer uses your own
   shadcn/ui theme. For this exact look, copy the variables into your globals.css as :root { … } and .dark { … }. */
${block(":root").replace(":root {", "html.roofline-demo {")}

${block(".dark").replace(".dark {", "html.roofline-demo.dark {")}
`,
)
for (const [name, code] of Object.entries(demos)) await fs.writeFile(path.join(out, "demos", `${name}.tsx`), code)

let chars = 0
let files = 0
for await (const f of fs.glob("**/*", { cwd: out, withFileTypes: true })) {
  if (!f.isFile()) continue
  files += 1
  chars += (await fs.readFile(path.join(f.parentPath, f.name), "utf8")).length
}
console.log(`registry/: ${files} files, ${chars.toLocaleString("en")} characters (UpFork's cap is 400,000)`)
