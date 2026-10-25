/** OKLCH → sRGB and WCAG contrast, used by the theme tests to prove every preset meets the contrast rules. */

export function oklchToRgb(l: number, c: number, hDeg: number): [number, number, number] {
  const h = (hDeg * Math.PI) / 180
  const a = c * Math.cos(h)
  const b = c * Math.sin(h)
  const l_ = l + 0.3963377774 * a + 0.2158037573 * b
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b
  const s_ = l - 0.0894841775 * a - 1.291485548 * b
  const L = l_ ** 3
  const M = m_ ** 3
  const S = s_ ** 3
  const r = 4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S
  const g = -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S
  const bl = -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S
  const gamma = (x: number) => {
    const v = Math.max(0, Math.min(1, x))
    return v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055
  }
  return [gamma(r), gamma(g), gamma(bl)]
}

export function parseOklch(css: string): [number, number, number] {
  const m = css.match(/oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)/)
  if (!m) throw new Error(`Not an oklch() colour: ${css}`)
  return [Number(m[1]), Number(m[2]), Number(m[3])]
}

export function luminance([r, g, b]: [number, number, number]): number {
  const lin = (x: number) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4)
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
}

export function contrast(a: string, b: string): number {
  const la = luminance(oklchToRgb(...parseOklch(a)))
  const lb = luminance(oklchToRgb(...parseOklch(b)))
  const [hi, lo] = la > lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}

export function toHex(css: string): string {
  const [r, g, b] = oklchToRgb(...parseOklch(css))
  return "#" + [r, g, b].map((x) => Math.round(x * 255).toString(16).padStart(2, "0")).join("")
}

/** A colour token as MapLibre can paint it (paint properties can't read CSS variables): `rgba()` from its oklch value. */
export function tokenRgba(name: string, alpha = 1, fallback = "rgba(59,111,224,1)"): string {
  if (typeof document === "undefined") return fallback
  try {
    const [r, g, b] = oklchToRgb(...parseOklch(getComputedStyle(document.documentElement).getPropertyValue(name)))
    return `rgba(${Math.round(r * 255)},${Math.round(g * 255)},${Math.round(b * 255)},${alpha})`
  } catch {
    return fallback
  }
}
