/** On a phone, Skia is native: nothing to load. */
export function loadCanvasKit(): Promise<void> {
  return Promise.resolve();
}
