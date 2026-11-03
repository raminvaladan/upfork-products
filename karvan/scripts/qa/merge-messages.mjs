#!/usr/bin/env node
// Merges namespaces from side files into messages/{en,fa}.json, keeping the rest of each file as it is: node scripts/qa/merge-messages.mjs <dir> <name>...
// Each <dir>/<name>.{en,fa}.json holds whole namespaces and replaces them, so a long block of strings can be edited on its own.
import { readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const [dir, ...names] = process.argv.slice(2)
for (const locale of ["en", "fa"]) {
  const file = join("messages", `${locale}.json`)
  const messages = JSON.parse(readFileSync(file, "utf8"))
  for (const name of names) Object.assign(messages, JSON.parse(readFileSync(join(dir, `${name}.${locale}.json`), "utf8")))
  writeFileSync(file, `${JSON.stringify(messages, null, 2)}\n`)
}
