import { describe, expect, it } from "vitest";
import { burstOrder, GAP, MARGIN, naturalSize, placeWindows, stackWindows, TITLE_BAR, type Size } from "../engine/scatter";
import { intersects, pad } from "../engine/separate";
import { mulberry32 } from "../engine/prng";
import type { MediaItem } from "../types";

const items: MediaItem[] = [
  { kind: "image", id: "brand", title: "Brand Design", src: "", alt: "", width: 1600, height: 1200 },
  { kind: "video", id: "world", title: "My World.mp4", src: "", poster: "", alt: "", width: 960, height: 720 },
  { kind: "image", id: "golden", title: "Golden Hour", src: "", alt: "", width: 1280, height: 1600 },
  { kind: "image", id: "flowers", title: "Flowers", src: "", alt: "", width: 1280, height: 1600 },
  { kind: "video", id: "beach", title: "Beach.mp4", src: "", poster: "", alt: "", width: 960, height: 540 },
  { kind: "image", id: "peace", title: "PEAAACE", src: "", alt: "", width: 1600, height: 1067 },
  { kind: "video", id: "slider", title: "Slider UI.mp4", src: "", poster: "", alt: "", width: 960, height: 600 },
  { kind: "palette", id: "colors", title: "Colors", colors: ["#ffd1dc", "#ffb3c6", "#e0b0ff", "#b0c4ff", "#a0e7ff"] },
  { kind: "image", id: "mood", title: "MOOD", src: "", alt: "", width: 1280, height: 1600 },
  { kind: "audio", id: "ears", title: "In My Ears", src: "", track: "Track", cover: "" },
  { kind: "image", id: "motion", title: "Motion Design", src: "", alt: "", width: 1600, height: 1600 },
  { kind: "weather", id: "glass", title: "Glass Morphism", location: "Lisbon", tempC: 28, condition: "sun" },
];
const sizes = items.map((i) => naturalSize(i, 1));
const ids = items.map((i) => i.id);
const folderAt = (w: number, h: number) => ({ x: w / 2 - 56, y: h / 2 - 64, w: 112, h: 128 });

function overlaps(p: { x: number; y: number; w: number; h: number }[], gap = 0) {
  let n = 0;
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (intersects(p[i], p[j], gap - 0.5)) n++;
  return n;
}

const inside = (p: { x: number; y: number; w: number; h: number }, w: number, h: number) =>
  p.x >= MARGIN - 0.5 && p.y >= MARGIN - 0.5 && p.x + p.w <= w - MARGIN + 0.5 && p.y + p.h <= h - MARGIN + 0.5;

describe("naturalSize", () => {
  it("keeps the aspect of pictures at a seeded width between 220 and 300", () => {
    const s = naturalSize(items[0], 1);
    expect(s.w).toBeGreaterThanOrEqual(220);
    expect(s.w).toBeLessThanOrEqual(300);
    expect(s.h - TITLE_BAR).toBe(Math.round((s.w * 1200) / 1600));
    expect(naturalSize(items[0], 1)).toEqual(s);
  });
  it("gives fixed kinds their own sizes", () => {
    expect(naturalSize(items[9], 1)).toEqual({ w: 300, h: 92 + TITLE_BAR });
    expect(naturalSize(items[11], 1)).toEqual({ w: 300, h: 170 + TITLE_BAR });
    expect(naturalSize(items[7], 1)).toEqual({ w: 220, h: 150 + TITLE_BAR });
  });
});

