// npm run pack -- <slug>
//
// The ZIP to list on UpFork, made from what's committed (git archive), like the other products'
// release ZIPs. It holds the product's folder as it is: components/, lib/, demos/, assets/,
// package.json, README.md and LISTING.md.

import { execFileSync } from 'node:child_process';
import { mkdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import { KIT_DIR, listProducts } from './kit.mjs';

const slug = process.argv[2];
const product = listProducts().find((p) => p.slug === slug);
if (!product) {
  console.error(slug ? `No product "${slug}" in products/.` : 'Which product? npm run pack -- <slug>');
  process.exit(1);
}

const git = (...args) => execFileSync('git', args, { cwd: KIT_DIR, encoding: 'utf8' }).trim();
const root = git('rev-parse', '--show-toplevel');
const inRepo = relative(root, product.dir).split(sep).join('/');

const dirty = git('status', '--porcelain', '--', '.').split('\n').filter((line) => line.includes(`products/${slug}/`));
if (dirty.length > 0) {
  console.log(`Not committed yet, so not in the ZIP:\n${dirty.map((line) => `  ${line}`).join('\n')}\n`);
}

mkdirSync(join(KIT_DIR, 'dist'), { recursive: true });
const zip = join(KIT_DIR, 'dist', `${slug}.zip`);
execFileSync('git', ['archive', '--format=zip', `--prefix=${slug}/`, '-o', zip, `HEAD:${inRepo}`], { cwd: root });

// From the repo's root: in a subfolder, ls-tree lists only what's under that folder.
const files = execFileSync('git', ['ls-tree', '-r', '--name-only', `HEAD:${inRepo}`], { cwd: root, encoding: 'utf8' })
  .split('\n')
  .filter(Boolean);
console.log(`dist/${slug}.zip: ${files.length} files, ${(statSync(zip).size / 1024).toFixed(1)} KB, from ${git('rev-parse', '--short', 'HEAD')}.`);
