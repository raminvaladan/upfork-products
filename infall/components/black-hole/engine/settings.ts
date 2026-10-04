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

  /**
   * Where the glowing gas starts and fades out. A low innerRadius lets the arch over the top hug the shadow, so the
   * dark above the band and the ring under it read as one circle.
   */
  innerRadius: number;
  outerRadius: number;
  /** Where the gas is hottest and brightest; it cools and dims outward from here (and stays as hot inside it). */
  hotRadius: number;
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
  /** Pulses of light that run along the threads, a little faster than their gas (0 = none, 1 = the default). */
  shimmer: number;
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
  /** Cold dust in the outer disk itself (lensed with it; 0 = none). */
  dust: string;
  dustGain: number;
  dustInner: number;
  dustOuter: number;

  /** Gold dust round the disk: brightness (0 = none). */
  sparkles: number;
  /** How many sparks (changing it re-deals them). */
  sparkleCount: number;
  /** Spark size (1 = a pixel or two in a 1080-row frame). */
  sparkleSize: number;
  /** Where the dust band starts and ends (radius). */
  sparkleInner: number;
  sparkleOuter: number;
  /** Thickness of the dust band as a share of its radius. */
  sparkleThickness: number;
  /** Lens aperture: how far out of focus sparks nearer or farther than the hole get (0 = all sharp). */
  bokeh: number;
  /** Largest bokeh disc, in pixels of a 1080-row frame. */
  bokehMax: number;
  /** Brightness of the dust behind the hole (lifted over it by the lens), relative to the rest. */
  sparkleFarSide: number;
  /** Brightness of the dust well in front of or behind the hole, relative to the dust at its sides. */
  sparkleFrontBack: number;
  /** Spark colours (sRGB hex): most are gold, some pale, a few white. */
  sparkleGold: string;
  sparklePale: string;
  sparkleWhite: string;

  /** The dust lane: a broad blue-grey band along the disk's plane, far behind and around it (0 = none). */
  haze: number;
  hazeColor: string;
  /** Half-width of the lane, degrees of elevation above and below the plane. */
  hazeWidth: number;
  /** Where the lane's middle sits, degrees above (+) or below (−) the line through the hole. */
  hazeOffset: number;
  /** Degrees the lane's plane is turned against the disk's (about the line of sight): it then crosses the band. */
  hazeTilt: number;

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

  /** How far the camera swings with the pointer: degrees round the disk, and up or down. */
  parallaxX: number;
  parallaxY: number;
  /** Seconds the opening takes: stars first, then the gas lighting up from the inside out, then the dust. */
  introDuration: number;
  /** "dark": light on a night sky. "light": the same picture in ink on paper, the hole still black. */
  theme: "dark" | "light";
  /** Paper and inks of the light theme (sRGB hex). */
  paper: string;
  inkSoft: string;
  inkDeep: string;
  inkVoid: string;

  /** A word painted on the sky far behind the hole, bent round it by the lens ("" = none). */
  word: string;
  /** CSS font family and weight for the word, and the gap between its letters (em). */
  wordFont: string;
  wordWeight: number;
  wordSpacing: number;
  /** How wide the word is, as a share of the frame's width. */
  wordWidth: number;
  /** Opacity of the word, and its colour in each theme. */
  wordGain: number;
  wordColor: string;
  wordColorLight: string;
  /** 1 = the word is bent as physics says everywhere; lower keeps it readable away from the rim. */
  wordLens: number;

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

  innerRadius: 1.7,
  hotRadius: 2.6,
  outerRadius: 16,
  falloff: 2.3,
  tail: 0.004,
  innerSoftness: 0.6,
  limb: 1,
  diskGain: 0.4,
  density: 1.4,
  spin: 1.8,
  shimmer: 1,
  spinDirection: -1,
  doppler: 0.4,
  strands: 0.9,
  filamentScale: 1,
  threadWidth: 2.2,
  clump: 0.45,
  secondary: 12,
  secondaryWidth: 0.2,
  secondaryInner: 0.72,
  photonRing: 0,
  crescentBias: 1,
  crescentAngle: -72,
  crescentSpan: 82,
  hot: "#ffffff",
  warm: "#ffd9b0",
  ember: "#ec8a46",
  dust: "#3d4a68",
  dustGain: 0,
  dustInner: 10,
  dustOuter: 50,

  sparkles: 1.1,
  sparkleCount: 95000,
  sparkleSize: 1,
  sparkleInner: 10,
  sparkleOuter: 45,
  sparkleThickness: 0.005,
  bokeh: 0.15,
  bokehMax: 7,
  sparkleFarSide: 0,
  sparkleFrontBack: 0.12,
  sparkleGold: "#ffa53a",
  sparklePale: "#ffd49a",
  sparkleWhite: "#fff1e0",

  haze: 0.8,
  hazeColor: "#4a5870",
  hazeWidth: 6,
  hazeOffset: 0,
  hazeTilt: -6,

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

  theme: "dark",
  paper: "#f3eee6",
  inkSoft: "#a07a5e",
  inkDeep: "#4a1f0b",
  inkVoid: "#0a0706",

  word: "",
  wordFont: "Geist, \"Helvetica Neue\", Arial, sans-serif",
  wordWeight: 600,
  wordSpacing: 0.3,
  wordWidth: 0.5,
  wordGain: 0.08,
  wordColor: "#fff2e2",
  wordColorLight: "#2a1a10",
  wordLens: 0.5,

  parallaxX: 4,
  parallaxY: 1.5,
  introDuration: 3.2,
  timeOffset: 0,
  debug: 0,
  renderScale: 1,
  maxDpr: 2,
};
