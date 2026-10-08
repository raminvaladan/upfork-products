import type { Closable, Drawable } from "./frame-store";
import type { CropBox, PlateSheet, StageManifest } from "./manifest";

/** Where the full source frame sits, in CSS pixels relative to the canvas. */
export type FrameBox = { x: number; y: number; width: number; height: number };

export type Rect = { x: number; y: number; w: number; h: number };

/**
 * Cover-fit of the full frame into a box, anchored on a focal point: the same maths as CSS
 * `object-fit: cover; object-position: {fx*100}% {fy*100}%`, so a poster laid out that way and the canvas agree.
 */
export function coverFit(cw: number, ch: number, srcW: number, srcH: number, focal: { x: number; y: number }): FrameBox {
  const scale = Math.max(cw / srcW, ch / srcH);
  const width = srcW * scale;
  const height = srcH * scale;
  return { x: (cw - width) * focal.x, y: (ch - height) * focal.y, width, height };
}

/** Where the crop goes once the full frame occupies `box`. */
export function cropRect(box: FrameBox, crop: CropBox): Rect {
  return { x: box.x + crop.x * box.width, y: box.y + crop.y * box.height, w: crop.w * box.width, h: crop.h * box.height };
}

/** The plate tile of a frame inside the sprite, gutter excluded. */
export function plateTile(sheet: PlateSheet, index: number): Rect {
  const cellW = sheet.tileWidth + sheet.gutter * 2;
  const cellH = sheet.tileHeight + sheet.gutter * 2;
  return {
    x: (index % sheet.cols) * cellW + sheet.gutter,
    y: Math.floor(index / sheet.cols) * cellH + sheet.gutter,
    w: sheet.tileWidth,
    h: sheet.tileHeight,
  };
}

export interface DrawSource<B> {
  readonly plates: B | null;
  readonly version: number;
  getDrawable(index: number): Drawable<B> | null;
}

export type RendererOptions = {
  /** Backing-store pixels per CSS pixel, at most (2 on desktop, 1.5 on phones). */
  maxDpr: number;
  /** Blend between neighbouring frames for positions in between. */
  crossfade: boolean;
};

/**
 * Draws one position of the sequence: the plate (blurred full frame, stretched past the frame's edges where the
 * box leaves room) and the sharp crop over it. Fractional positions blend two frames: plates first, then crops,
 * so the blurred layer never shows through the cat.
 */
