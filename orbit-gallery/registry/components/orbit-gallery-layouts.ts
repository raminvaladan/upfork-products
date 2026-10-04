
// OrbitGallery for UpFork (made by scripts/registry.mjs from package/src; edit the source, not this file).

import type { CardTransform, LayoutFn, LayoutParams, LayoutName } from "@/components/orbit-gallery-types";

// ── from package/src/Floor/constants.ts ──────────────────────────────────────────────────────────────────────────────
/** The floor plane's height: just under the cards (their bottom edge is at −0.5). */
export const FLOOR_Y = -0.65;

// ── from package/src/math.ts ─────────────────────────────────────────────────────────────────────────────────────────
// Small pure helpers shared by the store, the layouts and the scene. No three.js here, so the headless core and its
// tests stay free of WebGL.

export const clamp = (x: number, min: number, max: number) => (x < min ? min : x > max ? max : x);

/** Exact at both ends: lerp(a, b, 0) is a and lerp(a, b, 1) is b, with no rounding left over. */
export const lerp = (a: number, b: number, t: number) => a * (1 - t) + b * t;

/** i modulo n, always in [0, n). */
export const wrapIndex = (i: number, n: number) => ((i % n) + n) % n;

/** x modulo n, centred on zero: always in [-n/2, n/2). The relative position of a card on an endless ring. */
export const wrapSigned = (x: number, n: number) => x - n * Math.floor(x / n + 0.5);

export const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Frame-rate independent exponential approach: the same curve at 30, 60 or 144 fps. */
export const damp = (current: number, target: number, lambda: number, dt: number) =>
  lerp(current, target, 1 - Math.exp(-lambda * dt));

export const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

export const easeOutCubic = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

/** cubic-bezier(0.76, 0, 0.24, 1), the ease of the open transition (also GSAP's "power3.inOut"). */
export const easeInOutQuart = (t: number) => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2;
};

// ── from package/src/layouts/transform.ts ────────────────────────────────────────────────────────────────────────────

export function createTransform(): CardTransform {
  return { position: [0, 0, 0], rotation: [0, 0, 0], scale: [1, 1, 1], bend: 0, opacity: 1 };
}

export function copyTransform(from: CardTransform, out: CardTransform = createTransform()): CardTransform {
  for (let k = 0; k < 3; k++) {
    out.position[k] = from.position[k]!;
    out.rotation[k] = from.rotation[k]!;
    out.scale[k] = from.scale[k]!;
  }
  out.bend = from.bend;
  out.opacity = from.opacity;
  return out;
}

/**
 * The transform a fraction `t` of the way from `a` to `b`. Layouts are pure, so morphing from one to another is this
 * lerp between their results for the same card, evaluated every frame against the live carousel position.
 */
export function lerpTransform(a: CardTransform, b: CardTransform, t: number, out: CardTransform = createTransform()): CardTransform {
  for (let k = 0; k < 3; k++) {
    out.position[k] = lerp(a.position[k]!, b.position[k]!, t);
    out.rotation[k] = lerp(a.rotation[k]!, b.rotation[k]!, t);
    out.scale[k] = lerp(a.scale[k]!, b.scale[k]!, t);
  }
  out.bend = lerp(a.bend, b.bend, t);
  out.opacity = lerp(a.opacity, b.opacity, t);
  return out;
}

// ── from package/src/layouts/arc.ts ──────────────────────────────────────────────────────────────────────────────────

/** Cards past this angle from the front start fading (they are turning edge-on to the camera). */
const ARC_FADE_START = Math.PI * 0.42;
/** …and are gone here, before they face away. Past it they are hidden, so a long finite list never wraps round. */
const ARC_FADE_END = Math.PI * 0.56;
/** Extra cards kept on either side of the edge-on point when sizing an endless ring, so its seam stays out of view. */
const ARC_SEAM_MARGIN = 1;

/**
 * The angle one card takes on the arc: its own width as arc length on a circle of `radius`, plus the gap.
 * With the defaults (1.6 wide, radius 4.2, gap 0.08) that is 0.461 rad, about 26°.
 */
export function arcPitch(radius: number, cardWidth: number, gap: number) {
  return cardWidth / radius + gap;
}

/**
 * How many slots an endless ring needs so that its wrap point is never on screen: a card is visible until it turns
 * edge-on (90° from the front), so the ring must reach past 90° on both sides by a margin. With the defaults: 9.
 * Fewer items than this are repeated round the ring.
 */
