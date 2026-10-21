// Canvas 2D fallback for browsers without WebGL2: the same frames and the same blending, no scarf recolour and no
// rim light (every palette keeps the native mustard scarf).

import type { DrawLayer, PaletteUniforms, Renderer } from "./renderer";

export class CanvasRenderer implements Renderer<ImageBitmap> {
  readonly kind = "2d" as const;
  private ctx: CanvasRenderingContext2D;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) throw new Error("Canvas 2D is not available");
    this.ctx = ctx;
  }

  upload(bitmap: ImageBitmap): ImageBitmap {
    return bitmap;
  }

  release(bitmap: ImageBitmap): void {
    bitmap.close();
  }

  resize(width: number, height: number): void {
    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }
  }

  setPalette(p: PaletteUniforms): void {
    void p;
  }

  draw(layers: DrawLayer<ImageBitmap>[], mix: number, dest: { x: number; y: number; w: number; h: number }): void {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (!layers.length) return;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    const one = (l: DrawLayer<ImageBitmap>, alpha: number) => {
      ctx.globalAlpha = alpha;
      ctx.drawImage(l.handle, l.x, l.y, l.w, l.h, dest.x, dest.y, dest.w, dest.h);
    };
    if (layers.length === 1 || mix <= 0) {
      ctx.globalCompositeOperation = "source-over";
      one(layers[0], 1);
    } else {
      // "lighter" adds premultiplied colour: (1 - t)·A + t·B exactly, the same blend the shader does.
      ctx.globalCompositeOperation = "source-over";
      one(layers[0], 1 - mix);
      ctx.globalCompositeOperation = "lighter";
      one(layers[1], mix);
      ctx.globalCompositeOperation = "source-over";
    }
    ctx.globalAlpha = 1;
  }

  dispose(): void {}
}
