/**
 * The uniform store: one mutable object the render loop reads every frame. Hooks and handlers write into it; React
 * state is never involved, so nothing re-renders per frame. Lengths are in "height units" (1 = the canvas height),
 * y measured from the top.
 */
import type { Look, Vec3 } from "./palettes";

export const MAX_PULSES = 8;

export type Uniforms = {
  /* Geometry */
  horizon: number; // top-down fraction of the height
  vanish: number; // vanishing point's height above the horizon, fraction of the height
  cx: number; // column centre, fraction of the width
  colW: number; // column width, fraction of the width
  shift: Float32Array; // parallax per depth layer (far, mid, near), fraction of the width
  lanes: Float32Array; // lane slots per depth layer
  floorLen: number;
  /* Clocks */
  laneTime: number; // integrated: speed changes never make streaks jump
  clock: number; // wall clock, seconds
  /* Look */
  pal: Float32Array; // 4 × vec3, linear
  accent: Float32Array;
  core: Float32Array;
  accentShare: number;
  bg: Float32Array;
  paper: Float32Array;
  light: number; // 0 dark … 1 light (crossfades)
  gain: number;
  exposure: number;
  bloom: number;
  bloomOn: boolean;
  grain: number;
  vignette: number;
  haze: number;
  grid: number;
  finality: number;
  reflect: number;
  /* Interaction */
  pointer: Float32Array; // x, y (height units, top-down), strength
  mask: Float32Array; // x0, y0, x1, y1 (height units, top-down): where the lamp never shines
  pulses: Float32Array; // MAX_PULSES × (x height units, start clock, strength, seed)
  pulseCount: number;
  converge: number; // block settle 0..1
  flash: number; // block settle 0..1
  ring: number; // block settle: the ring's front on the floor, 0..1 (< 0: none)
  seed: number; // grain, per frame
};

export function createUniforms(): Uniforms {
  return {
    horizon: 0.57,
    vanish: 0.034,
    cx: 0.5,
    colW: 0.34,
    shift: new Float32Array(3),
    lanes: new Float32Array([30, 34, 30]),
    floorLen: 1.9,
    laneTime: 0,
    clock: 0,
    pal: new Float32Array(12),
    accent: new Float32Array(3),
    core: new Float32Array([1, 1, 1]),
    accentShare: 0,
    bg: new Float32Array(3),
    paper: new Float32Array([1, 1, 1]),
    light: 0,
    gain: 1,
    exposure: 0,
    bloom: 0.9,
    bloomOn: true,
    grain: 0.04,
    vignette: 0.12,
    haze: 0.15,
    grid: 0.025,
    finality: 1,
    reflect: 0.25,
    pointer: new Float32Array(3),
    mask: new Float32Array([-1, -1, -1, -1]),
    pulses: new Float32Array(MAX_PULSES * 4),
    pulseCount: 0,
    converge: 0,
    flash: 0,
    ring: -1,
    seed: 0,
  };
}

/** How long a pulse lives: the fall down the column, then the ripple on the floor. */
export const PULSE_LIFE = 2.2;

/** Adds a pulse; when all eight are busy, the oldest makes room. */
export function pushPulse(u: Uniforms, x: number, start: number, strength: number, seed: number) {
  const p = u.pulses;
  let slot = u.pulseCount;
  if (slot >= MAX_PULSES) {
    slot = 0;
    for (let i = 1; i < MAX_PULSES; i++) if (p[i * 4 + 1] < p[slot * 4 + 1]) slot = i;
  } else {
    u.pulseCount++;
  }
  p.set([x, start, Math.min(1.5, Math.max(0, strength)), seed], slot * 4);
}

/** Drops pulses older than PULSE_LIFE, keeping the live ones packed at the front. */
export function prunePulses(u: Uniforms, now: number) {
  const p = u.pulses;
  let w = 0;
  for (let r = 0; r < u.pulseCount; r++) {
    if (now - p[r * 4 + 1] > PULSE_LIFE) continue;
    if (w !== r) p.copyWithin(w * 4, r * 4, r * 4 + 4);
    w++;
  }
  u.pulseCount = w;
}

// Absorption is scaled so a lane's core (scene value ≈ 1) lands near its ink.
const ABSORB = 2.2;

/**
 * Writes a look into the uniforms at theme weight `w` (0 dark … 1 light). Dark feeds the stops as emitted light;
 * light feeds each ink's absorption against the paper; in between (a theme crossfade) the two are blended.
 */
export function applyLook(u: Uniforms, look: Look, w: number) {
  const paper = look.light.bg;
  const absorb = (ink: Vec3): Vec3 => ink.map((v, i) => Math.max(0, -Math.log(Math.max(v, 1e-4) / Math.max(paper[i], 1e-4))) * ABSORB) as Vec3;
  const put = (dst: Float32Array, at: number, e: Vec3, a: Vec3) => {
    for (let i = 0; i < 3; i++) dst[at + i] = e[i] + (a[i] - e[i]) * w;
  };
  for (let k = 0; k < 4; k++) put(u.pal, k * 3, look.dark.colors[k], absorb(look.light.colors[k]));
  put(u.accent, 0, look.dark.accent, absorb(look.light.accent));
  // The head's white-hot core; on paper it is the deepest ink.
  const head = look.dark.colors[3];
  put(u.core, 0, [0.75 + head[0] * 0.25, 0.75 + head[1] * 0.25, 0.75 + head[2] * 0.25], absorb(look.light.colors[3]).map((v) => v * 0.55) as Vec3);
  u.accentShare = look.accentShare;
  u.bg.set(look.dark.bg);
  u.paper.set(paper);
  u.light = w;
}
