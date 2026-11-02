/**
 * WCAG 2.2 contrast for the colour tokens, measured rather than eyeballed.
 *
 * Shared by `scripts/check-contrast.mjs` (the build-time check over globals.css) and the `/dev/tokens` page (the
 * same ratios measured live in the browser). Plain, erasable TypeScript so Node can run it with type stripping.
 */

/** A colour in gamma-encoded sRGB, channels 0–1, plus alpha. */
export type Rgba = { r: number; g: number; b: number; a: number }

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))

function srgbEncode(linear: number) {
  const v = clamp01(linear)
  return v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055
}

function srgbDecode(encoded: number) {
  return encoded <= 0.04045 ? encoded / 12.92 : Math.pow((encoded + 0.055) / 1.055, 2.4)
}

const GAMUT_EPSILON = 0.0005

function fromLinear(lr: number, lg: number, lb: number, alpha: number): Rgba & { inGamut: boolean } {
  const inGamut = [lr, lg, lb].every((v) => v >= -GAMUT_EPSILON && v <= 1 + GAMUT_EPSILON)
  return { r: srgbEncode(lr), g: srgbEncode(lg), b: srgbEncode(lb), a: alpha, inGamut }
}

/** OKLCH (L 0–1, C, H in degrees) to gamma-encoded sRGB. Out-of-gamut channels are clipped. */
export function oklchToRgb(l: number, c: number, h: number, alpha = 1): Rgba & { inGamut: boolean } {
  const hue = (h * Math.PI) / 180
  return oklabToRgb(l, c * Math.cos(hue), c * Math.sin(hue), alpha)
}

/** OKLab (L 0–1, a, b) to gamma-encoded sRGB. */
export function oklabToRgb(l: number, a: number, b: number, alpha = 1): Rgba & { inGamut: boolean } {
  const l_ = l + 0.3963377774 * a + 0.2158037573 * b
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b
  const s_ = l - 0.0894841775 * a - 1.291485548 * b
  const L = l_ ** 3
  const M = m_ ** 3
  const S = s_ ** 3
  const lr = 4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S
  const lg = -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S
  const lb = -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S
  return fromLinear(lr, lg, lb, alpha)
}

/**
 * CIE Lab (D50, L 0–100) to gamma-encoded sRGB, per CSS Color 4. Browsers report the tokens in this form: the CSS
 * build (Lightning CSS) rewrites every oklch() into a hex fallback plus an `@supports (color: lab(0% 0 0))` block.
 */
export function labToRgb(l: number, a: number, b: number, alpha = 1): Rgba & { inGamut: boolean } {
  const kappa = 24389 / 27
  const epsilon = 216 / 24389
  const fy = (l + 16) / 116
  const fx = fy + a / 500
  const fz = fy - b / 200
  const xr = fx ** 3 > epsilon ? fx ** 3 : (116 * fx - 16) / kappa
  const yr = l > kappa * epsilon ? fy ** 3 : l / kappa
  const zr = fz ** 3 > epsilon ? fz ** 3 : (116 * fz - 16) / kappa
  // D50 white point, then Bradford adaptation to D65, then XYZ → linear sRGB
  const X = xr * (0.3457 / 0.3585)
  const Y = yr
  const Z = zr * ((1 - 0.3457 - 0.3585) / 0.3585)
  const x65 = 0.955473421488075 * X - 0.02309845494876471 * Y + 0.06325924320057072 * Z
  const y65 = -0.0283697093338637 * X + 1.0099953980813041 * Y + 0.021041441191917323 * Z
  const z65 = 0.012314014864481998 * X - 0.020507649298898964 * Y + 1.330365926242124 * Z
  return fromLinear(
    3.2409699419045226 * x65 - 1.537383177570094 * y65 - 0.4986107602930034 * z65,
    -0.9692436362808796 * x65 + 1.8759675015077202 * y65 + 0.04155505740717559 * z65,
    0.05563007969699366 * x65 - 0.20397695888897652 * y65 + 1.0569715142428786 * z65,
    alpha,
  )
}

