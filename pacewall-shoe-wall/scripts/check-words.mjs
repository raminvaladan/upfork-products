// `pnpm words`: fails if a word this product must never say is in anything that ships.
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

// Spelled apart, so that this file does not fail its own check.
const banned = [["Ni", "ke"], ["Ni", "key"], ["Swo", "osh"], ["Jump", "man"], ["Jor", "dan"], ["Lu", "ka"], ["Tat", "um"], ["Or", "bit"], ["Hand ", "Rail"], ["Run", "way"], ["Ate", "lier"], ["a place for ", "every pair"], ["Summer ", "26"], ["like the ", "reference"]].map((p) => p.join(""));
const pattern = new RegExp(`\\b(${banned.join("|")})\\b`, "i");

const skipDirs = new Set(["node_modules", ".next", ".venv-photos", "photos-source", "photos-work", "public", "qa-output", ".git"]);
const textFile = /\.(tsx?|mjs|js|css|md|json|py|txt|svg)$/;
const hits = [];
let files = 0;

function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (skipDirs.has(name)) continue;
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) {
      walk(full);
      continue;
    }
    if (!textFile.test(name) || name === "pnpm-lock.yaml") continue;
    files++;
    readFileSync(full, "utf8").split("\n").forEach((line, i) => {
      const found = line.match(pattern);
      if (found) hits.push(`${path.relative(".", full)}:${i + 1}: ${found[0]}`);
    });
  }
}
walk(".");
if (hits.length) {
  console.error(hits.join("\n"));
  console.error(`${hits.length} banned word(s) in ${files} files`);
  process.exit(1);
}
console.log(`check-words: ${files} files clean`);
