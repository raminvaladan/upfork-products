#!/usr/bin/env node
/**
 * Copies the English Emojibase data the emoji picker (frimousse) reads into public/emojibase/en, so the picker
 * never fetches from a CDN at runtime. Run after upgrading emojibase-data: `npm run emoji`.
 */
import fs from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const from = path.join(root, "node_modules", "emojibase-data", "en")
const to = path.join(root, "public", "emojibase", "en")
await fs.mkdir(to, { recursive: true })
for (const file of ["data.json", "messages.json"]) {
  await fs.copyFile(path.join(from, file), path.join(to, file))
  console.log(`public/emojibase/en/${file}`)
}
