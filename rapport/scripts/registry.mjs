#!/usr/bin/env node
/**
 * Writes registry/: what UpFork lists, laid out the way its importer reads a dropped project.
 *
 *   node scripts/registry.mjs        (or: npm run registry)
 *
 * - registry/components/contacts/…      the contacts app as it is (tests left out);
 * - registry/components/contacts/ui/…   the shadcn/ui primitives it uses, in their Base UI flavour. They ship inside
 *   the component (imports rewritten to "@/components/contacts/ui/…") because UpFork leaves a project's own
 *   components/ui/* to the buyer's shadcn, which may be the Radix flavour with different props;
 * - registry/lib/contacts.ts            the people (shared by the dashboard's apps);
 * - registry/demos/…                    the demos the live preview shows.
 *
 * The photos stay in public/ at the project's root: the code names their paths ("/images/avatars/…"), which is how
 * UpFork finds them, hosts them and points the code at the hosted copies. Drop the whole project folder (or
 * rapport.zip) on Admin → New product: with registry/ there, only it is listed.
 */
import fs from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const out = path.join(root, "registry")
const appDir = path.join(root, "components", "contacts")
const uiDir = path.join(root, "components", "ui")

const UI_IMPORT = /@\/components\/ui\/([a-z0-9-]+)/g

async function walk(dir) {
  const files = []
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) files.push(...(await walk(full)))
    else files.push(full)
  }
  return files
}

const rewrite = (code) =>
  code.replace(UI_IMPORT, "@/components/contacts/ui/$1")

// The app, and the ui primitives it reaches (directly or through another primitive).
const appFiles = (await walk(appDir)).filter((f) => !/\.(test|spec)\./.test(f) && !/readme/i.test(path.basename(f)))
const needed = new Set()
const queue = []
for (const file of appFiles) {
  for (const m of (await fs.readFile(file, "utf8")).matchAll(UI_IMPORT)) queue.push(m[1])
}
while (queue.length) {
  const name = queue.pop()
  if (needed.has(name)) continue
  needed.add(name)
  const code = await fs.readFile(path.join(uiDir, `${name}.tsx`), "utf8")
  for (const m of code.matchAll(UI_IMPORT)) queue.push(m[1])
}

await fs.rm(out, { recursive: true, force: true })
for (const file of appFiles) {
  const dest = path.join(out, "components", "contacts", path.relative(appDir, file))
  await fs.mkdir(path.dirname(dest), { recursive: true })
  if (/\.(tsx?|css)$/.test(file)) await fs.writeFile(dest, rewrite(await fs.readFile(file, "utf8")))
  else await fs.copyFile(file, dest)
}
// Each primitive keeps only what the app (or another kept primitive) uses: UpFork caps a product at 400,000
// characters, and the unused menu variants, checkbox items and the like are dead weight here.
const UI_NAMED_IMPORT = /import\s*(?:type\s*)?\{([^}]*)\}\s*from\s*"@\/components\/(?:contacts\/)?ui\/([a-z0-9-]+)"/g
const wanted = new Map([...needed].map((n) => [n, new Set()]))
const noteImports = (code) => {
  for (const m of code.matchAll(UI_NAMED_IMPORT)) {
    for (const spec of m[1].split(",")) {
      const name = spec.trim().replace(/^type\s+/, "").split(/\s+as\s+/)[0].trim()
      if (name) wanted.get(m[2])?.add(name)
    }
  }
}
for (const file of appFiles) noteImports(await fs.readFile(file, "utf8"))

