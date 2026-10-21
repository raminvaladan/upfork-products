// The probe rail's fill: the six doneness colours as one continuous gradient. Many stops, interpolated in OKLab
// with eased steps between the six colours, so there are no visible bands and no flat runs.

function srgbToLinear(c: number) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
function linearToSrgb(c: number) {
  return c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
}

export function hexToOklab(hex: string): [number, number, number] {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = srgbToLinear(((n >> 16) & 255) / 255);
  const g = srgbToLinear(((n >> 8) & 255) / 255);
  const b = srgbToLinear((n & 255) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

export function oklabToHex([L, a, b]: [number, number, number]): string {
  const l = Math.pow(L + 0.3963377774 * a + 0.2158037573 * b, 3);
  const m = Math.pow(L - 0.1055613458 * a - 0.0638541728 * b, 3);
  const s = Math.pow(L - 0.0894841775 * a - 1.291485548 * b, 3);
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return (
    "#" +
    rgb
      .map((c) => Math.round(Math.min(1, Math.max(0, linearToSrgb(c))) * 255).toString(16).padStart(2, "0"))
      .join("")
  );
}

/**
 * Colours at `count` evenly spaced points along the six stops. Between two stops the mix follows a gentle ease
 * (part linear, part smoothstep): pure smoothstep would stall at every stop, a plateau the eye reads as a band.
 */
export function railColours(colours: string[], count = 51): string[] {
  const labs = colours.map(hexToOklab);
  const out: string[] = [];
  for (let k = 0; k < count; k++) {
    const t = (k / (count - 1)) * (labs.length - 1);
    const i = Math.min(labs.length - 2, Math.floor(t));
    const f = t - i;
    const e = 0.6 * f + 0.4 * (f * f * (3 - 2 * f));
    const a = labs[i];
    const b = labs[i + 1];
    out.push(oklabToHex([a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e]));
  }
  return out;
}

/** The CSS gradient for the rail: the six colours sit exactly under the six detents (at 0%, 20% … 100%). */
export function railGradient(colours: string[], count = 51): string {
  const cs = railColours(colours, count);
  return `linear-gradient(90deg, ${cs.map((c, i) => `${c} ${((i / (cs.length - 1)) * 100).toFixed(2)}%`).join(", ")})`;
}
