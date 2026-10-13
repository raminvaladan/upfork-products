// npm test
// Every rule has a case that raises it, and a valid product raises nothing.

import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';

import { readProduct } from './kit.mjs';
import { checkProduct, importsOf } from './rules.mjs';

const roots = [];
after(() => roots.forEach((root) => rmSync(root, { recursive: true, force: true })));

const KIT_DEPENDENCIES = {
  'react-native-reanimated': '4.5.1',
  'expo-haptics': '~57.0.3',
  'plain-js': '1.2.0',
  'own-native': '2.0.0',
};

/** A kit in a temp folder with one product made of `files` (path → text). */
function kitWith(files, dependencies = { 'react-native-reanimated': '4.5.1' }) {
  const kitDir = mkdtempSync(join(tmpdir(), 'mobile-kit-'));
  roots.push(kitDir);
  const write = (path, text) => {
    mkdirSync(dirname(join(kitDir, path)), { recursive: true });
    writeFileSync(join(kitDir, path), text);
  };
  write('node_modules/plain-js/package.json', '{"name":"plain-js"}');
  write('node_modules/own-native/package.json', '{"name":"own-native"}');
  write('node_modules/own-native/ios/Thing.swift', '');
  write('node_modules/expo-haptics/package.json', '{"name":"expo-haptics"}');
  write('node_modules/expo-haptics/android/build.gradle', '');
  write('products/sample/package.json', JSON.stringify({ name: 'sample', dependencies }, null, 2));
  for (const [path, text] of Object.entries(files)) write(join('products/sample', path), text);
  const product = readProduct(join(kitDir, 'products/sample'));
  const context = {
    kitDir,
    kitDependencies: KIT_DEPENDENCIES,
    bundledNativeModules: { 'expo-haptics': '~57.0.3', 'react-native-reanimated': '4.5.1' },
  };
  return checkProduct(product, context);
}

const VALID = {
  'components/thing/thing.tsx': [
    "import { Pressable, Text, useWindowDimensions } from 'react-native';",
    "import Animated from 'react-native-reanimated';",
    "import { useScheme } from '../../lib/use-scheme';",
    '// onTouchEnd in a comment is fine, and so is Dimensions.get() here.',
    'export function Thing() {',
    '  const { width } = useWindowDimensions();',
    '  useScheme();',
    '  return <Pressable onPress={() => {}}><Animated.View /><Text>{width}</Text></Pressable>;',
    '}',
  ].join('\n'),
  'components/thing/index.ts': "export { Thing } from './thing';",
  'lib/use-scheme.ts': 'export function useScheme() { return "light"; }',
  'demos/default.tsx': "import { Thing } from '../components/thing';\nexport default function Demo() { return <Thing />; }",
};

const codes = (diagnostics) => diagnostics.map((d) => d.code);

describe('a valid product', () => {
  it('raises nothing', () => {
    assert.deepEqual(kitWith(VALID), []);
  });

  it('may use Expo modules with native code and plain-JS packages', () => {
    const files = {
      ...VALID,
      'lib/feel.ts': "import * as Haptics from 'expo-haptics';\nimport plain from 'plain-js';\nexport { Haptics, plain };",
    };
    const deps = { 'react-native-reanimated': '4.5.1', 'expo-haptics': '~57.0.3', 'plain-js': '1.2.0' };
    assert.deepEqual(kitWith(files, deps), []);
  });
});

describe('each rule', () => {
  it('touch-only, at its line and column', () => {
    const [d] = kitWith({ ...VALID, 'components/thing/touch.tsx': "import { View } from 'react-native';\nexport const T = () => <View onTouchEnd={() => {}} />;" });
    assert.equal(d.code, 'touch-only');
    assert.equal(d.file, 'products/sample/components/thing/touch.tsx');
    assert.equal(d.line, 2);
    assert.equal(d.column, 30);
    assert.match(d.message, /onTouchEnd fires only for fingers/);
  });

  it('window-size', () => {
    const out = kitWith({ ...VALID, 'lib/size.ts': "import { Dimensions } from 'react-native';\nexport const W = Dimensions.get('window').width;" });
    assert.deepEqual(codes(out), ['window-size']);
  });

  it('skia-loader', () => {
    const out = kitWith({ ...VALID, 'lib/load.ts': 'declare const LoadSkiaWeb: () => void;\nLoadSkiaWeb();' });
    assert.deepEqual(codes(out), ['skia-loader', 'skia-loader']);
  });

  it('import-outside', () => {
    const out = kitWith({ ...VALID, 'lib/up.ts': "export * from '../../other/x';", '../other/x.ts': 'export const x = 1;' });
    assert.deepEqual(codes(out), ['import-outside']);
  });

  it('missing-file, for code and for pictures', () => {
    const out = kitWith({
      ...VALID,
      'lib/gone.ts': "import { nope } from './nope';\nconst art = require('../assets/art.png');\nexport { nope, art };",
    });
    assert.deepEqual(codes(out), ['missing-file', 'missing-file']);
  });

  it('unknown-package: imported but not in the product', () => {
    const out = kitWith({ ...VALID, 'lib/x.ts': "import plain from 'plain-js/sub/path';\nexport default plain;" });
    assert.deepEqual(codes(out), ['unknown-package']);
    assert.match(out[0].message, /plain-js is imported but isn't in this product's package.json/);
  });

  it('unknown-package: in the product but not in the kit', () => {
    const out = kitWith(VALID, { 'react-native-reanimated': '4.5.1', lodash: '4.17.21' });
    assert.deepEqual(codes(out), ['unknown-package']);
    assert.equal(out[0].file, 'products/sample/package.json');
    assert.equal(out[0].line, 5);
  });

  it('version', () => {
    const out = kitWith(VALID, { 'react-native-reanimated': '^4.0.0' });
    assert.deepEqual(codes(out), ['version']);
  });

  it('native-package', () => {
    const out = kitWith(
      { ...VALID, 'lib/n.ts': "export * from 'own-native';" },
      { 'react-native-reanimated': '4.5.1', 'own-native': '2.0.0' },
    );
    assert.deepEqual(codes(out), ['native-package']);
  });

  it('no-demo', () => {
    const { 'demos/default.tsx': _demo, ...rest } = VALID;
    assert.deepEqual(codes(kitWith(rest)), ['no-demo']);
  });

  it('demo-export', () => {
    const out = kitWith({ ...VALID, 'demos/second.tsx': "import { Thing } from '../components/thing';\nexport function Second() { return <Thing />; }" });
    assert.deepEqual(codes(out), ['demo-export']);
  });
});

describe('importsOf', () => {
  it('finds every kind of import, and none in comments', () => {
    const code = [
      'import a from "a";',
      'import {',
      '  b,',
      "} from 'b/deep';",
      "import type { C } from 'c';",
      "import 'd';",
      "export * from 'e';",
      "export { f } from 'f';",
      "const g = require('g');",
      "const h = await import('h');",
      "// import x from 'x';",
      "/* require('y') */",
      "const url = 'https://example.com'; import z from 'z';",
    ].join('\n');
    assert.deepEqual(
      importsOf(code).map((i) => i.spec),
      ['a', 'b/deep', 'c', 'd', 'e', 'f', 'g', 'h', 'z'],
    );
    assert.equal(importsOf(code)[1].line, 4);
  });
});
