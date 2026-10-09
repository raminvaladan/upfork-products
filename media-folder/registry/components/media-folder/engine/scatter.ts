import type { FolderLayout, MediaItem } from "../types";
import { between, hashSeed, mulberry32 } from "./prng";
import { clampBox, intersects, pad, separate, type Box } from "./separate";

export type Size = { w: number; h: number };
/** Where a window rests: its visual box on the stage, the scale that turns its natural size into that box, a tilt. */
export type Placement = Box & { scale: number; rotate: number };
export type StageSize = { w: number; h: number };

export const TITLE_BAR = 36;
export const MARGIN = 16;
export const GAP = 12;
export const KEEP_OUT = 56;

/** A window's natural box, title bar included. Pictures and videos keep their aspect at a seeded width of 220–300. */
export function naturalSize(item: MediaItem, seed: number): Size {
  switch (item.kind) {
    case "image":
    case "video": {
      const w = Math.round(between(mulberry32(hashSeed(seed, item.id)), 220, 300));
      return { w, h: Math.round((w * item.height) / item.width) + TITLE_BAR };
    }
    case "audio":
      return { w: 300, h: 92 + TITLE_BAR };
    case "weather":
      return { w: 300, h: 170 + TITLE_BAR };
    case "palette":
      return { w: 220, h: 150 + TITLE_BAR };
    case "note":
      return { w: 240, h: 180 + TITLE_BAR };
    case "link":
      return { w: 280, h: (item.preview ? 132 : 0) + 92 + TITLE_BAR };
    case "custom":
      return { w: item.width, h: item.height + TITLE_BAR };
  }
}

export type PlaceInput = {
  sizes: Size[];
  /** Stable ids (per-window tilt seeds). Defaults to the index. */
  ids?: string[];
  stage: StageSize;
  /** The folder icon (with its label) on the stage. */
  folder: Box;
  /** Other things windows must not cover on open: other folders, a toolbar. */
  avoid?: Box[];
  seed: number;
  layout: FolderLayout;
  /** Scale every window starts from: 1 on desktops, 0.85 on tablets. */
  baseScale?: number;
};

type Point = { x: number; y: number };
/** A layout's wish: where each window's centre would ideally go. */
type Ideal = (sizes: Size[], scales: number[], bounds: Box, folder: Box, rand: () => number) => Point[];
type Laid = (sizes: Size[], scales: number[], bounds: Box, folder: Box, keep: Box[], rand: () => number) => Box[] | null;

const centre = (b: Box): Point => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });

/** Distance from the folder centre to the stage edge in a direction, less half a window: an ellipse that fits. */
function reach(c: Point, bounds: Box, cos: number, sin: number, w: number, h: number) {
  const rx = (cos >= 0 ? bounds.x + bounds.w - c.x : c.x - bounds.x) - w / 2;
  const ry = (sin >= 0 ? bounds.y + bounds.h - c.y : c.y - bounds.y) - h / 2;
  return { rx: Math.max(0, rx), ry: Math.max(0, ry) };
}

/** 1–3 concentric elliptical rings round the folder, the small windows on the inner ones, angles jittered. */
const rings: Ideal = (sizes, scales, bounds, folder, rand) => {
  const n = sizes.length;
  const c = centre(folder);
  const count = n <= 5 ? 1 : n <= 11 ? 2 : 3;
  const weights = Array.from({ length: count }, (_, k) => k + 1.6);
  const total = weights.reduce((a, b) => a + b, 0);
  // Largest remainder: outer rings are longer, so they take more windows.
  const raw = weights.map((w) => (n * w) / total);
  const counts = raw.map(Math.floor);
  const byRemainder = raw.map((r, i) => ({ i, f: r - Math.floor(r) })).sort((a, b) => b.f - a.f);
  for (let left = n - counts.reduce((a, b) => a + b, 0), k = 0; left > 0; left--, k = (k + 1) % count) counts[byRemainder[k].i]++;
  const area = (i: number) => sizes[i].w * sizes[i].h * scales[i] ** 2;
  const order = sizes.map((_, i) => i).sort((a, b) => area(a) - area(b));
  const out: Point[] = new Array(n);
  const base = rand() * Math.PI * 2;
  let next = 0;
  for (let k = 0; k < count; k++) {
    const f = (k + 1) / (count + 0.25);
    const phase = base + k * 0.9 + rand() * 0.5;
    for (let j = 0; j < counts[k] && next < n; j++) {
      const i = order[next++];
      const a = phase + ((j + 0.5) / counts[k]) * Math.PI * 2 + (rand() - 0.5) * ((Math.PI * 2) / counts[k]) * 0.45;
      const { rx, ry } = reach(c, bounds, Math.cos(a), Math.sin(a), sizes[i].w * scales[i], sizes[i].h * scales[i]);
      out[i] = { x: c.x + Math.cos(a) * rx * f, y: c.y + Math.sin(a) * ry * f };
    }
  }
  return out;
};