export function arcRingSlots(radius: number, cardWidth: number, gap: number) {
  const pitch = arcPitch(radius, cardWidth, gap);
  return Math.ceil(2 * (Math.PI / 2 / pitch + ARC_SEAM_MARGIN));
}

/** A card's position relative to the front of the arc, in cards (0 = the active card). */
export function arcOffset(i: number, n: number, params: Pick<LayoutParams, "position" | "infinite" | "ring">) {
  const relative = i - params.position;
  return params.infinite ? wrapSigned(relative, params.ring ?? n) : relative;
}

/**
 * Cards on the outside of a vertical cylinder, facing out, like a carousel ring seen from the front. The cylinder's
 * axis sits `radius` behind the stage plane, so the active card is always at the origin whatever the radius:
 *
 *   angle θ = offset × pitch,   x = R sin θ,   z = R cos θ − R,   rotation.y = θ
 *
 * The camera rig frames the origin; the layout never needs to know where the camera is.
 */
export const arcLayout: LayoutFn = (i, n, params, out = createTransform()) => {
  const offset = arcOffset(i, n, params);
  const theta = offset * arcPitch(params.radius, params.cardWidth, params.gap);
  const r = params.radius;
  out.position[0] = r * Math.sin(theta);
  out.position[1] = 0;
  out.position[2] = r * Math.cos(theta) - r;
  out.rotation[0] = 0;
  out.rotation[1] = theta;
  out.rotation[2] = 0;
  out.scale[0] = out.scale[1] = out.scale[2] = 1;
  out.bend = 1;
  out.opacity = 1 - smoothstep(ARC_FADE_START, ARC_FADE_END, Math.abs(theta));
  return out;
};

// ── from package/src/layouts/grid.ts ─────────────────────────────────────────────────────────────────────────────────

/** Gap between cells, as a share of the card width. */
const GRID_GAP = 0.1;
/** Share of the visible width the grid may take. */
const GRID_FILL_X = 0.84;
/** Share of the visible height the grid may take; the overlay's title needs the rest. */
const GRID_FILL_Y = 0.62;
/** Clear space kept above the grid for the corner navigation, as a share of the visible height. */
const GRID_TOP_MARGIN = 0.1;
/** Clear space kept between the grid and the floor (world units). */
const GRID_FLOOR_MARGIN = 0.08;
/** Cards are never bigger in the grid than this (1 = their size on the arc). */
const GRID_MAX_SCALE = 0.7;
/** Never smaller than this either: past it the grid pans to keep the active card in view instead of shrinking. */
const GRID_MIN_SCALE = 0.26;
/** The grid's centre sits this share of the visible height above the stage centre, clear of the title. */
const GRID_LIFT = 0.07;

export type GridShape = { columns: number; rows: number; scale: number };

/** The column count that gives the biggest cards in the room the view leaves, and the scale that comes with it. */
export function gridShape(
  n: number,
  params: Pick<LayoutParams, "cardWidth" | "cardHeight" | "viewWidth" | "viewHeight" | "viewTop" | "viewBottom" | "floorY">,
): GridShape {
  const gap = params.cardWidth * GRID_GAP;
  const roomX = params.viewWidth * GRID_FILL_X;
  const roomY = gridBand(params).height;
  let best: GridShape = { columns: 1, rows: Math.max(1, n), scale: 0 };
  for (let columns = 1; columns <= Math.max(1, n); columns++) {
    const rows = Math.ceil(n / columns);
    const width = columns * params.cardWidth + (columns - 1) * gap;
    const height = rows * params.cardHeight + (rows - 1) * gap;
    const scale = Math.min(roomX / width, roomY / height);
    if (scale > best.scale) best = { columns, rows, scale };
  }
  best.scale = clamp(best.scale, GRID_MIN_SCALE, GRID_MAX_SCALE);
  return best;
}

/** The vertical band the grid may use: under the navigation, above the floor (or its share of the view). */
function gridBand(params: Pick<LayoutParams, "viewHeight" | "viewTop" | "viewBottom" | "floorY">) {
  if (params.viewTop === undefined || params.viewBottom === undefined) {
    const height = params.viewHeight * GRID_FILL_Y;
    const centre = params.viewHeight * GRID_LIFT;
    return { height, centre };
  }
  const top = params.viewTop - params.viewHeight * GRID_TOP_MARGIN;
  const bottom = Math.max(params.viewBottom + params.viewHeight * 0.3, (params.floorY ?? -Infinity) + GRID_FLOOR_MARGIN);
  const height = Math.max(0.2, top - bottom);
  return { height, centre: (top + bottom) / 2 };
}

