/**
 * How the rail moves: the snap, the flick and the swing, all on the UI thread.
 *
 * Rail position is the only variable a move has, so a flick, a tap on a piece and the chevrons
 * all aim one critically damped spring, and several steps chain into one continuous move (§7.3).
 * Each piece is a damped pendulum about where its hook meets the rail, pushed by the rail's
 * acceleration, a little later the further it hangs from the front, as on a real rail.
 *
 * Worklet helpers come before the worklets that call them (L-RK0B).
 */

/**
 * Critically damped (damping = 2 sqrt(stiffness) for mass 1), so it never overshoots a piece. One
 * step settles in about 700 ms: inside the 550-750 ms of §7.3, and a touch softer on landing than
 * the first 650 (polish §2: an eased landing, never a stop). Arrow steps use the same spring.
 */
export const SNAP = { stiffness: 90, damping: 18.97, mass: 1, restDisplacementThreshold: 0.002, restSpeedThreshold: 0.004 };
/** Reduced motion: no spring, a short settle (§12). */
export const REDUCED = { duration: 160 };
/** How far a flick carries, in seconds of its speed: a flick at 6 steps a second goes about 2. */
export const FLICK_CARRY = 0.32;
/** Past an end, the rail gives this much of the finger's travel (the rubber band). */
export const RUBBER = 0.32;
/** A release this long after the last real move is a release at rest (L-9DC7). */
export const RESTING_MS = 80;

/**
 * Speed from the pan's own samples [x, t, x, t, ...] over the last 100 ms, in points a second:
 * Gesture Handler's velocityX can be 0 at the end of a quick web flick (L-ACFA).
 */
export function trackedSpeed(samples: number[]): number {
  'worklet';
  const n = samples.length;
  if (n < 4) return 0;
  const x1 = samples[n - 2];
  const t1 = samples[n - 1];
  let k = n - 4;
  while (k >= 2 && t1 - samples[k - 1] <= 100) k -= 2;
  const dt = t1 - samples[k + 1];
  return dt > 0 ? ((x1 - samples[k]) / dt) * 1000 : 0;
}

/**
 * Pendulum constants: about 1.3 swings a second. Damped at 0.68 of critical, a garment's second
 * swing is about 5% of its first: one small swing on landing (polish §2), where 0.5 rocked it back
 * by a fifth.
 */
export const SWING = {
  omega: 2 * Math.PI * 1.3,
  zeta: 0.68,
  /** Degrees a garment hangs back per point per second squared of its hook's acceleration. */
  gain: 0.0061,
  /** Never more than this many degrees. */
  max: 2.6,
  /** Frames of delay per step from the front: the push travels outwards. */
  delayPerStep: 2,
};

export type SwingState = {
  psi: number[];
  vel: number[];
  /** The hooks' recent accelerations on screen, newest first, in points per second squared. */
  accel: number[];
  lastP: number;
  lastV: number;
  quiet: number;
};

export function swingState(n: number, p: number): SwingState {
  'worklet';
  return { psi: new Array(n).fill(0), vel: new Array(n).fill(0), accel: new Array(16).fill(0), lastP: p, lastV: 0, quiet: 0 };
}

/**
 * One frame of every pendulum, as a new state (a shared value's object is never changed in place).
 * Each garment is pulled towards the angle it would hang at under its hook's present acceleration
 * (it hangs back as the rail speeds up); its lag behind that pull is what swings it forward when
 * the rail stops. `step` is the rail's points per step at the front, `dir` 1 or -1 (right-to-left),
 * `ds` each piece's distance to the front in steps, `bunch` how deep in a bunch (more damping:
 * hangers that knock together). `quiet` counts the still time; the caller stops at 120 ms.
 */
export function swingStep(s: SwingState, p: number, dtMs: number, step: number, dir: number, ds: number[], bunch: number[]): SwingState {
  'worklet';
  const dt = Math.min(0.05, Math.max(0.001, dtMs / 1000));
  const v = (p - s.lastP) / dt;
  // A rising p slides the hooks left on screen (right in right-to-left).
  const a = -dir * ((v - s.lastV) / dt) * step;
  const accel = [Number.isFinite(a) ? a : 0, ...s.accel.slice(0, s.accel.length - 1)];
  let moving = Math.abs(v) > 0.002;
  const w = SWING.omega;
  const psi: number[] = [];
  const vel: number[] = [];
  for (let i = 0; i < s.psi.length; i++) {
    const lag = Math.min(accel.length - 1, Math.round(Math.abs(ds[i] ?? 0) * SWING.delayPerStep));
    const zeta = SWING.zeta + 0.45 * (bunch[i] ?? 0);
    // Rotate(+) turns clockwise on screen, which swings a hanging garment's hem to the left: the
    // way it hangs back when its hook accelerates to the right.
    const rest = Math.max(-SWING.max, Math.min(SWING.max, SWING.gain * accel[lag]));
    const acc = -w * w * (s.psi[i] - rest) - 2 * zeta * w * s.vel[i];
    const nv = s.vel[i] + acc * dt;
    const np = Math.max(-SWING.max, Math.min(SWING.max, s.psi[i] + nv * dt));
    // Still once under what the eye can see (0.05 degrees): stricter, the frames ran 1.9 s.
    if (Math.abs(np) > 0.05 || Math.abs(nv) > 0.3) moving = true;
    psi.push(np);
    vel.push(nv);
  }
  return { psi, vel, accel, lastP: p, lastV: v, quiet: moving ? 0 : s.quiet + dtMs };
}
