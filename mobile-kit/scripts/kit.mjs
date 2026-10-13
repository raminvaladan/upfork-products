// What the kit's scripts share: where products are, what's in them, and the kit's own versions.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const KIT_DIR = fileURLToPath(new URL('..', import.meta.url));
export const PRODUCTS_DIR = join(KIT_DIR, 'products');

/** Folders of a product whose code buyers get, or that UpFork shows (demos). */
export const CODE_FOLDERS = ['components', 'lib', 'hooks', 'demos'];
export const CODE_EXTENSIONS = ['.tsx', '.ts', '.jsx', '.js'];

export function readJson(file) {
  return JSON.parse(readFileSync(file, 'utf8'));
}

export function kitPackage() {
  return readJson(join(KIT_DIR, 'package.json'));
}

/** Every folder in products/ with a package.json, sorted by slug. */
export function listProducts(productsDir = PRODUCTS_DIR) {
  if (!existsSync(productsDir)) return [];
  return readdirSync(productsDir)
    .filter((name) => existsSync(join(productsDir, name, 'package.json')))
    .sort()
    .map((slug) => readProduct(join(productsDir, slug)));
}

export function readProduct(dir) {
  const pkg = readJson(join(dir, 'package.json'));
  const slug = dir.split(sep).pop();
  const demosDir = join(dir, 'demos');
  const demos = existsSync(demosDir)
    ? readdirSync(demosDir)
        .filter((name) => /\.(tsx|jsx)$/.test(name) && !/\.(web|native|ios|android)\.\w+$/.test(name))
        .sort()
        .map((name) => name.replace(/\.(tsx|jsx)$/, ''))
    : [];
  const files = codeFiles(dir);
  const skia = files.some((file) => /['"]@shopify\/react-native-skia['"]/.test(readFileSync(file, 'utf8')));
  return {
    dir,
    slug,
    title: pkg.upfork?.title ?? titleCase(slug),
    dependencies: pkg.dependencies ?? {},
    demos,
    files,
    skia,
  };
}

/** The product's code files, in the folders buyers get plus its demos. */
export function codeFiles(dir) {
  const out = [];
  for (const folder of CODE_FOLDERS) walk(join(dir, folder), out);
  return out.sort();
}

function walk(dir, out) {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path, out);
    else if (CODE_EXTENSIONS.some((ext) => name.endsWith(ext)) && !name.endsWith('.d.ts')) out.push(path);
  }
}

export function titleCase(name) {
  return name
    .split(/[-_]/)
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ');
}

/** A path as the reports print it: from the kit's folder, with forward slashes. */
export function shown(path, from = KIT_DIR) {
  return relative(from, path).split(sep).join('/');
}
