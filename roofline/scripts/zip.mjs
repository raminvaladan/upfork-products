#!/usr/bin/env node
/**
 * Writes roofline.zip: the project as UpFork's wizard takes it (registry/ inside), without installed packages, build
 * output, review screenshots, the photo download cache or the ZIP itself.
 *
 *   node scripts/zip.mjs        (or: pnpm zip)      run `pnpm registry` first
 */
import { execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const name = path.basename(root)
const zip = path.join(root, `${name}.zip`)
if (!fs.existsSync(path.join(root, "registry"))) throw new Error("No registry/: run pnpm registry first.")
fs.rmSync(zip, { force: true })
const exclude = [
  "node_modules",
  ".next",
  ".review",
  "screenshots",
  "scripts/.media-cache",
  `${name}.zip`,
  "tsconfig.tsbuildinfo",
  "next-env.d.ts",
]
// bsdtar (Windows 10+, macOS) writes a ZIP with -a; the paths start with the folder's name, as a dropped folder does.
const tar = process.platform === "win32" ? path.join(process.env.SystemRoot ?? "C:\Windows", "System32", "tar.exe") : "tar"
execFileSync(tar, ["-a", "-c", "-f", `${name}/${name}.zip`, ...exclude.flatMap((e) => ["--exclude", `${name}/${e}`]), name], {
  cwd: path.dirname(root),
  stdio: "inherit",
})
console.log(`${path.relative(process.cwd(), zip) || zip}  ${(fs.statSync(zip).size / 1e6).toFixed(2)} MB`)
