// The scarf recolour, as plain math. The WebGL shader (renderer-gl.ts) runs the same steps per pixel, the frame
// pipeline bakes the recoloured posters with these functions, and the tests prove what the mask leaves alone.
// Colours are 0–1 sRGB values, as the frames store them. This file imports nothing: Node runs it directly.

/**
 * Where the native mustard scarf sits in HSV (hue in degrees), measured on the frames: the knit is hue 27–45° at
 * saturation 0.8–0.9; the chestnut fur is 12–21°, and the irises 18–30° but darker (value ≤ 0.43). So the band runs
 * 26–48°, feathered at both ends, and its low end (below 28–33°) asks for scarf-level saturation and value, which
 * leaves the eyes, the tan face patches and the fur alone.
 */
export const SCARF_MASK = {
  hueFrom: 26,
  hueFromFeather: 5,
  hueTo: 48,
  hueToFeather: 6,
  /** Between these hues the floor below eases from the low-band floor to the normal one. */
  lowBand: [28, 33],
  satMin: 0.45,
  satMinLow: 0.82,
  valMin: 0.3,
  valMinLow: 0.52,
  soft: 0.06,
} as const;

/** The knit's shading is kept by scaling the target with the pixel's own brightness, raised to this power. */
export const SCARF_GAMMA = 0.9;

export function rgbToHsv(r: number, g: number, b: number): [number, number, number] {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d > 1e-6) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, max > 1e-6 ? d / max : 0, max];
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/** 0–1: how much of this pixel is scarf. The shader in renderer-gl.ts runs the same steps. */
export function scarfMask(r: number, g: number, b: number): number {
  const [h, s, v] = rgbToHsv(r, g, b);
  const m = SCARF_MASK;
  const hue = smoothstep(m.hueFrom - m.hueFromFeather, m.hueFrom, h) * (1 - smoothstep(m.hueTo, m.hueTo + m.hueToFeather, h));
  if (hue <= 0) return 0;
  const low = 1 - smoothstep(m.lowBand[0], m.lowBand[1], h);
  const satFloor = m.satMin + (m.satMinLow - m.satMin) * low;
  const valFloor = m.valMin + (m.valMinLow - m.valMin) * low;
  return hue * smoothstep(satFloor - m.soft, satFloor, s) * smoothstep(valFloor - m.soft, valFloor, v);
}

/** Rec. 709 luma of sRGB values. */
export function luma(r: number, g: number, b: number): number {
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * The recoloured pixel: target × (luma / meanLuma)^0.9, clamped, mixed in by the mask and by `amount`
 * (0 keeps the native scarf; the palette cross-fade tweens it).
 */
export function recolour(
  rgb: readonly [number, number, number],
  target: readonly [number, number, number],
  meanLuma: number,
  amount = 1,
): [number, number, number] {
  const [r, g, b] = rgb;
  const k = scarfMask(r, g, b) * amount;
  if (k <= 0) return [r, g, b];
  const shade = Math.pow(Math.max(1e-4, luma(r, g, b)) / meanLuma, SCARF_GAMMA);
  const out: [number, number, number] = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const v = Math.min(1, Math.max(0, target[c] * shade));
    out[c] = rgb[c] + (v - rgb[c]) * k;
  }
  return out;
}

/** "#7A1F22" → [0.478, 0.122, 0.133]. */
export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.replace(/./g, (c) => c + c) : h;
  const n = parseInt(full, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