export class FrameRenderer<B extends CanvasImageSource & Closable = ImageBitmap> {
  private readonly ctx: CanvasRenderingContext2D;
  private box: FrameBox | null = null;
  private scale = 1;
  private cssW = 0;
  private cssH = 0;
  private lastP = Number.NaN;
  private lastVersion = -1;
  private lastExact = false;
  private dirty = true;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly manifest: StageManifest,
    private opts: RendererOptions,
  ) {
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) throw new Error("Canvas 2D is not available");
    this.ctx = ctx;
  }

  setOptions(opts: Partial<RendererOptions>): void {
    this.opts = { ...this.opts, ...opts };
    this.dirty = true;
  }

  /** Called on every resize with the canvas's CSS size and the frame box measured from the poster's layout. */
  resize(cssW: number, cssH: number, box: FrameBox, devicePixelRatio = 1): void {
    const scale = Math.min(Math.max(devicePixelRatio, 1), this.opts.maxDpr);
    const w = Math.max(1, Math.round(cssW * scale));
    const h = Math.max(1, Math.round(cssH * scale));
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    this.scale = w / Math.max(1, cssW);
    this.cssW = cssW;
    this.cssH = cssH;
    this.box = box;
    this.dirty = true;
  }

  /** Draws position `p` if anything changed; returns whether it drew. */
  render(p: number, source: DrawSource<B>): boolean {
    const box = this.box;
    const sheet = source.plates;
    if (!box || !sheet) return false;
    const changed = this.dirty || Math.abs(p - this.lastP) > 0.01;
    if (!changed && (this.lastExact || source.version === this.lastVersion)) return false;

    const count = this.manifest.count;
    const pos = Math.min(count - 1, Math.max(0, p));
    const i0 = Math.floor(pos);
    const i1 = Math.min(count - 1, i0 + 1);
    const f = pos - i0;

    // Blend only two exact neighbours. A stand-in frame a few positions away would blend into a double image, so
    // until the right frames are decoded, the single nearest frame is drawn, sharp.
    let a = source.getDrawable(Math.round(pos));
    let b: typeof a = null;
    let t = 0;
    if (this.opts.crossfade && f > 0.004 && i1 !== i0) {
      const d0 = source.getDrawable(i0);
      const d1 = source.getDrawable(i1);
      if (d0 && d1 && d0.index === i0 && d1.index === i1) {
        a = d0;
        b = d1;
        t = f;
      }
    }
    const plateA = a ? a.index : Math.round(pos);

    const ctx = this.ctx;
    const k = this.scale;
    const fb: FrameBox = { x: box.x * k, y: box.y * k, width: box.width * k, height: box.height * k };
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    this.drawPlate(sheet, plateA, fb, 1);
    if (b) this.drawPlate(sheet, b.index, fb, t);

    const crop = cropRect(fb, this.manifest.crop);
    if (a) {
      ctx.globalAlpha = 1;
      ctx.drawImage(a.bitmap, crop.x, crop.y, crop.w, crop.h);
    }
    if (b) {
      ctx.globalAlpha = t;
      ctx.drawImage(b.bitmap, crop.x, crop.y, crop.w, crop.h);
    }
    ctx.globalAlpha = 1;

    this.lastP = p;
    this.lastVersion = source.version;
    // Exact: the blend was drawn, or the single frame was the right one and no blend was wanted.
    const blendWanted = this.opts.crossfade && f > 0.004 && i1 !== i0;
    this.lastExact = b !== null || Boolean(a && a.index === Math.round(pos) && !blendWanted);
    this.dirty = false;
    return true;
  }

  /** The plate inside the box, and its outermost rows and columns stretched over whatever the box leaves bare. */
  private drawPlate(sheet: B, index: number, b: FrameBox, alpha: number) {
    const ctx = this.ctx;
    const t = plateTile(this.manifest.plates, index);
    const W = this.canvas.width;
    const H = this.canvas.height;
    const right = b.x + b.width;
    const bottom = b.y + b.height;
    ctx.globalAlpha = alpha;
    // Edges first, one pixel under the centre so no hairline can open between them.
    if (b.x > 0) ctx.drawImage(sheet, t.x, t.y, 1, t.h, 0, b.y, b.x + 1, b.height);
    if (right < W) ctx.drawImage(sheet, t.x + t.w - 1, t.y, 1, t.h, right - 1, b.y, W - right + 1, b.height);
    if (b.y > 0) {
      ctx.drawImage(sheet, t.x, t.y, t.w, 1, b.x, 0, b.width, b.y + 1);
      if (b.x > 0) ctx.drawImage(sheet, t.x, t.y, 1, 1, 0, 0, b.x + 1, b.y + 1);
      if (right < W) ctx.drawImage(sheet, t.x + t.w - 1, t.y, 1, 1, right - 1, 0, W - right + 1, b.y + 1);
    }
    if (bottom < H) {
      ctx.drawImage(sheet, t.x, t.y + t.h - 1, t.w, 1, b.x, bottom - 1, b.width, H - bottom + 1);
      if (b.x > 0) ctx.drawImage(sheet, t.x, t.y + t.h - 1, 1, 1, 0, bottom - 1, b.x + 1, H - bottom + 1);
      if (right < W) ctx.drawImage(sheet, t.x + t.w - 1, t.y + t.h - 1, 1, 1, right - 1, bottom - 1, W - right + 1, H - bottom + 1);
    }
    ctx.drawImage(sheet, t.x, t.y, t.w, t.h, b.x, b.y, b.width, b.height);
  }

  /** CSS size last given to resize(), for callers that need it. */
  get size(): { width: number; height: number } {
    return { width: this.cssW, height: this.cssH };
  }
}
