#!/usr/bin/env node
// Fails on words that must not ship (the brief's §5). Reads everything that goes out with the product: the
// registry, the demo app, the data, the docs, the scripts and the listing files. The list lives here, and
// this file is not read.
//
//   node scripts/check-words.mjs
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// names of the reference and its labels, matched in any case
const PHRASES = [
  "orzr", "tsuru", "kawagoe", "interactive showcase",
  "scroll · select · explore", "scroll select explore", "click to page", "click arrow to follow", "hover to discover", "click to view",
  "collection / 01", "collection/01", "view full size", "back to collection", "on body", "back view",
  "oversized shirt", "hidden placket shirt", "volume blouson", "long wool coat", "soft black shirt", "air shell", "pale over shirt", "form ring",
  "like the reference",
];
// "objects" as a count label: "12 objects", "objects 12", "OBJECTS (12)"
const COUNT = [/\b\d+\s+objects\b/i, /\bobjects\s*[:(]?\s*\d+/i];
const FOLDERS = ["registry", "app", "src", "docs", "scripts"];
const FILES = ["README.md", "LICENSE", "LISTING.md", "LISTING-description.md", "PHOTOS.md", "package.json"];
const SKIP = new Set([path.join(root, "scripts", "check-words.mjs")]);
const TEXT = /\.(tsx?|mjs|js|css|md|json|py|txt|html|svg)$/;

const files = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", "__pycache__", ".venv"].includes(entry.name)) continue;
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
    for (const re of COUNT) if (re.test(line)) found.push(`${path.relative(root, file)}:${i + 1}: "objects" as a count`);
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
