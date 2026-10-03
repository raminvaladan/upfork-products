/**
 * Light bending around a black hole, worked out once and kept in two tables the shader reads.
 *
 * Units: the Schwarzschild radius is 1, so the horizon sits at r = 1, the photon sphere at 1.5 and the innermost
 * stable orbit at 3. A ray of light stays in one plane through the hole; with u = 1/r and φ the angle in that plane
 * its path obeys the Binet equation for light,
 *
 *   d²u/dφ² = 1.5·u² − u
 *
 * and a whole path is fixed by its impact parameter b. Arriving from infinity it starts at u = 0 with du/dφ = 1/b.
 * Below the critical b_c = 3√3/2 it spirals in and reaches the horizon (u = 1); above, it swings round the hole and
 * leaves again (u back to 0). Paths close to b_c wind round the photon sphere first; that winding is what draws the
 * thin ring at the edge of the shadow.
 *
 * Table layout (rows are paths, columns are positions along a path):
 *  - rows 0 … ROWS-1 are paths that fall in, rows ROWS … 2·ROWS-1 paths that escape. In each half the row stands for
 *    log(|b − b_c|), so the rows crowd in near b_c where paths change fastest.
 *  - column j holds the path at φ = (j / (STEPS-1)) · Φ_end, Φ_end being the angle where the path ends (horizon or
 *    infinity). Neighbouring rows therefore always line up end to end and can be blended.
 *  - `paths` (STEPS × 2·ROWS, two floats per texel): u and du/dφ.
 *  - `ends` (2·ROWS × 1, two floats per texel): Φ_end and φ_start, the angle along the path where the camera sits
 *    (u = 1/distance on the way in). φ_start is the only part that depends on the camera, so moving the camera
 *    nearer or farther redoes just this row.
 */

export const B_CRIT = (3 * Math.sqrt(3)) / 2;
/** Paths per half (fall in / escape). */
export const ROWS = 512;
/** Samples along each path. */
export const STEPS = 512;
/** Closest |b − b_c| the table resolves; nearer paths reuse the last row. */
export const DELTA_MIN = 1e-6;
/** Paths aimed this close to the centre fall straight in; smaller b reuse this row. */
const B_MIN = 1e-3;

export type GeodesicTables = {
  /** u and du/dφ per sample: STEPS columns × 2·ROWS rows. */
  paths: Float32Array;
  /** Φ_end and φ_start per row: 2·ROWS × 1. */
  ends: Float32Array;
  /** The widest impact parameter the escape half covers. */
  bMax: number;
  /** log(span / DELTA_MIN) for the fall-in and escape halves: the shader's row mapping. */
  logSpanIn: number;
  logSpanOut: number;
  /** Moves the camera to a new distance from the hole (recomputes φ_start only). */
  setCameraDistance(distance: number): void;
  /** Fills the tables (already done unless they were built deferred). */
  compute(): void;
  /** Takes tables filled elsewhere (a worker), so the main thread never spends the time. */
  adopt(paths: Float32Array, ends: Float32Array): void;
};

/** Impact parameter of row `j` (0 … ROWS-1) in the fall-in (`escape` false) or escape half. */
function rowToB(j: number, escape: boolean, logSpan: number): number {
  const q = j / (ROWS - 1);
  const delta = DELTA_MIN * Math.exp(q * logSpan);
  return escape ? B_CRIT + delta : B_CRIT - delta;
}

/** d/dφ of (u, du/dφ). */
function deriv(u: number, v: number): [number, number] {
  return [v, 1.5 * u * u - u];
}

/**
 * Follows one path from infinity with fixed-error RK4 steps and records it. The step keeps both the angle step and
 * the change in u small, so steep plunges (small b) and slow windings (b near b_c) are both resolved.
 */
function tracePath(b: number) {
  const phi: number[] = [0];
  const us: number[] = [0];
  const vs: number[] = [1 / b];
  let p = 0;
  let u = 0;
  let v = 1 / b;
  const falls = b < B_CRIT;
  for (let guard = 0; guard < 200000; guard++) {
    const h = Math.min(0.01, 0.003 / Math.max(Math.abs(v), 1e-9));
    const [k1u, k1v] = deriv(u, v);
    const [k2u, k2v] = deriv(u + 0.5 * h * k1u, v + 0.5 * h * k1v);
    const [k3u, k3v] = deriv(u + 0.5 * h * k2u, v + 0.5 * h * k2v);
    const [k4u, k4v] = deriv(u + h * k3u, v + h * k3v);
    const nu = u + (h / 6) * (k1u + 2 * k2u + 2 * k3u + k4u);
    const nv = v + (h / 6) * (k1v + 2 * k2v + 2 * k3v + k4v);
    const np = p + h;
    if (falls && nu >= 1) {
      // reached the horizon inside this step: cut the step where u = 1
      const f = (1 - u) / (nu - u);
      phi.push(p + f * h);
      us.push(1);
      vs.push(v + f * (nv - v));
      break;
    }
    if (!falls && nu <= 0 && nv < 0) {
      // back at infinity: cut where u = 0
      const f = u / (u - nu);
      phi.push(p + f * h);
      us.push(0);
      vs.push(v + f * (nv - v));
      break;
    }
    p = np;
    u = nu;
    v = nv;
    phi.push(p);
    us.push(u);
    vs.push(v);
  }
  return { phi, us, vs };
}

