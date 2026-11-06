// Fails on the words §5 bans, in everything that ships (the product folder), code comments and
// identifiers included. Also lists every "swivel" left where a buyer could read it (the folder and
// the ZIP keep that name on purpose, so only the folder's own paths are allowed).
//
// node check-words.mjs [product-dir]
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

const root = process.argv[2] ?? new URL('../../../products/swivel-rail', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const BANNED = [
  'Shopify in 2027', 'New collection', 'Premium streetwear',
  'Tap a piece to turn it', 'tap again to look closer',
  'Crafted in heavyweight fleece', 'Cut oversized', 'Made to last', 'Shop the Collection',
  'Sweatshirt Plus', 'Veirdo',
  'Add to cart', 'Added to cart', 'View cart', 'Estimated total', 'Taxes and shipping calculated at checkout',
  'like the reference',
];
// "cart" as a word (the word is bag everywhere) and "Original" as a print name.
const PATTERNS = [/\bcarts?\b/i, /"Original"|'Original'/];
const TEXT = new Set(['.ts', '.tsx', '.js', '.mjs', '.json', '.md', '.txt']);

const files = [];
const walk = (d) => {
  for (const n of readdirSync(d)) {
    const p = join(d, n);
    if (statSync(p).isDirectory()) { if (n !== 'node_modules') walk(p); }
    else if (TEXT.has(extname(n))) files.push(p);
  }
};
walk(root);
const hits = [];
const swivel = [];
for (const f of files) {
  const lines = readFileSync(f, 'utf8').split('\n');
  lines.forEach((line, i) => {
    const at = `${relative(root, f)}:${i + 1}`;
    for (const w of BANNED) if (line.toLowerCase().includes(w.toLowerCase())) hits.push(`${at}  "${w}"`);
    for (const re of PATTERNS) if (re.test(line)) hits.push(`${at}  ${re}`);
    if (/swivel/i.test(line.replace(/swivel-rail/g, ''))) swivel.push(`${at}  ${line.trim().slice(0, 100)}`);
  });
}
console.log(`${files.length} files checked in ${root}`);
if (swivel.length) console.log(`"swivel" outside the folder's own name (${swivel.length}):\n  ${swivel.join('\n  ')}`);
if (hits.length) {
  console.log(`Banned words (${hits.length}):\n  ${hits.join('\n  ')}`);
  process.exit(1);
}
console.log('No banned words.');
