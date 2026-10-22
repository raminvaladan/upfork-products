// A critically damped spring on one number (Maple's position along her track, in source frames).

export interface SpringState {
  x: number;
  v: number;
}

export interface SpringOptions {
  /** Stiffness; damping is 2√k, so the spring never rings. */
  k: number;
  /** Top speed, units per second; or a function of the position and the direction of travel. */
  maxSpeed: number | ((x: number, dir: number) => number);
  /** Top acceleration, units per second², so a move starts and ends gently. Unlimited when omitted. */
  maxAccel?: number;
  min: number;
  max: number;
}

const MAX_STEP = 1 / 240;

/**
 * Advances the spring by `dt` seconds towards `target`, in small sub-steps so a long frame stays stable. It never
 * passes the target (it lands on it instead) and never leaves [min, max]: no overshoot at either end. With
 * `maxAccel` it speeds up and slows down at most that fast, and brakes in time to stop on the target (its speed
 * never exceeds √(2·maxAccel·distance)); a lower top speed ahead is reached by braking, not by a sudden drop.
 */
export function stepSpring(state: SpringState, target: number, dt: number, o: SpringOptions): SpringState {
  const goal = Math.min(o.max, Math.max(o.min, target));
  let { x, v } = state;
  const c = 2 * Math.sqrt(o.k);
  const accel = o.maxAccel ?? Infinity;
  let left = Math.max(0, Math.min(dt, 0.1));
  while (left > 1e-9) {
    const h = Math.min(MAX_STEP, left);
    left -= h;
    const before = x - goal;
    let a = -o.k * before - c * v;
    if (a > accel) a = accel;
    else if (a < -accel) a = -accel;
    const was = Math.abs(v);
    v += a * h;
    const dir = Math.sign(v);
    const top = typeof o.maxSpeed === "number" ? o.maxSpeed : o.maxSpeed(x, dir);
    // Braking distance: going towards the target, no faster than can still stop on it.
    const brake = Number.isFinite(accel) && dir === Math.sign(-before) ? Math.sqrt(2 * accel * Math.abs(before)) + accel * h : Infinity;
    const cap = Math.min(top, brake);
    // Over the cap: brake from the speed it had, at most `accel` (the spring's own push does not count).
    if (Math.abs(v) > cap) v = dir * Math.max(cap, was - (Number.isFinite(accel) ? accel * h : Infinity));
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
