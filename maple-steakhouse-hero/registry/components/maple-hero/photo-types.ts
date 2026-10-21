import type { CutId, DonenessKey } from "./hero-settings";

export interface PlatePhoto {
  /** 192 px wide; `src2x` is 384. */
  src: string;
  src2x: string;
  /** Width / height of the cut-out. */
  aspect: number;
  /** The plate's centre, as fractions of the cut-out (x, y). */
  focal: [number, number];
  /** The plate's radius as a fraction of the cut-out's width. */
  radius: number;
  bytes: number;
}

export interface SlicePhoto {
  /** 240 px square; `src2x` is 480. */
  src: string;
  src2x: string;
  bytes: number;
}

export interface PhotoManifest {
  plates: Partial<Record<CutId, PlatePhoto>>;
  slices: Partial<Record<DonenessKey, SlicePhoto>>;
}
