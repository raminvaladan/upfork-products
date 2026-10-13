// The kit's rules for a mobile product. Each problem is reported in UpFork's one shape,
// { code, severity, file, line, column, message, hint }, and only when it is certain.
// The site says the same codes and sentences (the upfork repo: backend MobileCode.cs on every save,
// frontend lib/mobile-import.ts when a product's folder is dropped, builder/mobile.mjs for native-package):
// change them together.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';

import { KIT_DIR, kitPackage, readJson } from './kit.mjs';

/** Always there: React and React Native come with every Expo app, and UpFork's preview provides them. */
const PROVIDED = new Set(['react', 'react-native']);
const SOURCE_EXTENSIONS = ['.tsx', '.ts', '.jsx', '.js', '.json'];
const PLATFORMS = ['', '.web', '.native', '.ios', '.android'];

const TEXT = {
  'touch-only': {
    message: (name) => `${name} fires only for fingers: on the web, with a mouse, nothing happens.`,
    hint: 'Use Pressable (onPress) or a Gesture Handler gesture (Gesture.Tap(), Gesture.Pan()): both answer touch and the mouse.',
  },
  'window-size': {
    message: () => 'Dimensions.get() reads the window once, but the window changes: UpFork shows demos in a resizable phone frame, and phones rotate.',
    hint: 'Use useWindowDimensions() inside the component, or measure with onLayout.',
  },
  'skia-loader': {
    message: (name) => `${name} loads CanvasKit, but a product never does: the kit's shell and UpFork's preview load it once, before the first render.`,
    hint: "Remove it. Buyers who run the component on the web load CanvasKit in their app's entry (the README says how).",
  },
  'import-outside': {
    message: (spec) => `"${spec}" points outside this product's folder, so buyers wouldn't get it.`,
    hint: 'Move the file into the product (lib/ for shared code), or import it from a package.',
  },
  'missing-file': {
    message: (spec) => `"${spec}" doesn't exist.`,
    hint: 'Check the path and its case: phones and UpFork\'s server are case-sensitive.',
  },
  'unknown-package': {
    message: (name, where) =>
      where === 'kit'
        ? `${name} isn't in the kit's package.json, so the kit can't build or check it.`
        : `${name} is imported but isn't in this product's package.json.`,
    hint: (name, where) =>
      where === 'kit'
        ? `Install it in the kit first (npx expo install ${name}), then give it the same version here.`
        : `Add "${name}" to the product's dependencies, with the kit's version.`,
  },
  version: {
    message: (name, mine, kits) => `${name} is "${mine}" here but "${kits}" in the kit.`,
    hint: () => "Use the kit's version: every product builds on the one pinned Expo SDK.",
  },
  'native-package': {
    message: (name) => `${name} has its own native code and isn't an Expo SDK module: it needs a custom development build and has no web version to preview.`,
    hint: () => 'Use an Expo SDK module or a plain-JavaScript package instead.',
  },
  'no-demo': {
    message: () => 'This product has no demo: UpFork shows a product through its demos.',
    hint: 'Add demos/<name>.tsx: a full screen whose default export takes { scheme }.',
  },
  'demo-export': {
    message: (demo) => `demos/${demo} has no default export, so neither the shell nor UpFork can show it.`,
    hint: 'Export the demo screen as default: export default function Demo({ scheme }) { … }',
  },
};

function diagnostic(code, file, line, column, args = []) {
  const text = TEXT[code];
  const hint = typeof text.hint === 'function' ? text.hint(...args) : text.hint;
  return { code, severity: 'error', file, line, column, message: text.message(...args), hint };
}

/** Comments become spaces of the same length, so line and column numbers stay right. */
export function blankComments(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:'"`\\])\/\/[^\n]*/g, (line, before) => before + ' '.repeat(line.length - before.length));
}

function position(text, index) {
  const before = text.slice(0, index);
  const line = before.split('\n').length;
  return { line, column: index - before.lastIndexOf('\n') };
}

const IMPORT_PATTERNS = [
  /\bimport\s+(?:type\s+)?(?:[\w*{}\s,$]+?\s+from\s+)?['"]([^'"\n]+)['"]/g,
  /\bexport\s+(?:type\s+)?(?:\*|\{[^}]*\}|\*\s+as\s+\w+)\s+from\s+['"]([^'"\n]+)['"]/g,
  /\b(?:require|import)\s*\(\s*['"]([^'"\n]+)['"]\s*\)/g,
];

export function importsOf(code) {
  const text = blankComments(code);
  const found = [];
  for (const pattern of IMPORT_PATTERNS) {
    for (const match of text.matchAll(pattern)) {
      const at = match.index + match[0].lastIndexOf(match[1]);
      found.push({ spec: match[1], ...position(text, at) });
    }
  }
  return found.sort((a, b) => a.line - b.line || a.column - b.column);
}

