type Sample = { t: number; x: number };

/**
 * Pointer velocity from the last few samples. Each step between two samples is weighted by how recent it is, so
 * the release speed is what the hand was doing at the end of the gesture, not an average over the whole drag.
 * A pointer that stopped before letting go (no sample in the last `idle` ms) has no velocity.
 */
export function createVelocityTracker(size = 5, maxAge = 100, idle = 60) {
  let samples: Sample[] = [];
  return {
    reset() {
      samples = [];
    },
    add(t: number, x: number) {
      samples.push({ t, x });
      if (samples.length > size) samples.shift();
    },
    /** px per ms; positive when x grows. */
    velocity(now: number): number {
      const last = samples[samples.length - 1];
      if (!last || now - last.t > idle) return 0;
      const fresh = samples.filter((s) => now - s.t <= maxAge);
      let sum = 0;
      let weights = 0;
      for (let i = 1; i < fresh.length; i++) {
        const dt = fresh[i].t - fresh[i - 1].t;
        if (dt <= 0) continue;
        sum += ((fresh[i].x - fresh[i - 1].x) / dt) * i;
        weights += i;
      }
      return weights ? sum / weights : 0;
    },
  };
}

/**
 * How far a flick carries on its own: the distance a body moving at `velocity` (px/ms) covers while it slows by
 * the factor `decel` every millisecond, i.e. v · decel / (1 − decel). The default 0.99644 carries a flick 0.28 s
 * worth of its release speed: a fast flick (3 px/ms) skips two cards, a lazy one lands on the next.
 */
export function projectDistance(velocity: number, decel = 0.99644): number {
  return (velocity * decel) / (1 - decel);
}
