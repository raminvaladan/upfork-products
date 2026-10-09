import { clamp } from "./loop";
import { projectDistance } from "./velocity";

export type SnapInput = {
  /** Track offset at release, px. */
  offset: number;
  /** Track offset when the gesture began, px. */
  startOffset: number;
  /** Track velocity at release, px/ms (positive moves towards later slides). */
  velocity: number;
  step: number;
  count: number;
  loop: boolean;
};

/** Below this release speed (px/ms) a gesture is a placement, not a flick. */
export const FLICK_SPEED = 0.3;

/**
 * Where a released gesture comes to rest: the projected landing point, snapped to the nearest card boundary.
 * A flick never travels more than half the slides from where the gesture began, and a quick flick that would
 * round back to its own card moves one card in the direction it was thrown.
 */
export function snapTarget({ offset, startOffset, velocity, step, count, loop }: SnapInput): number {
  const start = Math.round(startOffset / step);
  let target = Math.round((offset + projectDistance(velocity)) / step);
  const cap = Math.max(1, Math.floor(count / 2));
  target = clamp(target, start - cap, start + cap);
  if (target === start && Math.abs(velocity) > FLICK_SPEED && Math.sign(offset - startOffset) === Math.sign(velocity)) {
    target = start + Math.sign(velocity);
  }
  if (!loop) target = clamp(target, 0, count - 1);
  return target * step || 0; // never -0
}

/** Nearest card boundary, leaning a little in the direction of travel (used where a wheel gesture stops). */
export function nearest(offset: number, step: number, count: number, loop: boolean, lean = 0): number {
  const target = Math.round((offset + lean) / step);
  return (loop ? target : clamp(target, 0, count - 1)) * step || 0;
}