/** One ring at equal angles, the first window at the top. */
const oneRing: Ideal = (sizes, scales, bounds, folder, rand) => {
  const c = centre(folder);
  const base = -Math.PI / 2 + (rand() - 0.5) * 0.3;
  return sizes.map((s, i) => {
    const a = base + (i / sizes.length) * Math.PI * 2;
    const { rx, ry } = reach(c, bounds, Math.cos(a), Math.sin(a), s.w * scales[i], s.h * scales[i]);
    return { x: c.x + Math.cos(a) * rx * 0.62, y: c.y + Math.sin(a) * ry * 0.62 };
  });
};

/**
 * Places windows one by one, largest first, each at the free spot nearest its ideal centre: no two windows closer
 * than GAP, none in a keep-out zone, all inside the bounds. Free spots are searched on a 16px lattice plus every
 * position flush against a window or keep-out zone already placed. Null when some window finds no room.
 */
function packNear(sizes: Size[], scales: number[], bounds: Box, keep: Box[], ideals: Point[]): Box[] | null {
  const area = (i: number) => sizes[i].w * sizes[i].h * scales[i] ** 2;
  const order = sizes.map((_, i) => i).sort((a, b) => area(b) - area(a));
  const placed: Box[] = [];
  const out: Box[] = new Array(sizes.length);
  for (const i of order) {
    const w = sizes[i].w * scales[i];
    const h = sizes[i].h * scales[i];
    if (w > bounds.w || h > bounds.h) return null;
    const ideal = ideals[i];
    const maxX = bounds.x + bounds.w - w;
    const maxY = bounds.y + bounds.h - h;
    let best: Box | null = null;
    let bestCost = Infinity;
    const at = (x: number, y: number) => {
      const b = { x: Math.max(bounds.x, Math.min(x, maxX)), y: Math.max(bounds.y, Math.min(y, maxY)), w, h };
      const cost = Math.hypot(b.x + w / 2 - ideal.x, b.y + h / 2 - ideal.y);
      if (cost >= bestCost) return;
      for (const k of keep) if (intersects(b, k)) return;
      for (const p of placed) if (intersects(b, p, GAP)) return;
      best = b;
      bestCost = cost;
    };
    at(ideal.x - w / 2, ideal.y - h / 2);
    const edges: [Box, number][] = [...placed.map((b): [Box, number] => [b, GAP]), ...keep.map((b): [Box, number] => [b, 0])];
    for (const [p, g] of edges) {
      for (const y of [p.y, p.y + p.h - h, p.y + p.h / 2 - h / 2]) {
        at(p.x + p.w + g, y);
        at(p.x - g - w, y);
      }
      for (const x of [p.x, p.x + p.w - w, p.x + p.w / 2 - w / 2]) {
        at(x, p.y + p.h + g);
        at(x, p.y - g - h);
      }
    }
    // The lattice, only where it could beat the best spot so far.
    for (let y = bounds.y; y <= maxY + 0.5; y += 16) {
      const dy = Math.abs(y + h / 2 - ideal.y);
      if (dy >= bestCost) continue;
      const span = Math.sqrt(bestCost * bestCost - dy * dy);
      const from = Math.max(bounds.x, ideal.x - w / 2 - span);
      const to = Math.min(maxX + 0.5, ideal.x - w / 2 + span);
      for (let x = bounds.x + Math.ceil((from - bounds.x) / 16) * 16; x <= to; x += 16) at(x, y);
    }
    if (!best) return null;
    placed.push(best);
    out[i] = best;
  }
  return out;
}