// Groups: 1 L, 2 "%", 3 a/C, 4 "%", 5 b/H, 6 alpha, 7 "%". Numbers as browsers print them: "-.09", "1e-5".
const NUM = String.raw`(-?[\d.]+(?:e-?\d+)?)`
const ALPHA = String.raw`(?:\s*\/\s*${NUM}(%?))?`
const threeChannel = (name: string) =>
  new RegExp(String.raw`^${name}\(\s*${NUM}(%?)\s+${NUM}(%?)\s+${NUM}(?:deg)?${ALPHA}\s*\)$`)
const OKLCH = threeChannel("oklch")
const OKLAB = threeChannel("oklab")
const LAB = threeChannel("lab")

/**
 * Parses the colour strings the tokens use and browsers return from getComputedStyle: `oklch()`, `oklab()`,
 * `lab()` (with optional `/ alpha`), `rgb()` / `rgba()` and `#rrggbb`.
 */
export function parseColor(input: string): Rgba | null {
  const text = input.trim().toLowerCase()
  const channels = (m: RegExpMatchArray, lightScale: number) => {
    const l = Number(m[1]) / (m[2] ? 100 / lightScale : 1)
    const alpha = m[6] === undefined ? 1 : Number(m[6]) / (m[7] ? 100 : 1)
    return { l, x: Number(m[3]), y: Number(m[5]), alpha }
  }
  const oklch = text.match(OKLCH)
  if (oklch) {
    const { l, x, y, alpha } = channels(oklch, 1)
    return oklchToRgb(l, x, y, alpha)
  }
  const oklab = text.match(OKLAB)
  if (oklab) {
    const { l, x, y, alpha } = channels(oklab, 1)
    return oklabToRgb(l, x, y, alpha)
  }
  const lab = text.match(LAB)
  if (lab) {
    // lab() lightness: "98.2%" and "98.2" both mean 98.2 on the 0–100 scale
    const { x, y, alpha } = channels(lab, 100)
    return labToRgb(Number(lab[1]), x, y, alpha)
  }
  const rgb = text.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)\s*(?:[,/]\s*([\d.]+)(%?))?\s*\)$/)
  if (rgb) {
    const alpha = rgb[4] === undefined ? 1 : Number(rgb[4]) / (rgb[5] ? 100 : 1)
    return { r: Number(rgb[1]) / 255, g: Number(rgb[2]) / 255, b: Number(rgb[3]) / 255, a: alpha }
  }
  const hex = text.match(/^#([0-9a-f]{6})$/)
  if (hex) {
    const n = parseInt(hex[1], 16)
    return { r: ((n >> 16) & 255) / 255, g: ((n >> 8) & 255) / 255, b: (n & 255) / 255, a: 1 }
  }
  return null
}

/** Paints `top` over an opaque `bottom`, the way browsers composite (in gamma-encoded sRGB). */
export function composite(top: Rgba, bottom: Rgba): Rgba {
  const a = top.a
  return {
    r: top.r * a + bottom.r * (1 - a),
    g: top.g * a + bottom.g * (1 - a),
    b: top.b * a + bottom.b * (1 - a),
    a: 1,
  }
}

export function relativeLuminance({ r, g, b }: Rgba) {
  return 0.2126 * srgbDecode(r) + 0.7152 * srgbDecode(g) + 0.0722 * srgbDecode(b)
}

/** WCAG contrast ratio of a foreground over an opaque background (a translucent foreground is composited first). */
export function contrastRatio(foreground: Rgba, background: Rgba) {
  const fg = foreground.a < 1 ? composite(foreground, background) : foreground
  const l1 = relativeLuminance(fg)
  const l2 = relativeLuminance(background)
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)
}

export function toHex({ r, g, b }: Rgba) {
  const byte = (v: number) =>
    Math.round(clamp01(v) * 255)
      .toString(16)
      .padStart(2, "0")
  return `#${byte(r)}${byte(g)}${byte(b)}`
}