export function packageName(spec) {
  const parts = spec.split('/');
  return spec.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
}

function resolveRelative(fromFile, spec) {
  const base = resolve(dirname(fromFile), spec);
  const candidates = [base];
  for (const platform of PLATFORMS) {
    for (const ext of SOURCE_EXTENSIONS) {
      candidates.push(base + platform + ext, join(base, 'index' + platform + ext));
    }
  }
  return candidates.find((candidate) => existsSync(candidate) && statSync(candidate).isFile()) ?? null;
}

function isInside(dir, path) {
  const rel = relative(dir, path);
  return rel !== '' && !rel.startsWith('..') && !rel.includes(`..${sep}`) && !/^[a-zA-Z]:/.test(rel);
}

/** Native code of its own: iOS or Android folders, a podspec, or an Expo module config. */
export function hasNativeCode(packageDir) {
  if (!existsSync(packageDir)) return false;
  const names = readdirSync(packageDir);
  return (
    names.includes('ios') ||
    names.includes('android') ||
    names.includes('expo-module.config.json') ||
    names.some((name) => name.endsWith('.podspec'))
  );
}

function lineOfKey(text, key) {
  const index = text.indexOf(JSON.stringify(key));
  return index < 0 ? { line: 1, column: 1 } : position(text, index);
}

/**
 * Checks one product. `context` lets tests point at a fake kit:
 * { kitDir, kitDependencies, bundledNativeModules }.
 */
export function checkProduct(product, context = defaultContext()) {
  const out = [];
  const show = (path) => relative(context.kitDir, path).split(sep).join('/');

  if (product.demos.length === 0) out.push(diagnostic('no-demo', show(join(product.dir, 'demos')), 1, 1));

  for (const file of product.files) {
    const code = readFileSync(file, 'utf8');
    const text = blankComments(code);
    const where = show(file);

    for (const match of text.matchAll(/\bonTouch(?:Start|End|Move|Cancel)\b/g)) {
      const at = position(text, match.index);
      out.push(diagnostic('touch-only', where, at.line, at.column, [match[0]]));
    }
    for (const match of text.matchAll(/\bDimensions\s*\.\s*get\s*\(/g)) {
      const at = position(text, match.index);
      out.push(diagnostic('window-size', where, at.line, at.column));
    }
    for (const match of text.matchAll(/\b(?:LoadSkiaWeb|WithSkiaWeb)\b/g)) {
      const at = position(text, match.index);
      out.push(diagnostic('skia-loader', where, at.line, at.column, [match[0]]));
    }

    for (const { spec, line, column } of importsOf(code)) {
      if (spec.startsWith('.')) {
        const target = resolveRelative(file, spec);
        if (!target) out.push(diagnostic('missing-file', where, line, column, [spec]));
        else if (!isInside(product.dir, target)) out.push(diagnostic('import-outside', where, line, column, [spec]));
        continue;
      }
      const name = packageName(spec);
      if (PROVIDED.has(name) || name in product.dependencies) continue;
      out.push(diagnostic('unknown-package', where, line, column, [name, 'product']));
    }

    if (file.includes(`${sep}demos${sep}`) && !/\bexport\s+default\b/.test(text)) {
      out.push(diagnostic('demo-export', where, 1, 1, [file.split(sep).pop()]));
    }
  }

  const packageFile = join(product.dir, 'package.json');
  const packageText = readFileSync(packageFile, 'utf8');
  for (const [name, version] of Object.entries(product.dependencies)) {
    const at = lineOfKey(packageText, name);
    const kits = context.kitDependencies[name];
    if (kits === undefined) {
      out.push(diagnostic('unknown-package', show(packageFile), at.line, at.column, [name, 'kit']));
      continue;
    }
    if (kits !== version) out.push(diagnostic('version', show(packageFile), at.line, at.column, [name, version, kits]));
    if (!(name in context.bundledNativeModules) && hasNativeCode(join(context.kitDir, 'node_modules', name))) {
      out.push(diagnostic('native-package', show(packageFile), at.line, at.column, [name]));
    }
  }

  return out;
}

export function defaultContext() {
  const bundled = join(KIT_DIR, 'node_modules/expo/bundledNativeModules.json');
  return {
    kitDir: KIT_DIR,
    kitDependencies: kitPackage().dependencies,
    bundledNativeModules: existsSync(bundled) ? readJson(bundled) : {},
  };
}

export function formatDiagnostic(d) {
  return `${d.file}:${d.line}:${d.column}  ${d.code}  ${d.message}\n    ${d.hint}`;
}
