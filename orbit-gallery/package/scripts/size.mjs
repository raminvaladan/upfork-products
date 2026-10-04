#!/usr/bin/env node
// The library's size, gzipped, without its peer dependencies (they're external to the build): the brief's budget is
// 60 KB. Run after `pnpm build`.
import fs from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const BUDGET_KB = 60;
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "dist");
let total = 0;
for (const file of fs.readdirSync(dist).filter((f) => f.endsWith(".js"))) {
  const size = gzipSync(fs.readFileSync(path.join(dist, file)), { level: 9 }).length;
  total += size;
  console.log(`${file.padEnd(28)} ${(size / 1024).toFixed(1)} KB gzip`);
}
console.log(`ESM total: ${(total / 1024).toFixed(1)} KB gzip (budget ${BUDGET_KB} KB)`);
if (total / 1024 > BUDGET_KB) process.exitCode = 1;
