// What both renderers share: the layer they draw, the palette uniforms, and turning the controller's DrawSpec into
// exact atlas frames (blending two neighbours only when both are really there).

import type { DrawSpec, FrameRef } from "./controller";
import type { FrameStore } from "./frame-store";
import { sourceToIndex } from "./gaze";
import type { TierInfo } from "./types";

export interface DrawLayer<H> {
  handle: H;
  /** The frame's rect in its atlas, px. */
  x: number;
  y: number;
  w: number;
  h: number;
  /** Which frame this is (clip:index), so the renderer can tell when nothing changed. */
  id: string;
}

export interface PaletteUniforms {
  /** Target scarf colour, sRGB 0–1. */
  scarf: [number, number, number];
  /** 0 keeps the native mustard, 1 is the full recolour. */
  scarfAmount: number;
  rim: [number, number, number];
  rimStrength: number;
  meanLuma: number;
}

export interface Renderer<H> {
  readonly kind: "gl" | "2d";
  upload(bitmap: ImageBitmap): H;
  release(handle: H): void;
  resize(width: number, height: number): void;
  setPalette(p: PaletteUniforms): void;
  draw(layers: DrawLayer<H>[], mix: number, dest: { x: number; y: number; w: number; h: number }): void;
  dispose(): void;
}

/**
 * Between two neighbouring frames, each is drawn alone for the first and last quarter of the way and they crossfade
 * (smoothly) only in the middle half: a 50/50 mix of two poses reads as a soft double image, so it is kept short.
 */
const HOLD = 0.25;
const blendWeight = (f: number) => {
  const t = Math.min(1, Math.max(0, (f - HOLD) / (1 - 2 * HOLD)));
  return t * t * (3 - 2 * t);
};

function layer<H>(store: FrameStore<H>, tier: TierInfo, ref: FrameRef, index: number): DrawLayer<H> | null {
  const f = store.frame(ref.clip, index);
  if (!f) return null;
  return { handle: f.handle, x: f.x, y: f.y, w: tier.frame.width, h: tier.frame.height, id: `${ref.clip}:${f.index}` };
}

/** One position → one frame, or its two exact neighbours with a weight. */
function resolveRef<H>(store: FrameStore<H>, tier: TierInfo, ref: FrameRef): { layers: DrawLayer<H>[]; mix: number } {
  const src = tier.clips[ref.clip].src;
  const idx = sourceToIndex(src, ref.s);
  const i0 = Math.floor(idx);
  const i1 = Math.min(src.length - 1, i0 + 1);
  const f = idx - i0;
  const w = blendWeight(f);
  if (w > 0 && w < 1 && i1 !== i0 && store.has(ref.clip, i0) && store.has(ref.clip, i1)) {
    const a = layer(store, tier, ref, i0);
    const b = layer(store, tier, ref, i1);
    if (a && b) return { layers: [a, b], mix: w };
  }
  // Never blend with a stand-in several frames away: that reads as blur. The nearest resident frame alone.
  const one = layer(store, tier, ref, f >= 0.5 ? i1 : i0);
  return { layers: one ? [one] : [], mix: 0 };
}

/** The layers to draw for a DrawSpec: up to two frames and the weight of the second. */
export function resolveDraw<H>(store: FrameStore<H>, tier: TierInfo, spec: DrawSpec): { layers: DrawLayer<H>[]; mix: number } {
  if (!spec.b) return resolveRef(store, tier, spec.a);
  // A crossfade between two clips (the junction): each side snaps to its nearest frame.
  const a = resolveRef(store, tier, { ...spec.a, s: Math.round(spec.a.s) });
  const b = resolveRef(store, tier, { ...spec.b, s: Math.round(spec.b.s) });
  const la = a.layers[0];
  const lb = b.layers[0];
  if (la && lb) return { layers: [la, lb], mix: spec.mix };
  return { layers: la ? [la] : lb ? [lb] : [], mix: 0 };
}

/**
 * Where the frame goes in the canvas: the crop scaled to the canvas height and centred, its hooves on the
 * canvas's bottom edge.
 */
export function fitFrame(canvasW: number, canvasH: number, frameW: number, frameH: number) {
  const scale = Math.min(canvasW / frameW, canvasH / frameH);
  const w = frameW * scale;
  const h = frameH * scale;
  return { x: (canvasW - w) / 2, y: canvasH - h, w, h, scale };
}
