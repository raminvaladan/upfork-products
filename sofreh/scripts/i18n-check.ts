/** Fails when a message key exists in one locale and not the other. */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "../src/i18n/messages");
const flat = (o: unknown, prefix = ""): string[] =>
  o && typeof o === "object" ? Object.entries(o as Record<string, unknown>).flatMap(([k, v]) => flat(v, prefix ? `${prefix}.${k}` : k)) : [prefix];
let problems = 0;
for (const file of readdirSync(join(root, "en")).filter((f) => f.endsWith(".json"))) {
  const en = new Set(flat(JSON.parse(readFileSync(join(root, "en", file), "utf8"))));
  const fa = new Set(flat(JSON.parse(readFileSync(join(root, "fa", file), "utf8"))));
  for (const k of en) if (!fa.has(k)) (problems++, console.log(`fa/${file}: missing ${k}`));
  for (const k of fa) if (!en.has(k)) (problems++, console.log(`en/${file}: missing ${k}`));
}
if (problems) {
  console.log(`${problems} key(s) differ between en and fa`);
  process.exit(1);
}
console.log("en and fa have the same keys");
