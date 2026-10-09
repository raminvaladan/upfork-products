import { clamp, slotPosition } from "./loop";

export type Breakpoint = "sm" | "md" | "lg";

/** Everything the per-frame math needs about the stage. Changes only on resize or when props change. */
export type Geometry = {
  measured: boolean;
  bp: Breakpoint;
  stage: number;
  card: number;
  gap: number;
  step: number;
  /** Anchor relative to the stage's centre, px (0 when the active card is centred). */
  shift: number;
  /** Length of the loop, px; 0 for a straight track. */
  loopLength: number;
  copies: number;
  /** Effective strengths, after the breakpoint and reduced-motion factors. */
  depth: number;
  tilt: number;
  parallax: number;
};

export const UNMEASURED: Geometry = {
  measured: false,
  bp: "lg",
  stage: 0,
  card: 0,
  gap: 0,
  step: 1,
  shift: 0,
  loopLength: 0,
  copies: 1,
  depth: 0,
  tilt: 0,
  parallax: 0,
};

/** Card `slot`'s distance from the anchor: x in px (from the stage centre) and d in cards. */
export function placement(slot: number, offset: number, g: Geometry) {
  const pos = slotPosition(slot * g.step, offset, g.loopLength || undefined);
  const x = pos + g.shift;
  const left = g.stage / 2 + x - g.card / 2;
  return { x, d: pos / g.step, visible: left < g.stage + g.card * 0.5 && left + g.card > -g.card * 0.5 };
}

/**
 * The card's resting pose on the arc for distance d (cards from the anchor) and arc strength `depth`:
 * neighbours turn towards the viewer and step back, so the row reads as a shallow curve, not a coverflow.
 */
export function arc(d: number, depth: number) {
  const a = Math.abs(d);
  return {
    rotateY: clamp(d, -3, 3) * -9 * depth,
    z: -Math.min(a, 4) * 90 * depth,
    scale: 1 - Math.min(a, 3) * 0.045 * depth,
    dim: Math.min(a, 2) * 0.18 * depth,
  };
}

/** Lean into motion from the track's smoothed velocity (px/s): a turn about Y and a hint of a sweep about Z. */
export function lean(velocity: number, tilt: number) {
  return {
    rotateY: clamp(velocity / 2500, -1, 1) * 10 * tilt,
    rotateZ: clamp(velocity / 6000, -1, 1) * 1.2 * tilt,
  };
}

const r = (v: number, p = 100) => Math.round(v * p) / p;

export function transformFor(x: number, d: number, depth: number, velocity: number, tilt: number): string {
  const p = arc(d, depth);
  const l = lean(velocity, tilt);
  return `translate3d(${r(x)}px,0,${r(p.z)}px) rotateY(${r(p.rotateY + l.rotateY, 1000)}deg) rotateZ(${r(l.rotateZ, 1000)}deg) scale(${r(p.scale, 10000)})`;
}

/**
 * The same pose written with the stylesheet's own variables, for the first paint: the server does not know the
 * stage's width, but CSS does, so the arc is right before any script runs and nothing moves when it does.
 */
export function cssTransformFor(k: number) {
  const a = Math.abs(k);
  return (
    `translate3d(calc(${k} * var(--dc-step) + var(--dc-shift)),0,calc(${r(-Math.min(a, 4) * 90)}px * var(--dc-depth-eff))) ` +
    `rotateY(calc(${r(clamp(k, -3, 3) * -9)}deg * var(--dc-depth-eff))) ` +
    `scale(calc(1 - ${r(Math.min(a, 3) * 0.045, 1000)} * var(--dc-depth-eff)))`
  );
}

/** 0 → 1 as a card arrives at the anchor (its caption's reveal), eased out. */
export function reveal(d: number): number {
  const t = clamp(1 - Math.abs(d) / 0.55, 0, 1);
  return 1 - (1 - t) ** 3;
}
