import type { Box, LayoutInput, Placement } from "../types";
import { between, clamp, lerp } from "./prng";
import { overlapOf, separate, type SepBody, type SepOptions } from "./separate";

/** Area in px² of a median card on a 1360 × 820 stage with ten cards. */
const BASE_AREA = 27000;
/** Room under each card for its caption: separation keeps captions clear of other cards and the stage edge. */
const CAPTION = 40;
export const CAPTION_ROOM = CAPTION;
/** Fraction of a card's height allowed past the top or bottom of the stage: none, so a card never hangs over a neighbouring section. */
export const BLEED = 0;

/** Maps `depth` (0..1, default 0.6) to a multiplier for tilts and depth spread: 0 → 0.2, 0.6 → 1, 1 → 1.4. */
export function depthFactor(depth: number) {
  const d = clamp(depth, 0, 1);
  return d <= 0.6 ? 0.2 + (d / 0.6) * 0.8 : 1 + ((d - 0.6) / 0.4) * 0.4;
}

/** Depth z (-1 far … 1 near) → scale: 0.86 … 1.08 at the default depth. */
export function depthScale(z: number, k: number) {
  const s = clamp(k, 0, 1.3);
  return 1 + z * (z < 0 ? 0.14 : 0.08) * s;
}

export function defaultInset(w: number) {
  // Room for the parallax and the hover lift, so no card ever leaves the stage sideways.
  return { x: clamp(w * 0.025, 16, 40) + 22, y: 20 };
}

/** Cards shrink a little on smaller stages and when there are more of them. */
export function stageUnit(w: number, h: number, n: number) {
  return clamp(Math.min(w / 1360, h / 820), 0.5, 1.2) * Math.pow(10 / Math.max(n, 1), 0.32);
}

export type Sized = { index: number; w: number; h: number; rank: number };

/**
 * Card sizes: a ladder of areas from 1.45× to 0.62× the median, handed out by intrinsic area with a seeded nudge (so
 * bigger photos tend to get bigger cards, and a set of same-size photos still gets variety). Aspect comes from
 * width / height. `rank` 0 is the biggest.
 */
export function sizeCards(items: LayoutInput["items"], unit: number, rand: () => number): Sized[] {
  const n = items.length;
  const areas = items.map((it) => Math.max(1, it.width * it.height));
  const median = [...areas].sort((a, b) => a - b)[Math.floor(n / 2)];
  const keyed = items.map((_, i) => ({ i, key: Math.sqrt(areas[i] / median) * between(rand, 0.55, 1.6) }));
  keyed.sort((a, b) => b.key - a.key);
  const out: Sized[] = new Array(n);
  keyed.forEach(({ i }, rank) => {
    const t = n > 1 ? rank / (n - 1) : 0.5;
    const area = BASE_AREA * unit * unit * lerp(1.45, 0.62, t);
    const r = clamp(items[i].width / Math.max(1, items[i].height), 0.6, 1.9);
    out[i] = { index: i, w: Math.sqrt(area * r), h: Math.sqrt(area / r), rank };
  });
  return out;
}

/** Depth per card, evenly spread over [-1, 1]; smaller cards drift to the back (far things look small). */
export function assignDepth(sized: Sized[], rand: () => number): number[] {
  const n = sized.length;
  const keyed = sized.map((c) => ({ i: c.index, key: (1 - c.rank / Math.max(1, n - 1)) * 0.8 + rand() }));
  keyed.sort((a, b) => a.key - b.key);
  const z: number[] = new Array(n);
  keyed.forEach(({ i }, pos) => (z[i] = n > 1 ? -1 + (2 * pos) / (n - 1) : 0));
  return z;
}

/** Base tilt that turns a card toward the headline: left cards rotateY +, right −, top rotateX −, bottom +. */
export function tiltToward(x: number, y: number, cx: number, cy: number, stage: LayoutInput["stage"], k: number, rand: () => number) {
  const nx = clamp((x - cx) / (stage.w / 2), -1, 1);
  const ny = clamp((y - cy) / (stage.h / 2), -1, 1);
  return {
    rotX: ny * 14 * between(rand, 0.6, 1) * k,
    rotY: -nx * 26 * between(rand, 0.6, 1) * k,
    rotZ: (rand() * 2 - 1) * 6 * k,
  };
}

/** Half extents of a card's screen box, with its depth scale, z-rotation and a margin for the hover lift. */
export function halfExtents(w: number, h: number, scale: number, rotZ: number) {
  const r = (Math.abs(rotZ) * Math.PI) / 180;
  const c = Math.cos(r);
  const s = Math.sin(r);
  const m = 1.03;
  return { hw: ((w * c + h * s) * scale * m) / 2, hh: ((w * s + h * c) * scale * m) / 2 };
}

