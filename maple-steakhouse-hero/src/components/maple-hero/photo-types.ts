import type { CutId, DonenessKey } from "./hero-settings";

export interface PlatePhoto {
  /** 192 px wide; `src2x` is 384. */
  src: string;
  src2x: string;
  /** Width / height of the cut-out. */
  aspect: number;
  /** The centre of the plate's rim, as fractions of the cut-out (x, y). */
  focal: [number, number];
  /** The rim's box (x, y, width, height) as fractions of the cut-out; a bone may reach past it. */
  rim: [number, number, number, number];
  bytes: number;
}

export interface SlicePhoto {
  /** 240 px square; `src2x` is 360. */
  src: string;
  src2x: string;
  bytes: number;
}

export interface PhotoManifest {
  plates: Partial<Record<CutId, PlatePhoto>>;
  slices: Partial<Record<DonenessKey, SlicePhoto>>;
}
