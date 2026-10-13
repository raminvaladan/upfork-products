// npm run check -- <slug>
//
// Everything a product must pass before it's listed: the kit's rules, TypeScript, a web export
// of that product alone (what UpFork's preview will be built from), and its size against the budget.

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

import { KIT_DIR, listProducts, shown } from './kit.mjs';
import { checkProduct, formatDiagnostic } from './rules.mjs';

/** JavaScript a phone downloads for one product, gzipped, without CanvasKit (shared on UpFork). */
export const JS_BUDGET = 600 * 1024;

const slug = process.argv[2];
const products = listProducts();
const product = products.find((p) => p.slug === slug);
if (!product) {
  console.error(
    slug
      ? `No product "${slug}" in products/.`
      : 'Which product? npm run check -- <slug>',
    `\nProducts: ${products.map((p) => p.slug).join(', ') || 'none yet'}.`,
  );
  process.exit(1);
}

let failed = false;
const step = (title) => console.log(`\n— ${title}`);

function run(command, env = {}) {
  const result = spawnSync(command, { cwd: KIT_DIR, shell: true, stdio: 'inherit', env: { ...process.env, ...env } });
  return result.status === 0;
}

step(`Rules (${product.files.length} files)`);
const diagnostics = checkProduct(product);
if (diagnostics.length === 0) console.log('No problems.');
for (const d of diagnostics) console.log(formatDiagnostic(d));
failed ||= diagnostics.length > 0;

step('TypeScript');
if (run('node scripts/index.mjs && npx tsc --noEmit')) console.log('No type errors.');
else failed = true;

step('Web export of this product alone');
const out = join(KIT_DIR, '.kit/web', product.slug);
rmSync(out, { recursive: true, force: true });
const started = Date.now();
const exported = run(`node scripts/index.mjs && npx expo export --platform web --output-dir "${shown(out)}"`, {
  KIT_ONLY: product.slug,
  CI: '1',
});
run('node scripts/index.mjs'); // back to every product
if (!exported) {
  failed = true;
} else {
  console.log(`Exported in ${((Date.now() - started) / 1000).toFixed(1)} s to ${shown(out)}.`);

  step('Size');
  const files = walk(out);
  const js = files.filter((f) => f.endsWith('.js'));
  const wasm = files.filter((f) => f.endsWith('.wasm'));
  const other = files.filter((f) => !f.endsWith('.js') && !f.endsWith('.wasm') && !f.endsWith('.html') && !f.endsWith('.json') && !f.endsWith('.ico'));
  const jsGzip = js.reduce((sum, f) => sum + gzipSync(readFileSync(f), { level: 9 }).length, 0);
  const row = (label, list, gz) =>
    console.log(`${label.padEnd(22)} ${kb(sum(list)).padStart(10)}${gz === undefined ? '' : `   ${kb(gz).padStart(9)} gzipped`}`);
  row(`JavaScript (${js.length} files)`, js, jsGzip);
  if (product.skia) {
    const wasmGzip = wasm.reduce((s, f) => s + gzipSync(readFileSync(f), { level: 9 }).length, 0);
    row('CanvasKit (shared)', wasm, wasmGzip);
  }
  row(`Fonts and pictures (${other.length})`, other);
  if (jsGzip > JS_BUDGET) {
    console.log(`Over the budget: ${kb(jsGzip)} of JavaScript gzipped, at most ${kb(JS_BUDGET)}.`);
    failed = true;
  } else {
    console.log(`Within the budget (${kb(JS_BUDGET)} of JavaScript gzipped).`);
  }
}

console.log(failed ? `\n${product.slug}: not ready.` : `\n${product.slug}: ready to pack.`);
process.exit(failed ? 1 : 0);

function walk(dir, list = []) {
  if (!existsSync(dir)) return list;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, list);
    else list.push(path);
  }
  return list;
}

function sum(list) {
  return list.reduce((total, f) => total + statSync(f).size, 0);
}

function kb(bytes) {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(2)} MB` : `${Math.round(bytes / 1024)} KB`;
}
