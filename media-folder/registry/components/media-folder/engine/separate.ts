export type Box = { x: number; y: number; w: number; h: number };

/** Whether two boxes come closer than `gap`. */
export const intersects = (a: Box, b: Box, gap = 0) =>
  a.x < b.x + b.w + gap && b.x < a.x + a.w + gap && a.y < b.y + b.h + gap && b.y < a.y + a.h + gap;

export const pad = (b: Box, p: number): Box => ({ x: b.x - p, y: b.y - p, w: b.w + 2 * p, h: b.h + 2 * p });

/** Keeps a box inside `bounds`; a box wider or taller than the bounds sits at their start. */
export function clampBox(b: Box, bounds: Box) {
  b.x = Math.max(bounds.x, Math.min(b.x, bounds.x + bounds.w - b.w));
  b.y = Math.max(bounds.y, Math.min(b.y, bounds.y + bounds.h - b.h));
}

/** Pairs closer than `gap`, plus boxes inside a keep-out zone: 0 means the layout is clean. */
export function conflicts(boxes: Box[], gap: number, keepOut: Box[] = []): number {
  let n = 0;
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) if (intersects(boxes[i], boxes[j], gap)) n++;
    for (const k of keepOut) if (intersects(boxes[i], k)) n++;
  }
  return n;
}

export type SeparateOptions = { gap: number; bounds: Box; keepOut?: Box[]; iterations?: number };

/**
 * AABB separation, in place. Each round pushes every overlapping pair apart along the axis that needs the shorter
 * push (the minimum translation, split between the two), pushes boxes out of the keep-out zones, then clamps every
 * box back inside the bounds. Stops early once a round moves nothing. Returns what is still in conflict.
 */
export function separate(boxes: Box[], { gap, bounds, keepOut = [], iterations = 6 }: SeparateOptions): number {
  for (let round = 0; round < iterations; round++) {
    let moved = false;
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i];
        const b = boxes[j];
        const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) + gap;
        const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) + gap;
        if (ox <= 0 || oy <= 0) continue;
        moved = true;
        if (ox < oy) {
          const s = (b.x + b.w / 2 >= a.x + a.w / 2 ? ox : -ox) / 2;
          a.x -= s;
          b.x += s;
        } else {
          const s = (b.y + b.h / 2 >= a.y + a.h / 2 ? oy : -oy) / 2;
          a.y -= s;
          b.y += s;
        }
      }
    }
    for (const k of keepOut) {
      for (const b of boxes) {
        const ox = Math.min(b.x + b.w, k.x + k.w) - Math.max(b.x, k.x);
        const oy = Math.min(b.y + b.h, k.y + k.h) - Math.max(b.y, k.y);
        if (ox <= 0 || oy <= 0) continue;
        moved = true;
        if (ox < oy) b.x += b.x + b.w / 2 >= k.x + k.w / 2 ? ox : -ox;
        else b.y += b.y + b.h / 2 >= k.y + k.h / 2 ? oy : -oy;
      }
    }
    for (const b of boxes) clampBox(b, bounds);
    if (!moved) break;
  }
  return conflicts(boxes, gap, keepOut);
}