/** Cubic Hermite value between two samples (u, du/dφ known at both ends). */
function hermite(u0: number, v0: number, u1: number, v1: number, h: number, s: number): [number, number] {
  const s2 = s * s;
  const s3 = s2 * s;
  const h00 = 2 * s3 - 3 * s2 + 1;
  const h10 = s3 - 2 * s2 + s;
  const h01 = -2 * s3 + 3 * s2;
  const h11 = s3 - s2;
  const u = h00 * u0 + h10 * h * v0 + h01 * u1 + h11 * h * v1;
  // derivative of the cubic, for du/dφ
  const d00 = 6 * s2 - 6 * s;
  const d10 = 3 * s2 - 4 * s + 1;
  const d01 = -6 * s2 + 6 * s;
  const d11 = 3 * s2 - 2 * s;
  const v = (d00 * u0 + d01 * u1) / h + d10 * v0 + d11 * v1;
  return [u, v];
}

/** With `deferred`, the arrays are only allocated: call compute() when there is time (e.g. while shaders compile). */
export function buildGeodesicTables(cameraDistance: number, bMax = 64, deferred = false): GeodesicTables {
  const logSpanIn = Math.log((B_CRIT - B_MIN) / DELTA_MIN);
  const logSpanOut = Math.log((bMax - B_CRIT) / DELTA_MIN);
  const paths = new Float32Array(STEPS * ROWS * 2 * 2);
  const ends = new Float32Array(ROWS * 2 * 2);

  const fill = () => {
    for (let half = 0; half < 2; half++) {
      const escape = half === 1;
      for (let j = 0; j < ROWS; j++) {
        const row = half * ROWS + j;
        const b = rowToB(j, escape, escape ? logSpanOut : logSpanIn);
        const { phi, us, vs } = tracePath(b);
        const phiEnd = phi[phi.length - 1];
        ends[row * 2] = phiEnd;
        // resample at STEPS evenly spaced angles along the path
        let k = 0;
        for (let i = 0; i < STEPS; i++) {
          const target = (i / (STEPS - 1)) * phiEnd;
          while (k < phi.length - 2 && phi[k + 1] < target) k++;
          const h = phi[k + 1] - phi[k];
          const s = h > 0 ? Math.min(Math.max((target - phi[k]) / h, 0), 1) : 0;
          const [u, v] = hermite(us[k], vs[k], us[k + 1], vs[k + 1], h, s);
          const o = (row * STEPS + i) * 2;
          paths[o] = u;
          paths[o + 1] = v;
        }
      }
    }
  };

  const setCameraDistance = (distance: number) => {
    const u0 = 1 / Math.max(distance, 1.01);
    for (let row = 0; row < ROWS * 2; row++) {
      const phiEnd = ends[row * 2];
      const h = phiEnd / (STEPS - 1);
      let start = -1;
      for (let i = 0; i < STEPS - 1; i++) {
        const o = (row * STEPS + i) * 2;
        const ua = paths[o];
        const va = paths[o + 1];
        const ub = paths[o + 2];
        const vb = paths[o + 3];
        if (va < 0) break; // past the closest approach: the camera never sits this close on this path
        if (ub >= u0) {
          // bisect the Hermite segment for u = u0
          let lo = 0;
          let hi = 1;
          for (let it = 0; it < 30; it++) {
            const mid = 0.5 * (lo + hi);
            if (hermite(ua, va, ub, vb, h, mid)[0] < u0) lo = mid;
            else hi = mid;
          }
          start = (i + 0.5 * (lo + hi)) * h;
          break;
        }
      }
      ends[row * 2 + 1] = start;
    }
  };
  let distance = cameraDistance;
  let filled = false;
  const compute = () => {
    if (filled) return;
    filled = true;
    fill();
    setCameraDistance(distance);
  };
  if (!deferred) compute();

  return {
    paths,
    ends,
    bMax,
    logSpanIn,
    logSpanOut,
    // before the tables are filled, only remember the distance
    setCameraDistance: (d: number) => {
      distance = d;
      if (filled) setCameraDistance(d);
    },
    compute,
    adopt(p: Float32Array, e: Float32Array) {
      if (filled) return;
      filled = true;
      paths.set(p);
      ends.set(e);
      setCameraDistance(distance);
    },
  };
}
