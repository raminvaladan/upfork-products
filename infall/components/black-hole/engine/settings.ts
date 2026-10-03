/**
 * Everything that shapes the black hole, in one flat object (easy to tune from a panel and to save as JSON).
 * Lengths are in Schwarzschild radii: the horizon is 1, the photon sphere 1.5, the innermost stable orbit 3.
 */
export type BlackHoleSettings = {
  /** Camera distance from the hole. */
  distance: number;
  /** Degrees between the line of sight and the disk's axis: 90 is edge on. */
  inclination: number;
  /** Degrees round the disk's axis (which part of the disk faces the camera). */
  azimuth: number;
  /** Degrees the whole picture is turned (the disk then runs uphill to the right). */
  roll: number;
  /** Vertical field of view, degrees. */
  fov: number;
  /** Lens shift in fractions of half the frame: moves the hole on screen without changing how it looks. */
  shiftX: number;
  shiftY: number;

  /** Where the glowing gas starts and fades out. */
  innerRadius: number;
  outerRadius: number;
  /** How fast the disk dims outward (power of r). */
  falloff: number;
  /** A faint tail beyond the bright inner disk (0 = none), fading slowly out to outerRadius. */
  tail: number;
  /** How far the inner edge takes to fade in (in Schwarzschild radii). */
  innerSoftness: number;
  /** How much brighter the gas looks edge on, where the eye looks through more of it (1 = thin gas, physical). */
  limb: number;
  /** Brightness of the gas where it is opaque. */
  diskGain: number;
  /** Optical depth: how solid the disk looks. */
  density: number;
  /** Angular speed at r = 1 in rad/s; Kepler slows it as r^-1.5. */
  spin: number;
  /** 1 = the gas comes toward the camera on the right (that side is brighter), -1 = on the left. */
  spinDirection: 1 | -1;
  /** 0 = both sides alike, 1 = the full physical Doppler beaming and colour shift. */
  doppler: number;
  /** 0 = smooth gas, 1 = strong filaments. */
  strands: number;
  /** Above 1 makes the filaments finer. */
  filamentScale: number;
  /** Thickness of each thread (1 = hairlines, 2 = ribbons). */
  threadWidth: number;
  /** How much the brightness varies in big patches round the disk (0 = even). */
  clump: number;
  /** Brightness of the light that went round the hole first (the ring under the shadow); 1 = physical. */
  secondary: number;
  /** How far out from the inner edge that ring reaches before fading (smaller = thinner crescent). */
  secondaryWidth: number;
  /** Where that ring starts, as a fraction of innerRadius (lower = it hugs the shadow). */
  secondaryInner: number;
  /** Brightness of the photon ring (light that circled the hole more than once); thinner than a pixel at hero size. */
  photonRing: number;
  /** 0 = the ring is even all round; 1 = it fades away from crescentAngle, leaving a crescent. */
  crescentBias: number;
  /** Screen direction (degrees, 0 = right, -90 = down) where the crescent is brightest. */
  crescentAngle: number;
  /** Half the arc the crescent covers, degrees (it fades out over the last ~25°). */
  crescentSpan: number;
  /** Colour ramp from the hottest gas to the coolest (sRGB hex). */
  hot: string;
  warm: string;
  ember: string;
  /** The cold outer dust. */
  dust: string;
  dustGain: number;
  dustInner: number;
  dustOuter: number;

  starGain: number;
  starDensity: number;
  /** 1 = stars lensed as physics says everywhere (arcs across the frame); lower keeps the full bend near the rim only. */
  starLens: number;

  exposure: number;
  bloom: number;
  /** 0 = tight glow, 1 = wide halo. */
  bloomRadius: number;
  /** Colour of the halo (sRGB hex); white keeps the light's own colour. */
  bloomTint: string;
  toneMapping: "aces" | "agx";
  saturation: number;
  contrast: number;
  /** Below 0 cools the picture, above 0 warms it. */
  warmth: number;
  vignette: number;
  grain: number;

  /** Seconds added to the clock: which moment of the disk's turning the first frame shows. */
  timeOffset: number;
  /** Diagnostic views: 0 = off, 1 = crossings, 2 = pixel footprints. */
  debug: number;
  /** Fraction of the canvas resolution the light paths are traced at. */
  renderScale: number;
  /** Highest device pixel ratio honoured. */
  maxDpr: number;
};

export const DEFAULT_SETTINGS: BlackHoleSettings = {
  distance: 34,
  inclination: 84.5,
  azimuth: 0,
  roll: -14,
  fov: 30,
  shiftX: 0.05,
  shiftY: 0,

  innerRadius: 2.6,
  outerRadius: 20,
  falloff: 2.3,
  tail: 0.02,
  innerSoftness: 0.6,
  limb: 1,
  diskGain: 0.4,
  density: 1.4,
  spin: 1.2,
  spinDirection: -1,
  doppler: 0.4,
  strands: 0.9,
  filamentScale: 1,
  threadWidth: 2.2,
  clump: 0.45,
  secondary: 28,
  secondaryWidth: 0.42,
  secondaryInner: 0.72,
  photonRing: 0,
  crescentBias: 1,
  crescentAngle: -72,
  crescentSpan: 64,
  hot: "#ffffff",
  warm: "#ffd9b0",
  ember: "#ec8a46",
  dust: "#3d4a68",
  dustGain: 0.06,
  dustInner: 10,
  dustOuter: 50,

  starGain: 0.5,
  starDensity: 0.2,
  starLens: 0.08,

  exposure: 1,
  bloom: 0.2,
  bloomRadius: 0.86,
  bloomTint: "#ffd2a8",
  toneMapping: "aces",
  saturation: 1,
  contrast: 1.05,
  warmth: 0.1,
  vignette: 0.25,
  grain: 0.02,

  timeOffset: 0,
  debug: 0,
  renderScale: 1,
  maxDpr: 2,
};
