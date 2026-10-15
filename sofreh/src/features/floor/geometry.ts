/**
 * Plane geometry for the floor canvas (1600 × 1000 units): snapping, rotated boxes, overlap tests,
 * smart alignment guides and the fit-to-view transform. Pure and unit-testable.
 */
import type { Point } from "@/mock/types";

export const GRID = 8;
export const CANVAS = { w: 1600, h: 1000 };

export type Box = { x: number; y: number; w: number; h: number; rotation?: number };
export type Rect = { minX: number; minY: number; maxX: number; maxY: number };
export type View = { x: number; y: number; k: number };

export const snap = (v: number, step = GRID) => Math.round(v / step) * step;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** The four corners of a box rotated about its centre. */
export function corners(b: Box): Point[] {
  const cx = b.x + b.w / 2;
  const cy = b.y + b.h / 2;
  const a = ((b.rotation ?? 0) * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return [
    [-b.w / 2, -b.h / 2],
    [b.w / 2, -b.h / 2],
    [b.w / 2, b.h / 2],
    [-b.w / 2, b.h / 2],
  ].map(([x, y]) => ({ x: cx + x * cos - y * sin, y: cy + x * sin + y * cos }));
}

/** Axis-aligned bounds of a (possibly rotated) box. */
export function aabb(b: Box): Rect {
  if (!b.rotation) return { minX: b.x, minY: b.y, maxX: b.x + b.w, maxY: b.y + b.h };
  const c = corners(b);
  return {
    minX: Math.min(...c.map((p) => p.x)),
    minY: Math.min(...c.map((p) => p.y)),
    maxX: Math.max(...c.map((p) => p.x)),
    maxY: Math.max(...c.map((p) => p.y)),
  };
}

export function union(rects: Rect[]): Rect | null {
  if (!rects.length) return null;
  return {
    minX: Math.min(...rects.map((r) => r.minX)),
    minY: Math.min(...rects.map((r) => r.minY)),
    maxX: Math.max(...rects.map((r) => r.maxX)),
    maxY: Math.max(...rects.map((r) => r.maxY)),
  };
}

export const pad = (r: Rect, p: number): Rect => ({ minX: r.minX - p, minY: r.minY - p, maxX: r.maxX + p, maxY: r.maxY + p });
export const rectOfPoints = (pts: Point[]): Rect | null => union(pts.map((p) => ({ minX: p.x, minY: p.y, maxX: p.x, maxY: p.y })));
export const intersects = (a: Rect, b: Rect) => a.minX < b.maxX && a.maxX > b.minX && a.minY < b.maxY && a.maxY > b.minY;

/** True when two rotated boxes overlap by more than `tolerance` units (separating axis test). */
export function boxesOverlap(a: Box, b: Box, tolerance = 1): boolean {
  if (!intersects(pad(aabb(a), -tolerance), pad(aabb(b), -tolerance))) return false;
  const ca = corners(a);
  const cb = corners(b);
  const axes = [ca[1], ca[3], cb[1], cb[3]].map((p, i) => {
    const o = i < 2 ? ca[0] : cb[0];
    const dx = p.x - o.x;
    const dy = p.y - o.y;
    const len = Math.hypot(dx, dy) || 1;
    return { x: dx / len, y: dy / len };
  });
  for (const ax of axes) {
    const pa = ca.map((p) => p.x * ax.x + p.y * ax.y);
    const pb = cb.map((p) => p.x * ax.x + p.y * ax.y);
    const overlap = Math.min(Math.max(...pa), Math.max(...pb)) - Math.max(Math.min(...pa), Math.min(...pb));
    if (overlap <= tolerance) return false;
  }
  return true;
}

export function pointInPolygon(p: Point, poly: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i];
    const b = poly[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y || 1e-9) + a.x) inside = !inside;
  }
  return inside;
}

/** Rotates a vector by `deg`. */
export function rotate(v: Point, deg: number): Point {
  const a = (deg * Math.PI) / 180;
  return { x: v.x * Math.cos(a) - v.y * Math.sin(a), y: v.x * Math.sin(a) + v.y * Math.cos(a) };
}

