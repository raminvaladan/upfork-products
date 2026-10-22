// The segment table: which source frames become which clip. Frame numbers are 1-based, as ffmpeg's %03d extraction
// numbers them (frame n is at t = (n - 1) / 24). Measured on maple-source.mp4 (1280×720, 24 fps, 361 frames); a 2×
// upscaled copy of the same video has the same frames, so it drops in without changes here.

export const SOURCE = {
  fps: 24,
  frames: 361,
  /** Frames 1–4 are the brighter conditioning still the video was generated from: never used. */
  firstUsable: 5,
};

/** Clips the hero plays or scrubs. `from`/`to` are inclusive source frames. */
export const CLIPS = {
  /** Neutral → looking down at the board's centre. Played forward once, in the intro. */
  lower: { from: 31, to: 91 },
  /** The gaze axis: far left (150) → slightly right (229), head down. Scrubbed both ways. */
  axis: { from: 150, to: 229 },
  /** Lifts the head and breaks into the smile; reversed, the smile closes as the head goes down. */
  rise: { from: 229, to: 301 },
};

/** Still frames exported on their own. */
export const POSTERS = {
  /** Idle, before the intro: the LCP image. */
  neutral: 18,
  /** The resting smile after any interaction; also the reduced-motion and no-JS picture. */
  smile: 320,
};

/** The intro's lower clip ends here; the engine crossfades from it into the closest axis frame. */
export const JUNCTION = { from: 91, searchAxis: true, headRegion: 0.45 };

/**
 * Frames per clip and tier, thinned by equal motion. "all" keeps every source frame.
 * Scale is relative to the source crop.
 */
export const TIERS = {
  // Desktop: 60 of the axis's 80 frames (the renderer blends neighbours, 1.3 source frames apart) and 16 of lower's 60
  // (played once, in the intro): a quarter less to download and to keep decoded, with no visible difference.
  desktop: { scale: 1, counts: { axis: 60, lower: 16, rise: 30 } },
  mobile: { scale: 0.6, counts: { axis: 40, lower: 12, rise: 16 } },
};

/** Total bytes allowed per tier (frames only); quality steps down before any frame is cut. */
export const BUDGET = { desktop: 5.5 * 1024 * 1024, mobile: 2 * 1024 * 1024 };

/** WebP settings for frames and posters. */
export const ENCODE = { quality: 80, alphaQuality: 90, effort: 6, minQuality: 60 };

/** Frames per atlas at most, and the atlas's longest side. */
export const ATLAS = { maxFrames: 12, maxSide: 4096, gutter: 2 };