/** Splits a shadcn file into top-level chunks (imports, declarations, the export list) by their first line. */
function chunksOf(code) {
  const start = /^(?:export\s+)?(?:async\s+)?(?:function|const|let|type|interface|import)\b|^export\s*\{/
  const chunks = []
  for (const line of code.split("\n")) {
    if (!chunks.length || start.test(line)) chunks.push({ lines: [line] })
    else chunks[chunks.length - 1].lines.push(line)
  }
  return chunks.map((c) => {
    const text = c.lines.join("\n")
    const decl = /^(?:export\s+)?(?:async\s+)?(?:function|const|let|type|interface)\s+([A-Za-z0-9_]+)/.exec(text)?.[1]
    const kind = /^import\b/.test(text) ? "import" : /^export\s*\{/.test(text) ? "exports" : decl ? "decl" : "other"
    return { text, kind, name: decl }
  })
}

const used = (text, name) => new RegExp(`(?<![\\w$.])${name}(?![\\w$])`).test(text)

function prune(code, keep) {
  const chunks = chunksOf(code)
  const decls = chunks.filter((c) => c.kind === "decl")
  const kept = new Set([...keep].filter((n) => decls.some((d) => d.name === n)))
  for (let grew = true; grew; ) {
    grew = false
    for (const d of decls) {
      if (!kept.has(d.name)) continue
      for (const other of decls) {
        if (!kept.has(other.name) && used(d.text.replace(/^[^\n]*/, ""), other.name)) {
          kept.add(other.name)
          grew = true
        }
      }
    }
  }
  const body = decls.filter((d) => kept.has(d.name)).map((d) => d.text)
  const rest = body.join("\n")
  const parts = []
  for (const c of chunks) {
    if (c.kind === "decl") {
      if (kept.has(c.name)) parts.push(c.text)
    } else if (c.kind === "exports") {
      parts.push(`export { ${[...kept].filter((n) => /^export\s*\{[\s\S]*\b/.test(c.text) && used(c.text, n)).join(", ")} }\n`)
    } else if (c.kind === "import") {
      const named = /^import\s*(type\s*)?\{([^}]*)\}\s*from\s*("[^"]+")/.exec(c.text)
      if (named) {
        const specs = named[2].split(",").map((s) => s.trim()).filter(Boolean)
        const live = specs.filter((s) => used(rest, s.replace(/^type\s+/, "").split(/\s+as\s+/).pop().trim()))
        if (live.length) parts.push(`import ${named[1] ?? ""}{ ${live.join(", ")} } from ${named[3]}\n`)
        continue
      }
      const ns = /^import\s+(?:\*\s+as\s+)?([A-Za-z0-9_]+)\s+from/.exec(c.text)
      if (ns && !used(rest, ns[1])) continue
      parts.push(c.text)
    } else parts.push(c.text)
  }
  return parts.join("\n").replace(/\n{3,}/g, "\n\n")
}

await fs.mkdir(path.join(out, "components", "contacts", "ui"), { recursive: true })
const sources = new Map()
for (const name of needed) sources.set(name, rewrite(await fs.readFile(path.join(uiDir, `${name}.tsx`), "utf8")))
// Primitives that use other primitives: what they keep decides what those keep, so prune from the users down.
const pruned = new Map()
for (let pass = 0; pass < needed.size; pass++) {
  for (const [name, code] of sources) {
    const result = prune(code, wanted.get(name))
    pruned.set(name, result)
    noteImports(result)
  }
}
for (const [name, code] of pruned) await fs.writeFile(path.join(out, "components", "contacts", "ui", `${name}.tsx`), code)
await fs.mkdir(path.join(out, "lib"), { recursive: true })
await fs.copyFile(path.join(root, "lib", "contacts.ts"), path.join(out, "lib", "contacts.ts"))

// The demos: a whole page each, following the site's light or dark theme (the toasts too).
const demo = (fn, comment, props) => `// @upfork layout=full-page background=plain
"use client"

import { useEffect, useState } from "react"
import { Toaster } from "sonner"
import { Contacts } from "../components/contacts/contacts"

// ${comment} Toasts (favourite, spam, delete… with Undo) need one sonner <Toaster /> in your app.
export default function ${fn}() {
  const [dark, setDark] = useState(false)
  useEffect(() => {
    const el = document.documentElement
    const update = () => setDark(el.classList.contains("dark"))
    update()
    const observer = new MutationObserver(update)
    observer.observe(el, { attributes: true, attributeFilter: ["class"] })
    return () => observer.disconnect()
  }, [])
  return (
    <div className="h-dvh bg-background sm:p-4 lg:p-6">
      <Contacts syncUrl={false}${props} />
      <Toaster position="bottom-right" closeButton theme={dark ? "dark" : "light"} />
    </div>
  )
}
`

const DEMOS = {
  "default.tsx": demo(
    "RapportContacts",
    "The address book with Aron Thompson open: folders and labels, the list with its A–Z rail, and his details.",
    ' defaultContactId="aron-thompson"'
  ),
  "grid.tsx": demo("RapportGrid", "The same book as cards, with Grace Hall open.", ' defaultView="grid" defaultContactId="grace-hall"'),
  "table.tsx": demo("RapportTable", "The table view: sortable columns, column visibility and density in View.", ' defaultView="table"'),
}
await fs.mkdir(path.join(out, "demos"), { recursive: true })
for (const [name, code] of Object.entries(DEMOS)) await fs.writeFile(path.join(out, "demos", name), code)

// Indented with tabs instead of pairs of spaces: the same code, and well under UpFork's 400,000-character cap
// (a formatter set to spaces turns it back on save). Nothing here keeps leading spaces inside a string.
let total = 0
for (const file of await walk(out)) {
  if (!/\.(tsx?|css)$/.test(file)) continue
  const code = (await fs.readFile(file, "utf8"))
    .split("\n")
    .map((line) => line.replace(/^((?: {2})+)/, (m) => "\t".repeat(m.length / 2)).replace(/[ \t]+$/, ""))
    .join("\n")
  total += code.length
  await fs.writeFile(file, code)
}

console.log(
  `registry/: ${total.toLocaleString("en-US")} characters; ${appFiles.length} contacts files, ${needed.size} ui primitives (${[...needed].sort().join(", ")}), lib/contacts.ts, ${Object.keys(DEMOS).length} demos`
)