/**
 * A flat grid facing the camera, scaled to fit the room the view leaves, last row centred. Shown with the same camera
 * as the arc, so switching layouts never moves the camera. When there are too many rows to fit, the grid pans so the
 * active card's row stays in view.
 */
export const gridLayout: LayoutFn = (i, n, params, out = createTransform()) => {
  const { columns, rows, scale } = gridShape(n, params);
  const gap = params.cardWidth * GRID_GAP;
  const stepX = (params.cardWidth + gap) * scale;
  const stepY = (params.cardHeight + gap) * scale;
  const col = i % columns;
  const row = Math.floor(i / columns);
  const inRow = row === rows - 1 ? n - row * columns : columns;

  let y = ((rows - 1) / 2 - row) * stepY;
  const height = rows * stepY - gap * scale;
  const band = gridBand(params);
  const room = band.height;
  if (height > room) {
    // Continuous, so the pan glides with the carousel position instead of jumping row by row.
    const activeRow = clamp((params.position - (columns - 1) / 2) / columns, 0, rows - 1);
    const pan = ((rows - 1) / 2 - activeRow) * stepY;
    const limit = (height - room) / 2;
    y -= clamp(pan, -limit, limit);
  }

  out.position[0] = (col - (inRow - 1) / 2) * stepX;
  out.position[1] = y + band.centre;
  out.position[2] = 0;
  out.rotation[0] = out.rotation[1] = out.rotation[2] = 0;
  out.scale[0] = out.scale[1] = out.scale[2] = scale;
  out.bend = 0;
  out.opacity = 1;
  return out;
};

// ── from package/src/layouts/stack.ts ────────────────────────────────────────────────────────────────────────────────

/** Each card behind the active one sits this much further back… */
const STACK_DEPTH = 0.5;
/** …this much higher, as a share of the card height… */
const STACK_RISE = 0.13;
/** …this much to the right, as a share of the card width… */
const STACK_SHIFT = 0.2;
/** …this much smaller… */
const STACK_SHRINK = 0.035;
/** …and turned this much (radians), so the deck fans a little. */
const STACK_FAN = 0.07;
/** Cards deeper than this fade out. */
const STACK_VISIBLE = 5;
/** A card that has been passed slides left by this many card widths… */
const STACK_EXIT_X = 1.2;
/** …comes this much closer to the camera… */
const STACK_EXIT_Z = 0.4;
/** …turns away by this angle (radians)… */
const STACK_EXIT_TURN = 0.6;
/** …and has faded out after this many cards. */
const STACK_EXIT_FADE = 1.15;
/** The whole deck sits this share of a card width to the left, so the deck (not just its front card) is centred. */
const STACK_CENTRE = 0.24;
/** A slight bend reads as paper rather than glass. */
const STACK_BEND = 0.25;

/**
 * A deck: the active card in front, the next ones behind it, rising and receding to the upper right. Cards already
 * passed swing out to the left and fade, as if dealt off the top.
 */
export const stackLayout: LayoutFn = (i, _n, params, out = createTransform()) => {
  const r = i - params.position;
  if (r >= 0) {
    out.position[0] = r * STACK_SHIFT * params.cardWidth;
    out.position[1] = r * STACK_RISE * params.cardHeight;
    out.position[2] = -r * STACK_DEPTH;
    out.rotation[0] = 0;
    out.rotation[1] = -r * STACK_FAN;
    out.rotation[2] = 0;
    const s = Math.max(0.2, 1 - r * STACK_SHRINK);
    out.scale[0] = out.scale[1] = out.scale[2] = s;
    out.opacity = 1 - smoothstep(STACK_VISIBLE - 1, STACK_VISIBLE, r);
  } else {
    out.position[0] = r * STACK_EXIT_X * params.cardWidth;
    out.position[1] = 0;
    out.position[2] = -r * STACK_EXIT_Z;
    out.rotation[0] = 0;
    out.rotation[1] = r * STACK_EXIT_TURN;
    out.rotation[2] = 0;
    out.scale[0] = out.scale[1] = out.scale[2] = 1;
    out.opacity = 1 - smoothstep(0, STACK_EXIT_FADE, -r);
  }
  out.position[0] -= STACK_CENTRE * params.cardWidth;
  out.bend = STACK_BEND;
  return out;
};

// ── from package/src/layouts/index.ts ────────────────────────────────────────────────────────────────────────────────

/** Every layout by name. Add your own with the same signature and morph to it the same way. */
export const layouts: Record<LayoutName, LayoutFn> = {
  arc: arcLayout,
  grid: gridLayout,
  stack: stackLayout,
};
