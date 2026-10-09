/** Remainder that is never negative: mod(-1, 5) === 4. */
export function mod(a: number, n: number): number {
  return ((a % n) + n) % n;
}

export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/**
 * Where a card sits relative to the anchor, in px, given the track's offset.
 *
 * With `loopLength` the result wraps into [-L/2, L/2): every card moves round the loop on its own, so the loop
 * has no seam at any offset or speed and nothing is ever cloned or jumped back. Without it the track is straight.
 */
export function slotPosition(base: number, offset: number, loopLength?: number): number {
  const x = base - offset;
  return loopLength ? mod(x + loopLength / 2, loopLength) - loopLength / 2 : x;
}

/** The slide nearest the anchor at this offset. */
export function indexAt(offset: number, step: number, count: number, loop: boolean): number {
  const i = Math.round(offset / step);
  return loop ? mod(i, count) : clamp(i, 0, count - 1);
}

/**
 * How many times the slides are laid round the loop. Few slides on a wide screen would leave the loop shorter
 * than what is visible, and cards would be seen jumping from one end to the other; laying them round twice
 * (or more) keeps the loop longer than the stage plus a card's worth of margin on each side.
 */
export function loopCopies(count: number, step: number, stage: number): number {
  if (count < 1 || step <= 0) return 1;
  return Math.max(1, Math.ceil((stage + 3 * step) / (count * step)));
}

/** Offset for a non-looping track that is dragged past an end: the overshoot is resisted, not blocked. */
export function rubberBand(value: number, min: number, max: number, resistance = 0.35): number {
  if (value < min) return min - (min - value) * resistance;
  if (value > max) return max + (value - max) * resistance;
  return value;
}

/** The offset that brings `index` to the anchor by the shortest way round from `offset`. */
export function offsetForIndex(index: number, offset: number, step: number, count: number, loop: boolean): number {
  if (!loop) return clamp(index, 0, count - 1) * step;
  const here = Math.round(offset / step);
  let delta = mod(index - mod(here, count), count);
  if (delta > count / 2) delta -= count;
  return (here + delta) * step;
}
