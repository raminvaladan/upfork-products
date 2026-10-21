// A critically damped spring on one number (Maple's position along the gaze axis, in source frames).

export interface SpringState {
  x: number;
  v: number;
}

export interface SpringOptions {
  /** Stiffness; damping is 2√k, so the spring never rings. */
  k: number;
  /** Top speed, units per second. */
  maxSpeed: number;
  min: number;
  max: number;
}

const MAX_STEP = 1 / 240;

/**
 * Advances the spring by `dt` seconds towards `target`, in small sub-steps so a long frame stays stable. It never
 * passes the target (it lands on it instead) and never leaves [min, max]: no overshoot at either end.
 */
export function stepSpring(state: SpringState, target: number, dt: number, o: SpringOptions): SpringState {
  const goal = Math.min(o.max, Math.max(o.min, target));
  let { x, v } = state;
  const c = 2 * Math.sqrt(o.k);
  let left = Math.max(0, Math.min(dt, 0.1));
  while (left > 1e-9) {
    const h = Math.min(MAX_STEP, left);
    left -= h;
    const before = x - goal;
    v += (-o.k * before - c * v) * h;
    if (v > o.maxSpeed) v = o.maxSpeed;
    else if (v < -o.maxSpeed) v = -o.maxSpeed;
    x += v * h;
    const after = x - goal;
    if (before !== 0 && Math.sign(after) !== Math.sign(before)) {
      x = goal;
      v = 0;
    }
    if (x <= o.min) {
      x = o.min;
      if (v < 0) v = 0;
    } else if (x >= o.max) {
      x = o.max;
      if (v > 0) v = 0;
    }
  }
  return { x, v };
}

/** True once the spring is within `eps` of the target and nearly still. */
export function springSettled(state: SpringState, target: number, eps = 0.35): boolean {
  return Math.abs(state.x - target) < eps && Math.abs(state.v) < 4;
}
