import { Platform } from 'react-native';

/** A picture's outline, in cells: enough to tell a sleeve from the gap beside it. */
export const OUTLINE_COLS = 64;
export const OUTLINE_ROWS = 96;

/** Everything of the browser used here, typed loosely: the component builds for phones as well. */
type Canvas = {
  width: number;
  height: number;
  getContext(kind: '2d', options?: { willReadFrequently?: boolean }): {
    drawImage(img: unknown, x: number, y: number, w: number, h: number): void;
    getImageData(x: number, y: number, w: number, h: number): { data: ArrayLike<number> };
  } | null;
};

type Picture = { complete?: boolean; naturalWidth?: number; decode?: () => Promise<void> };

/**
 * On the web: where a picture is cloth, as OUTLINE_COLS × OUTLINE_ROWS cells (1 = cloth), read
 * once from its alpha at that size. `holder` is the element React Native Web draws a picture in; it
 * keeps the picture in a hidden <img>, already loaded, so nothing is fetched again. (The load event
 * is no help: it reaches the handler as a copy without its target.) With the outlines a mouse
 * names the garment it is on, not the box around it: in a bunch the front pieces' boxes covered
 * the pieces showing behind them, and five of fourteen could not be pointed at (hit_check.mjs).
 *
 * Null off the web, and for a picture from another site that does not allow reading it: the box
 * is used then.
 */
export async function readOutline(holder: unknown): Promise<number[] | null> {
  if (Platform.OS !== 'web') return null;
  try {
    const img = (holder as { querySelector?: (s: string) => Picture | null } | null)?.querySelector?.('img');
    if (!img) return null;
    if (!img.complete || !img.naturalWidth) await img.decode?.();
    if (!img.naturalWidth) return null;
    const doc = (globalThis as unknown as { document: { createElement(tag: 'canvas'): Canvas } }).document;
    const c = doc.createElement('canvas');
    c.width = OUTLINE_COLS;
    c.height = OUTLINE_ROWS;
    const g = c.getContext('2d', { willReadFrequently: true });
    if (!g) return null;
    g.drawImage(img, 0, 0, OUTLINE_COLS, OUTLINE_ROWS);
    // Throws for a picture from a site that does not allow reading it.
    const d = g.getImageData(0, 0, OUTLINE_COLS, OUTLINE_ROWS).data;
    const out = new Array<number>(OUTLINE_COLS * OUTLINE_ROWS);
    for (let k = 0; k < out.length; k++) out[k] = d[k * 4 + 3] > 24 ? 1 : 0;
    return out;
  } catch {
    return null;
  }
}