/* ───────────── Smart guides ───────────── */

export type Guide = { axis: "x" | "y"; at: number; from: number; to: number };

/**
 * Snaps a moving rect to the edges and centres of others when within `threshold`, and returns the guide lines
 * to draw. `dx`/`dy` are the corrections to add to the move.
 */
export function alignGuides(moving: Rect, others: Rect[], threshold: number): { dx: number; dy: number; guides: Guide[] } {
  const mx = [moving.minX, (moving.minX + moving.maxX) / 2, moving.maxX];
  const my = [moving.minY, (moving.minY + moving.maxY) / 2, moving.maxY];
  let bestX: { d: number; at: number; o: Rect } | null = null;
  let bestY: { d: number; at: number; o: Rect } | null = null;
  for (const o of others) {
    const ox = [o.minX, (o.minX + o.maxX) / 2, o.maxX];
    const oy = [o.minY, (o.minY + o.maxY) / 2, o.maxY];
    for (const a of mx)
      for (const b of ox) {
        const d = b - a;
        if (Math.abs(d) <= threshold && (!bestX || Math.abs(d) < Math.abs(bestX.d))) bestX = { d, at: b, o };
      }
    for (const a of my)
      for (const b of oy) {
        const d = b - a;
        if (Math.abs(d) <= threshold && (!bestY || Math.abs(d) < Math.abs(bestY.d))) bestY = { d, at: b, o };
      }
  }
  const guides: Guide[] = [];
  if (bestX) guides.push({ axis: "x", at: bestX.at, from: Math.min(moving.minY, bestX.o.minY) - 12, to: Math.max(moving.maxY, bestX.o.maxY) + 12 });
  if (bestY) guides.push({ axis: "y", at: bestY.at, from: Math.min(moving.minX, bestY.o.minX) - 12, to: Math.max(moving.maxX, bestY.o.maxX) + 12 });
  return { dx: bestX?.d ?? 0, dy: bestY?.d ?? 0, guides };
}

/* ───────────── View ───────────── */

/** The pan/zoom that fits `r` into a viewport of `vw` × `vh` with a margin. */
export function fitView(r: Rect, vw: number, vh: number, margin = 24, maxK = 2.5): View {
  const bw = Math.max(1, r.maxX - r.minX);
  const bh = Math.max(1, r.maxY - r.minY);
  const k = clamp(Math.min((vw - margin * 2) / bw, (vh - margin * 2) / bh), 0.1, maxK);
  return { k, x: (vw - bw * k) / 2 - r.minX * k, y: (vh - bh * k) / 2 - r.minY * k };
}

/** Zooms by `factor` keeping the screen point (sx, sy) still. */
export function zoomAt(v: View, factor: number, sx: number, sy: number, minK = 0.2, maxK = 4): View {
  const k = clamp(v.k * factor, minK, maxK);
  const f = k / v.k;
  return { k, x: sx - (sx - v.x) * f, y: sy - (sy - v.y) * f };
}

export const toCanvas = (v: View, sx: number, sy: number): Point => ({ x: (sx - v.x) / v.k, y: (sy - v.y) / v.k });
export const toScreen = (v: View, p: Point): Point => ({ x: p.x * v.k + v.x, y: p.y * v.k + v.y });

/**
 * Labels keep a readable size on screen whatever the zoom: the code is drawn at 14 units and scaled so it
 * lands between 11.5 and 17 px. Returns the scale and how much detail fits (1 = code + one line … 3 = all).
 */
export function labelScale(k: number): { s: number; detail: 1 | 2 | 3 } {
  const px = 14 * k;
  // Zoomed far out the plan is an overview: labels may grow at most 1.8× so they don't swallow the tables.
  const s = Math.min(1.8, clamp(px, 11.5, 17) / px);
  return { s, detail: k < 0.78 ? 1 : k < 1.3 ? 2 : 3 };
}
