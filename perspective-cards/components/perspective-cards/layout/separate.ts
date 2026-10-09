import type { Box } from "../types";

/** A card as the separation sees it: its centre, half extents and depth. */
export type SepBody = { x: number; y: number; hw: number; hh: number; z: number };

export type SepOptions = {
  iterations?: number;
  /** Space kept between cards at similar depths. */
  gap?: number;
  /** Cards further apart in depth than this may overlap… */
  depthGap?: number;
  /** …by up to this fraction of the smaller card. */
  overlap?: number;
  /** Already padded. */
  keepOut?: Box;
  /** Where card centres may go, as the area the cards must stay inside. */
  bounds?: Box;
  /** Fraction of a card's height allowed past the top or bottom of `bounds`. */
  bleed?: number;
};

/** How far two bodies overlap, beyond what their depths allow (0 when they don't). */
export function overlapOf(a: SepBody, b: SepBody, o: SepOptions = {}): { x: number; y: number } {
  const { gap = 0, depthGap = 0.6, overlap = 0.22 } = o;
  const deep = Math.abs(a.z - b.z) > depthGap;
  // A nearer card may tuck over a farther one's side or top, never over its bottom edge, where the caption sits.
  const near = a.z > b.z ? a : b;
  const far = near === a ? b : a;
  // Side overlap stops short of the farther card's caption (centred under it, about 120 px wide).
  const allowX = deep ? Math.min(2 * Math.min(a.hw, b.hw) * overlap, Math.max(0, far.hw - 60)) : 0;
  const allowY = deep && near.y < far.y ? 2 * Math.min(a.hh, b.hh) * overlap : 0;
  const x = a.hw + b.hw + gap - allowX - Math.abs(b.x - a.x);
  const y = a.hh + b.hh + gap - allowY - Math.abs(b.y - a.y);
  return x > 0 && y > 0 ? { x, y } : { x: 0, y: 0 };
}

/**
 * Resolves overlaps with a few rounds of AABB separation: overlapping pairs are pushed apart along the line between
 * their centres (the smaller card moves more), then cards are pushed out of the keep-out and clamped to the bounds.
 * Mutates `bodies`.
 */
export function separate(bodies: SepBody[], o: SepOptions = {}): SepBody[] {
  const { iterations = 4, keepOut, bounds, bleed = 0 } = o;
  for (let it = 0; it < iterations; it++) {
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i];
        const b = bodies[j];
        const ov = overlapOf(a, b, o);
        if (ov.x === 0) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        const ux = len < 1e-6 ? 1 : dx / len;
        const uy = len < 1e-6 ? 0 : dy / len;
        // The distance along (ux, uy) that clears the overlap on one axis.
        const s = Math.min(
          ov.x / Math.max(Math.abs(ux), 1e-3),
          ov.y / Math.max(Math.abs(uy), 1e-3),
          2 * Math.max(a.hw, a.hh, b.hw, b.hh),
        );
        const areaA = a.hw * a.hh;
        const areaB = b.hw * b.hh;
        const wa = areaB / (areaA + areaB);
        const wb = 1 - wa;
        a.x -= ux * s * wa;
        a.y -= uy * s * wa;
        b.x += ux * s * wb;
        b.y += uy * s * wb;
      }
    }
    for (const c of bodies) {
      if (keepOut) pushOut(c, keepOut);
      if (bounds) clampInto(c, bounds, bleed);
    }
  }
  return bodies;
}

/** Pushes a body out of a box along the axis that needs the shorter move. */
export function pushOut(c: SepBody, k: Box) {
  const kx = k.x + k.w / 2;
  const ky = k.y + k.h / 2;
  const px = c.hw + k.w / 2 - Math.abs(c.x - kx);
  const py = c.hh + k.h / 2 - Math.abs(c.y - ky);
  if (px <= 0 || py <= 0) return;
  if (px < py) c.x += (c.x < kx ? -1 : 1) * px;
  else c.y += (c.y < ky ? -1 : 1) * py;
}

export function clampInto(c: SepBody, b: Box, bleed: number) {
  const minX = b.x + c.hw;
  const maxX = b.x + b.w - c.hw;
  c.x = minX > maxX ? b.x + b.w / 2 : Math.min(maxX, Math.max(minX, c.x));
  const vy = c.hh * (1 - 2 * bleed);
  const minY = b.y + vy;
  const maxY = b.y + b.h - vy;
  c.y = minY > maxY ? b.y + b.h / 2 : Math.min(maxY, Math.max(minY, c.y));
}
