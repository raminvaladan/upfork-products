#!/usr/bin/env node
/**
 * Writes registry/: what UpFork lists, laid out the way its importer reads a dropped project.
 *
 *   node scripts/registry.mjs        (or: pnpm registry)
 *
 * - registry/components/mail/…  the component as it is (tests left out);
 * - registry/demos/…  the demos the live preview shows (from demos/), each with its `// @upfork` layout line.
 *
 * The shadcn/ui components it imports (@/components/ui/…) are not copied: buyers get them from shadcn with the
 * install. The photos and attachments stay in public/ at the project's root; the code names their paths
 * ("/images/avatars/…", "/files/…"), which is how UpFork finds them, hosts them and points the code at the copies.
 * Drop the whole project folder (or its ZIP) on Admin → New product: with registry/ there, only it is listed.
 */
import fs from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const out = path.join(root, "registry")

async function copyTree(from, to, skip) {
  let count = 0
  for (const entry of await fs.readdir(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name)
    const dst = path.join(to, entry.name)
    if (skip(entry)) continue
    if (entry.isDirectory()) {
      count += await copyTree(src, dst, skip)
      continue
    }
    await fs.mkdir(path.dirname(dst), { recursive: true })
    await fs.copyFile(src, dst)
    count++
  }
  return count
}

await fs.rm(out, { recursive: true, force: true })
const files = await copyTree(
  path.join(root, "components", "mail"),
  path.join(out, "components", "mail"),
  (entry) => entry.name === "__tests__" || /\.(test|spec)\.[cm]?[jt]sx?$/.test(entry.name),
)
const demos = await copyTree(path.join(root, "demos"), path.join(out, "demos"), (entry) => !entry.name.endsWith(".tsx"))

for (const name of await fs.readdir(path.join(out, "demos"))) {
  const text = await fs.readFile(path.join(out, "demos", name), "utf8")
  if (!text.startsWith("// @upfork ")) throw new Error(`demos/${name} doesn't start with its // @upfork layout line`)
}

console.log(`registry/: ${files} component files, ${demos} demos`)