describe("placeWindows: scatter", () => {
  it("is deterministic for a seed and changes with it", () => {
    const a = placeWindows({ sizes, ids, stage: { w: 1440, h: 900 }, folder: folderAt(1440, 900), seed: 1, layout: "scatter" });
    const b = placeWindows({ sizes, ids, stage: { w: 1440, h: 900 }, folder: folderAt(1440, 900), seed: 1, layout: "scatter" });
    const c = placeWindows({ sizes, ids, stage: { w: 1440, h: 900 }, folder: folderAt(1440, 900), seed: 7, layout: "scatter" });
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  for (const [w, h] of [
    [1024, 760],
    [1280, 800],
    [1440, 900],
    [1680, 960],
    [1920, 960],
  ] as const) {
    it(`places 12 windows on ${w}×${h} with no overlap, off the folder, inside the stage`, () => {
      for (const seed of [1, 2, 3, 42]) {
        const folder = folderAt(w, h);
        const p = placeWindows({ sizes, ids, stage: { w, h }, folder, seed, layout: "scatter" });
        expect(p).toHaveLength(12);
        expect(overlaps(p, GAP)).toBe(0);
        for (const box of p) {
          expect(inside(box, w, h)).toBe(true);
          expect(intersects(box, pad(folder, 55))).toBe(false);
          expect(Math.abs(box.rotate)).toBeLessThanOrEqual(2);
          expect(box.w).toBeLessThanOrEqual(w * 0.42 + 0.01);
        }
      }
    });
  }

  it("works with the folder off centre and another folder to avoid", () => {
    const folder = { x: 1440 / 2 - 56 - 272, y: 900 / 2 - 64, w: 112, h: 128 };
    const other = { x: 1440 / 2 - 56 + 408, y: 900 / 2 - 64 - 304, w: 112, h: 128 };
    const p = placeWindows({ sizes, ids, stage: { w: 1440, h: 900 }, folder, avoid: [other], seed: 1, layout: "scatter" });
    expect(overlaps(p, GAP)).toBe(0);
    for (const box of p) expect(intersects(box, pad(other, 15))).toBe(false);
  });

  it("never covers a title bar when the stage is far too small", () => {
    for (const [w, h] of [
      [700, 420],
      [520, 380],
    ] as const) {
      const p = placeWindows({ sizes, ids, stage: { w, h }, folder: folderAt(w, h), seed: 3, layout: "scatter" });
      for (let j = 0; j < p.length; j++) {
        expect(p[j].x).toBeGreaterThanOrEqual(-0.5);
        expect(p[j].y).toBeGreaterThanOrEqual(-0.5);
        for (let i = 0; i < j; i++) {
          const strip = { x: p[i].x, y: p[i].y, w: p[i].w, h: TITLE_BAR * p[i].scale };
          expect(intersects(strip, p[j]), `window ${j} covers the title bar of ${i}`).toBe(false);
        }
      }
    }
  });
});

describe("placeWindows: ring and grid", () => {
  it("rings six windows round the folder without overlap", () => {
    const six = sizes.slice(0, 6);
    const p = placeWindows({ sizes: six, stage: { w: 1440, h: 900 }, folder: folderAt(1440, 900), seed: 1, layout: "ring" });
    expect(overlaps(p, GAP)).toBe(0);
    const c = { x: 720, y: 450 };
    const d = p.map((b) => Math.hypot(b.x + b.w / 2 - c.x, b.y + b.h / 2 - c.y));
    expect(Math.min(...d)).toBeGreaterThan(120);
  });

  it("lays a tablet grid of eight in equal columns at 0.85, clear of the folder", () => {
    const eight = sizes.slice(0, 8);
    const folder = folderAt(820, 1000);
    const p = placeWindows({ sizes: eight, stage: { w: 820, h: 1000 }, folder, seed: 1, layout: "grid", baseScale: 0.85 });
    expect(overlaps(p, GAP)).toBe(0);
    expect(new Set(p.map((b) => Math.round(b.w))).size).toBe(1);
    for (const box of p) {
      expect(inside(box, 820, 1000)).toBe(true);
      expect(intersects(box, pad(folder, 55))).toBe(false);
    }
  });
});

describe("stackWindows", () => {
  it("decks cards 92% wide with no horizontal overflow from 320px", () => {
    for (const w of [320, 375, 430, 600]) {
      const { placements, height } = stackWindows(sizes, w, 180);
      for (const p of placements) {
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.x + p.w).toBeLessThanOrEqual(w);
        expect(Math.abs(p.rotate)).toBe(1);
      }
      expect(placements[1].y).toBeCloseTo(placements[0].y + placements[0].h - 12);
      expect(height).toBeGreaterThan(placements[11].y + placements[11].h);
    }
  });
});

describe("burstOrder", () => {
  it("ranks windows nearest the mouth first", () => {
    const rand = mulberry32(5);
    const boxes = Array.from({ length: 8 }, () => ({ x: rand() * 1000, y: rand() * 800, w: 100, h: 100 }));
    const mouth = { x: 500, y: 400 };
    const rank = burstOrder(boxes, mouth);
    const dist = (i: number) => Math.hypot(boxes[i].x + 50 - mouth.x, boxes[i].y + 50 - mouth.y);
    const byRank = rank.map((r, i) => [r, i]).sort((a, b) => a[0] - b[0]).map(([, i]) => dist(i));
    expect([...byRank].sort((a, b) => a - b)).toEqual(byRank);
  });
});

describe("sizes", () => {
  it("reads the type", () => {
    const s: Size = sizes[0];
    expect(s.w).toBeGreaterThan(0);
  });
});
