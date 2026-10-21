// From a point on the page to a frame on the gaze axis.

export interface Point {
  x: number;
  y: number;
}

export interface GazeCalibration {
  /** θ at the axis's first frame (far left). */
  angleFarLeft: number;
  /** θ at the axis's last frame (slightly right). */
  angleAxisEnd: number;
}

/**
 * θ in degrees from Maple's muzzle H to the target T: 0 = straight down, negative = towards the screen's left,
 * ±180 = straight up.
 */
export function gazeAngle(t: Point, h: Point): number {
  return (Math.atan2(t.x - h.x, t.y - h.y) * 180) / Math.PI;
}

/** θ → u ∈ [0, 1] along the axis, linear between the two calibrated angles, clamped. */
export function angleToU(theta: number, cal: GazeCalibration): number {
  const u = (theta - cal.angleFarLeft) / (cal.angleAxisEnd - cal.angleFarLeft);
  return Math.min(1, Math.max(0, u));
}

/**
 * The fractional index where a rising table reaches `u` (linear between entries). Flat runs return their middle,
 * so a plateau in the measured yaw never makes her snap to one end of it.
 */
export function invertMonotone(table: readonly number[], u: number): number {
  const n = table.length;
  if (n === 0) return 0;
  if (u <= table[0]) return 0;
  if (u >= table[n - 1]) return n - 1;
  let lo = 0;
  let hi = n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (table[mid] < u) lo = mid;
    else hi = mid;
  }
  // table[lo] < u <= table[hi]; widen over equal values on the high side.
  let end = hi;
  while (end + 1 < n && table[end + 1] === table[hi]) end++;
  if (table[hi] === u && end > hi) return (hi + end) / 2;
  const span = table[hi] - table[lo];
  return span > 0 ? lo + (u - table[lo]) / span : lo;
}

/** Source frame number at a fractional tier index (linear between the tier's frames). */
export function indexToSource(src: readonly number[], index: number): number {
  const n = src.length;
  if (index <= 0) return src[0];
  if (index >= n - 1) return src[n - 1];
  const i = Math.floor(index);
  return src[i] + (src[i + 1] - src[i]) * (index - i);
}

/** Fractional tier index for a source frame number (the inverse of indexToSource). */
export function sourceToIndex(src: readonly number[], s: number): number {
  return invertMonotone(src, s);
}

/**
 * The axis position (a source frame number) that points Maple's nose at T. `yaw` and `src` are the tier's axis
 * tables; H is her neutral muzzle on the page.
 */
export function gazeToSource(
  t: Point,
  h: Point,
  yaw: readonly number[],
  src: readonly number[],
  cal: GazeCalibration,
): number {
  const u = angleToU(gazeAngle(t, h), cal);
  return indexToSource(src, invertMonotone(yaw, u));
}
