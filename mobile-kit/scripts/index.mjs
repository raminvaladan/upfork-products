// Writes shell/demos.gen.ts (every product's demos, loaded on demand) and puts CanvasKit,
// Skia's WebAssembly engine, in public/ for the web. Run by `npm run web`, `phone` and `check`.
//
//   node scripts/index.mjs            every product
//   KIT_ONLY=<slug> node scripts/...  one product (what `check` exports and measures)

import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { KIT_DIR, listProducts, titleCase } from './kit.mjs';

export function demoIndex(products) {
  const lines = [
    '// Made by scripts/index.mjs from products/*/demos. Not edited by hand, not committed.',
    "import type { DemoEntry } from './types';",
    '',
    'export const demos: DemoEntry[] = [',
  ];
  for (const product of products) {
    for (const demo of product.demos) {
      lines.push(
        '  {',
        `    id: ${JSON.stringify(`${product.slug}/${demo}`)},`,
        `    product: ${JSON.stringify(product.slug)},`,
        `    productTitle: ${JSON.stringify(product.title)},`,
        `    demo: ${JSON.stringify(demo)},`,
        `    title: ${JSON.stringify(titleCase(demo))},`,
        `    skia: ${product.skia},`,
        `    load: () => import(${JSON.stringify(`../products/${product.slug}/demos/${demo}`)}),`,
        '  },',
      );
    }
  }
  lines.push('];', '');
  return lines.join('\n');
}

/** The `bin/full` build: the plain `bin/` one fails in Skia with "I.get is not a function". */
export function canvasKitSource() {
  const fromSkia = createRequire(join(KIT_DIR, 'node_modules/@shopify/react-native-skia/package.json'));
  return fromSkia.resolve('canvaskit-wasm/bin/full/canvaskit.wasm');
}

function writeIfChanged(file, text) {
  if (existsSync(file) && readFileSync(file, 'utf8') === text) return false;
  writeFileSync(file, text);
  return true;
}

function main() {
  const only = process.env.KIT_ONLY;
  const all = listProducts();
  const products = only ? all.filter((product) => product.slug === only) : all;
  if (only && products.length === 0) {
    console.error(`No product "${only}" in products/. There are: ${all.map((p) => p.slug).join(', ') || 'none'}.`);
    process.exit(1);
  }

  const changed = writeIfChanged(join(KIT_DIR, 'shell/demos.gen.ts'), demoIndex(products));
  const count = products.reduce((sum, product) => sum + product.demos.length, 0);
  console.log(`${changed ? 'Wrote' : 'Kept'} shell/demos.gen.ts: ${products.length} products, ${count} demos.`);

  if (products.some((product) => product.skia)) {
    const source = canvasKitSource();
    const target = join(KIT_DIR, 'public/canvaskit.wasm');
    if (!existsSync(target) || statSync(target).size !== statSync(source).size) {
      mkdirSync(join(KIT_DIR, 'public'), { recursive: true });
      copyFileSync(source, target);
      console.log('Copied CanvasKit (bin/full) to public/canvaskit.wasm.');
    }
  }
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main();
