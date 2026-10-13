import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

let ready: Promise<void> | null = null;

/**
 * Loads CanvasKit, Skia's WebAssembly engine, once. It must finish before any module that uses
 * Skia is imported. The file is public/canvaskit.wasm (the `bin/full` build, copied there by
 * scripts/index.mjs); on UpFork it is one shared, long-cached copy.
 */
export function loadCanvasKit(): Promise<void> {
  ready ??= LoadSkiaWeb({ locateFile: (file: string) => `/${file}` });
  return ready;
}