const near =
  (ideal: Ideal): Laid =>
  (sizes, scales, bounds, folder, keep, rand) =>
    packNear(sizes, scales, bounds, keep, ideal(sizes, scales, bounds, folder, rand));

/**
 * A grid round the folder: every window the same width, each aiming at the free lattice cell nearest the folder (cells
 * one window wide and one average window tall), then packed like the scatter so nothing overlaps.
 */
const grid: Laid = (sizes, scales, bounds, folder, keep) => {
  const widths = sizes.map((s, i) => s.w * scales[i]).sort((a, b) => a - b);
  const colW = widths[Math.floor(widths.length / 2)];
  const uniform = sizes.map((s) => colW / s.w);
  const rowH = sizes.reduce((a, s, i) => a + s.h * uniform[i], 0) / sizes.length + GAP;
  const pitch = colW + GAP;
  const c = centre(folder);
  const cells: (Point & { d: number })[] = [];
  const nx = Math.ceil(bounds.w / pitch) + 1;
  const ny = Math.ceil(bounds.h / rowH) + 1;
  for (let gx = -nx; gx <= nx; gx++) {
    for (let gy = -ny; gy <= ny; gy++) {
      const x = c.x + gx * pitch;
      const y = c.y + gy * rowH;
      if (x - colW / 2 < bounds.x - 1 || x + colW / 2 > bounds.x + bounds.w + 1) continue;
      if (y - rowH / 2 < bounds.y - rowH / 2 || y + rowH / 2 > bounds.y + bounds.h + rowH / 2) continue;
      if (keep.some((k) => x > k.x && x < k.x + k.w && y > k.y && y < k.y + k.h)) continue;
      cells.push({ x, y, d: Math.hypot(gx * pitch, gy * rowH * 1.2) });
    }
  }
  if (cells.length < sizes.length) return null;
  cells.sort((a, b) => a.d - b.d);
  return packNear(sizes, uniform, bounds, keep, cells.slice(0, sizes.length));
};

const LAYOUTS: Record<FolderLayout, Laid> = { scatter: near(rings), ring: near(oneRing), grid };

/**
 * When nothing fits without overlap, keep every title bar visible: a window placed later (higher) may cover an
 * earlier one, never its top TITLE_BAR pixels. Windows that would are moved down and right along a diagonal.
 * Returns false when the stage is too small even for that.
 */
function keepTitleBars(boxes: Box[], titles: number[], bounds: Box): boolean {
  for (let pass = 0; pass < 6; pass++) {
    let clean = true;
    for (let j = 1; j < boxes.length; j++) {
      for (let i = 0; i < j; i++) {
        const strip = { x: boxes[i].x, y: boxes[i].y, w: boxes[i].w, h: titles[i] };
        if (!intersects(strip, boxes[j])) continue;
        clean = false;
        boxes[j].y = boxes[i].y + titles[i] + 4;
        boxes[j].x = Math.max(boxes[j].x, boxes[i].x + 24);
        clampBox(boxes[j], bounds);
      }
    }
    if (clean) return true;
  }
  return false;
}

/** The classic OS cascade: each window one title bar lower and 28px further right. Title bars always show. */
function cascade(sizes: Size[], bounds: Box, scale: number): Box[] {
  return sizes.map((s, i) => {
    const w = s.w * scale;
    const h = s.h * scale;
    const span = Math.max(1, bounds.w - w);
    return { x: bounds.x + ((i * 28) % span), y: bounds.y + i * (TITLE_BAR * scale + 2), w, h };
  });
}

