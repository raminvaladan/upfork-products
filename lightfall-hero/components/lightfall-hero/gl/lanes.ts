/**
 * Every lane's parameters, baked once on the CPU into a small float texture (LANE_TEX_W × 6 texels). The scene
 * shader reads two texels per lane instead of hashing and raising powers per pixel, which is most of its speed.
 *
 *   row 2L     (position −1..1 across the column, width in CSS px (0 = empty slot), speed, length)
 *   row 2L + 1 (phase, hue, accent draw, finality flag)
 *
 * L is the depth layer: 0 far, 1 mid, 2 near. Seeded, so the same density always gives the same lanes.
 */

export const LANE_TEX_W = 256;
/**
 * Lane spacing: slot s (-1..1) sits at v = s(SPREAD + (1 - SPREAD)|s|) across the column, about twice as dense in
 * the middle as at the edges. The shader solves the same quadratic back: keep the two in step.
 */
export const SPREAD = 0.55;
/** Path length per second at speed 1 (≈ 1.2 viewport heights a second on the wall). Same constant as the shader. */
export const BASE_SPEED = 1.15;

const LAYER_W = [0.75, 1, 1.45];
const LAYER_SPEED = [0.8, 1, 1.2];

/** A tiny seeded PRNG (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildLanes(counts: ArrayLike<number>, out = new Float32Array(LANE_TEX_W * 6 * 4)) {
  out.fill(0);
  for (let L = 0; L < 3; L++) {
    const n = Math.min(LANE_TEX_W, Math.max(0, Math.round(counts[L])));
    const r = rng(0x1f2e3d + L * 7919);
    const mid = n >> 1;
    for (let i = 0; i < n; i++) {
      const empty = r() < 0.12; // empty slots keep the spacing irregular
      const s = ((i + 0.5 + (r() - 0.5) * 0.7) / n) * 2 - 1;
      const w = r();
      const spd = r();
      const len = r();
      const phase = r();
      const hue = r();
      const acc = r();
      const a = (L * 2 * LANE_TEX_W + i) * 4;
      const b = ((L * 2 + 1) * LANE_TEX_W + i) * 4;
      out[a] = s * (SPREAD + (1 - SPREAD) * Math.abs(s));
      out[a + 1] = empty ? 0 : (1 + 2 * w * w) * LAYER_W[L];
      out[a + 2] = (0.7 + 0.9 * spd) * LAYER_SPEED[L] * BASE_SPEED;
      out[a + 3] = 0.28 + 0.8 * len * len;
      out[b] = phase;
      out[b + 1] = hue;
      out[b + 2] = acc;
      // Finality lanes: three near lanes round the centre, "confirmed".
      out[b + 3] = L === 2 && (i === mid + 2 || i === mid - 4 || i === mid + 7) ? 1 : 0;
    }
  }
  return out;
}

/** Lane slots per layer for a density (0..1), fewer on phones. */
export function laneCounts(density: number, compact: boolean): [number, number, number] {
  const total = (40 + 120 * Math.min(1, Math.max(0, density))) * (compact ? 0.6 : 1);
  return [Math.round(total * 0.3), Math.round(total * 0.37), Math.round(total * 0.33)];
}
