#!/usr/bin/env node
// Fails on words that must not ship. Reads everything that goes out with the product. Names that are ordinary words in
// code (a lower-case `index`, say) are matched only as capitalised names. The list lives here, and this file is not read.
//
//   node scripts/check-words.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PHRASES = ["last dept", "a different perspective", "select a silhouette", "design details", "$2500", "concept project", "like the reference"];
const NAMES = ["Hangar", "Index", "Tier", "Grade", "Foundry", "Escarp", "Yard"];
const FOLDERS = ["registry", "app", "gl", "docs", "scripts"];
const FILES = ["README.md", "LICENSE", "LISTING.md", "PHOTOS.md", "package.json"];
const SKIP = new Set([path.join(root, "scripts", "check-words.mjs")]);
const TEXT = /\.(tsx?|mjs|js|css|glsl|md|json|py|txt|html|svg)$/;

const files = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "__pycache__") continue;
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(p);
    else if (TEXT.test(entry.name) && !SKIP.has(p)) files.push(p);
  }
};
for (const folder of FOLDERS) if (fs.existsSync(path.join(root, folder))) walk(path.join(root, folder));
for (const file of FILES) if (fs.existsSync(path.join(root, file))) files.push(path.join(root, file));

const found = [];
for (const file of files) {
  const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
  lines.forEach((line, i) => {
    const lower = line.toLowerCase();
    for (const phrase of PHRASES) if (lower.includes(phrase)) found.push(`${path.relative(root, file)}:${i + 1}: "${phrase}"`);
    for (const name of NAMES) if (new RegExp(`\\b${name}\\b`).test(line)) found.push(`${path.relative(root, file)}:${i + 1}: "${name}"`);
  });
}

// The description in package.json must not call this a page type the importer treats differently.
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const blurb = `${pkg.description ?? ""} ${(pkg.keywords ?? []).join(" ")}`.toLowerCase();
for (const word of ["landing", "template", "website", "homepage"]) if (blurb.includes(word)) found.push(`package.json: "${word}" in the description or keywords`);

console.log(`${files.length} files read`);
if (found.length) {
  for (const f of found) console.log(f);
  console.log(`${found.length} found`);
  process.exit(1);
}
console.log("none found");