/**
 * Where each window rests when its folder opens. Pure: the same input gives the same output.
 *
 * Every window starts at its natural size (capped at 42% of the stage width). The layout says where each one would
 * like to be (rings round the folder, one ring, or masonry columns) and windows are packed at the free spot nearest
 * that wish, outside the keep-out zones. When they do not all fit, everything shrinks 5% and is packed again. On a
 * stage too small even at 55%, overlap is allowed but no title bar is ever covered.
 */
export function placeWindows({ sizes, ids, stage, folder, avoid = [], seed, layout, baseScale = 1 }: PlaceInput): Placement[] {
  if (!sizes.length || stage.w <= 0 || stage.h <= 0) return [];
  const bounds = { x: MARGIN, y: MARGIN, w: Math.max(1, stage.w - 2 * MARGIN), h: Math.max(1, stage.h - 2 * MARGIN) };
  const keep = [pad(folder, KEEP_OUT), ...avoid.map((b) => pad(b, 16))];
  const fit = sizes.map((s) => Math.min(baseScale, (stage.w * 0.42) / s.w));
  const lay = LAYOUTS[layout] ?? LAYOUTS.scatter;
  let boxes: Box[] | null = null;
  // Rectangles round a keep-out zone rarely pack past ~60% of the free area: skip scales that cannot fit.
  const free = bounds.w * bounds.h - keep.reduce((a, k) => a + k.w * k.h, 0);
  const area = sizes.reduce((a, s, i) => a + s.w * s.h * fit[i] ** 2, 0);
  for (let shrink = 1; shrink > 0.53 && !boxes; shrink *= 0.95) {
    if (area * shrink * shrink > free * 0.6) continue;
    boxes = lay(sizes, fit.map((f) => f * shrink), bounds, folder, keep, mulberry32(seed));
  }
  if (!boxes) {
    const s = 0.55;
    boxes = rings(sizes, fit.map((f) => f * s), bounds, folder, mulberry32(seed)).map((c, i) => {
      const w = sizes[i].w * fit[i] * s;
      const h = sizes[i].h * fit[i] * s;
      return { x: c.x - w / 2, y: c.y - h / 2, w, h };
    });
    separate(boxes, { gap: GAP, bounds, keepOut: keep, iterations: 40 });
    const titles = boxes.map((b, i) => (TITLE_BAR * b.w) / sizes[i].w);
    if (!keepTitleBars(boxes, titles, bounds)) {
      let c = fit.reduce((a, b) => Math.min(a, b), 1) * s;
      const tallest = Math.max(...sizes.map((z) => z.h));
      while (c > 0.25 && (sizes.length - 1) * (TITLE_BAR * c + 2) + tallest * c > bounds.h) c *= 0.9;
      boxes = cascade(sizes, bounds, c);
    }
  }
  return boxes.map((b, i) => ({
    ...b,
    scale: b.w / sizes[i].w,
    rotate: between(mulberry32(hashSeed(seed, ids?.[i] ?? String(i))), -2, 2),
  }));
}

/**
 * Phones: a vertical deck under the folder. Cards are 92% of the stage wide (460px at most), alternate a few pixels
 * left and right, tilt ±1° and overlap the one above by 12px. Returns the placements and the height it needs.
 */
export function stackWindows(sizes: Size[], stageW: number, top: number): { placements: Placement[]; height: number } {
  const w = Math.min(stageW * 0.92, 460);
  let y = top;
  const placements = sizes.map((s, i) => {
    const scale = w / s.w;
    const h = s.h * scale;
    const p = { x: (stageW - w) / 2 + (i % 2 ? 5 : -5), y, w, h, scale, rotate: i % 2 ? 1 : -1 };
    y += h - 12;
    return p;
  });
  return { placements, height: y + 12 + 28 };
}

/** The order windows burst out in: nearest the folder's mouth first. Returns, per window, its rank. */
export function burstOrder(placements: Box[], mouth: { x: number; y: number }): number[] {
  const d = placements.map((p, i) => ({ i, d: Math.hypot(p.x + p.w / 2 - mouth.x, p.y + p.h / 2 - mouth.y) }));
  d.sort((a, b) => a.d - b.d);
  const rank = new Array<number>(placements.length);
  d.forEach((e, r) => (rank[e.i] = r));
  return rank;
}
