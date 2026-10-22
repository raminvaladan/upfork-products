// The shape of the generated maple-manifest.ts (written by scripts/maple-frames/build.mjs).

export type ClipName = "lower" | "axis" | "rise";
export type TierName = "desktop" | "mobile";
export type PosterName = "neutral" | "smile";

export interface AtlasInfo {
  url: string;
  width: number;
  height: number;
  bytes: number;
  /** The finest coarse-to-fine pass inside: 0 = every 8th frame … 3 = the odd ones. */
  level: number;
}

export interface ClipTier {
  /** Source frame number of each frame, ascending. */
  src: number[];
  /** Per frame: [atlas index, x, y] of its top-left corner in that atlas. */
  rects: [number, number, number][];
  atlases: AtlasInfo[];
  /** Per frame: the muzzle, as a fraction of the crop (x, y). */
  muzzle: [number, number][];
  /** Per frame: her head (see HeadEdges). */
  head: HeadEdges[];
  /** `axis` only: 0 = looking far left (its first frame) … 1 = slightly right (its last), rising. */
  yaw?: number[];
}

export interface TierInfo {
  /** Relative to the 720-line source crop. */
  scale: number;
  frame: { width: number; height: number };
  bytes: number;
  clips: Record<ClipName, ClipTier>;
}

export interface PosterSet {
  /** Keyed by the scarf colour ("#7a1f22") or "native". */
  variants: Record<string, Record<TierName, string>>;
  bytes: Record<TierName, number>;
}

export interface MapleManifest {
  version: string;
  source: { width: number; height: number; fps: number; frames: number };
  /** The union of every kept frame's opaque box, padded, in source pixels. */
  crop: { x: number; y: number; width: number; height: number };
  /** The video's background colour, measured on the border. */
  background: string;
  /** Fractions of the crop: the top of the horns, the hooves' line, and the hooves' horizontal centre and spread. */
  figure: { top: number; feet: number; stanceX: number; stanceWidth: number };
  /** The muzzle in the neutral and the smiling poster (fractions of the crop). */
  muzzle: { neutral: [number, number]; smile: [number, number] };
  /** Her head in the neutral and the smiling poster. */
  head: { neutral: HeadEdges; smile: HeadEdges };
  /** The axis frame (source number) closest to the end of `lower`, crossfaded over `frames` frames. */
  junction: { source: number; frames: number };
  scarf: { meanLuma: number };
  posters: {
    size: Record<TierName, { width: number; height: number }>;
    neutral: PosterSet;
    smile: PosterSet;
    /** A 16 px picture of the neutral poster, blurred by scaling, shown until the poster arrives. */
    placeholder: string;
  };
  tiers: Record<TierName, TierInfo>;
}

/**
 * Her head in one frame: the left cheek and the left of the whole head (an ear), the right cheek and the right of the
 * whole head, as fractions of the crop's width, and the top of the head (the horns) as a fraction of its height.
 */
export type HeadEdges = [cheekLeft: number, headLeft: number, cheekRight: number, headRight: number, top: number];