export function padBox(b: Box, pad: number): Box {
  return { x: b.x - pad, y: b.y - pad, w: b.w + 2 * pad, h: b.h + 2 * pad };
}

/** Reading order: rows from top to bottom (cards within ~0.6 card heights share a row), left to right in a row. */
export function readingOrder(cards: ReadonlyArray<{ x: number; y: number; h: number }>): number[] {
  const n = cards.length;
  const heights = cards.map((c) => c.h).sort((a, b) => a - b);
  const tol = (heights[Math.floor(n / 2)] ?? 0) * 0.6;
  const byY = cards.map((_, i) => i).sort((a, b) => cards[a].y - cards[b].y);
  const rows: number[][] = [];
  let rowY = -Infinity;
  for (const i of byY) {
    if (cards[i].y - rowY > tol) {
      rows.push([i]);
      rowY = cards[i].y;
    } else rows[rows.length - 1].push(i);
  }
  const order: number[] = new Array(n);
  let pos = 0;
  for (const row of rows) for (const i of row.sort((a, b) => cards[a].x - cards[b].x)) order[i] = pos++;
  return order;
}

/** A card while a layout works on it. */
export type Work = { index: number; x: number; y: number; w: number; h: number; z: number; rotX: number; rotY: number; rotZ: number };

/** Separates the cards, then derives scale, blur, opacity, stacking and reading order. */
export function finish(input: LayoutInput, cards: Work[], k: number, sep: SepOptions): Placement[] {
  const { stage, keepOut, items } = input;
  const pad = input.pad ?? 48;
  const inset = input.inset ?? defaultInset(stage.w);
  const ko = padBox(keepOut, pad);
  const firm = padBox(keepOut, pad / 2);
  // A card that still can't clear the headline after separating shrinks a little and the cards separate again:
  // the headline is never covered, whatever the stage.
  for (let round = 0; round < 6; round++) {
    const bodies: SepBody[] = cards.map((c) => {
      const e = halfExtents(c.w, c.h, depthScale(c.z, k), c.rotZ);
      return { x: c.x, y: c.y + CAPTION / 2, z: c.z, hw: e.hw, hh: e.hh + CAPTION / 2 };
    });
    separate(bodies, {
      iterations: 8,
      gap: 18,
      keepOut: ko,
      bounds: { x: inset.x, y: inset.y, w: stage.w - 2 * inset.x, h: stage.h - 2 * inset.y },
      bleed: BLEED,
      ...sep,
    });
    // Cards that still collide (with each other or the headline) on a cramped stage shrink a little and go again.
    const shrink = new Set<number>();
    cards.forEach((c, i) => {
      const b = bodies[i];
      c.x = b.x;
      c.y = b.y - CAPTION / 2;
      if (b.x + b.hw > firm.x && b.x - b.hw < firm.x + firm.w && b.y + b.hh > firm.y && b.y - b.hh < firm.y + firm.h) shrink.add(i);
      for (let j = i + 1; j < cards.length; j++) {
        if (overlapOf(b, bodies[j], { ...sep, gap: 0 }).x > 0) {
          shrink.add(i);
          shrink.add(j);
        }
      }
    });
    if (!shrink.size) break;
    for (const i of shrink) {
      cards[i].w *= 0.9;
      cards[i].h *= 0.9;
    }
  }

  const cx = keepOut.x + keepOut.w / 2;
  const cy = keepOut.y + keepOut.h / 2;
  const byDepth = cards.map((_, i) => i).sort((a, b) => cards[a].z - cards[b].z);
  const zIndex: number[] = new Array(cards.length);
  byDepth.forEach((i, rank) => (zIndex[i] = rank + 1));
  const blurOf = (i: number) => {
    const rank = byDepth.indexOf(i);
    if (rank > 1 || cards.length < 6) return 0;
    return [1.5, 1.05][rank] * clamp((k - 0.35) / 0.65, 0, 1);
  };
  const order = readingOrder(cards);
  return cards.map((c, i) => {
    const len = Math.hypot(c.x - cx, c.y - cy) || 1;
    return {
      id: items[c.index].id,
      index: c.index,
      x: c.x,
      y: c.y,
      w: c.w,
      h: c.h,
      z: c.z,
      rotX: c.rotX,
      rotY: c.rotY,
      rotZ: c.rotZ,
      scale: depthScale(c.z, k),
      blur: blurOf(i),
      opacity: lerp(0.92, 1, (c.z + 1) / 2),
      zIndex: zIndex[i],
      order: order[i],
      dx: (c.x - cx) / len,
      dy: (c.y - cy) / len,
    };
  });
}
