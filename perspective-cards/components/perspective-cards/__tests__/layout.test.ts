import { describe, expect, it } from "vitest";
import { arc, mulberry32, orbit, overlapOf, placeCards, scatter, separate } from "../layout";
import { halfExtents } from "../layout/shared";
import type { Box, LayoutInput, Placement } from "../types";

const sizes: [number, number][] = [
  [1600, 2000],
  [1600, 2000],
  [1600, 1600],
  [1600, 1067],
  [1600, 1060],
  [1600, 2000],
  [1600, 1067],
  [1600, 2000],
  [1600, 900],
  [1600, 2000],
];
const items = sizes.map(([width, height], i) => ({ id: `card-${i}`, width, height }));

function input(w: number, h: number, ko: { w: number; h: number }, extra: Partial<LayoutInput> = {}): LayoutInput {
  return {
    items,
    stage: { w, h },
    keepOut: { x: (w - ko.w) / 2, y: (h - ko.h) / 2, w: ko.w, h: ko.h },
    seed: 7,
    depth: 0.6,
    ...extra,
  };
}

const STAGES = [
  input(1440, 880, { w: 680, h: 330 }),
  input(1920, 960, { w: 700, h: 340 }),
  input(1280, 700, { w: 660, h: 320 }),
  input(1024, 700, { w: 640, h: 320 }),
  input(1366, 640, { w: 660, h: 300 }),
];

const body = (p: Placement) => ({ x: p.x, y: p.y, z: p.z, ...halfExtents(p.w, p.h, p.scale, p.rotZ) });

/** The worst overlap between two cards at similar depths, as a share of the smaller card's area. */
function worstOverlap(ps: Placement[]) {
  let worst = 0;
  for (let i = 0; i < ps.length; i++) {
    for (let j = i + 1; j < ps.length; j++) {
      const a = body(ps[i]);
      const b = body(ps[j]);
      if (Math.abs(a.z - b.z) > 0.6) continue;
      const ox = Math.min(a.x + a.hw, b.x + b.hw) - Math.max(a.x - a.hw, b.x - b.hw);
      const oy = Math.min(a.y + a.hh, b.y + b.hh) - Math.max(a.y - a.hh, b.y - b.hh);
      if (ox > 0 && oy > 0) worst = Math.max(worst, (ox * oy) / Math.min(4 * a.hw * a.hh, 4 * b.hw * b.hh));
    }
  }
  return worst;
}

/** How deep any card reaches into the headline's box (px), ignoring the padding round it. */
function keepOutIntrusion(ps: Placement[], k: Box) {
  let worst = 0;
  for (const p of ps) {
    const b = body(p);
    const ox = Math.min(b.x + b.hw, k.x + k.w) - Math.max(b.x - b.hw, k.x);
    const oy = Math.min(b.y + b.hh, k.y + k.h) - Math.max(b.y - b.hh, k.y);
    if (ox > 0 && oy > 0) worst = Math.max(worst, Math.min(ox, oy));
  }
  return worst;
}

describe("mulberry32", () => {
  it("is deterministic for a seed and differs between seeds", () => {
    const a = mulberry32(7);
    const b = mulberry32(7);
    const c = mulberry32(8);
    const sa = Array.from({ length: 5 }, a);
    expect(Array.from({ length: 5 }, b)).toEqual(sa);
    expect(Array.from({ length: 5 }, c)).not.toEqual(sa);
    for (const v of sa) expect(v >= 0 && v < 1).toBe(true);
  });
});

describe("separate", () => {
  it("pushes overlapping cards apart and keeps them in bounds", () => {
    const bodies = [
      { x: 100, y: 100, hw: 50, hh: 40, z: 0 },
      { x: 120, y: 110, hw: 50, hh: 40, z: 0.1 },
    ];
    separate(bodies, { iterations: 4, gap: 10, bounds: { x: 0, y: 0, w: 600, h: 400 } });
    expect(overlapOf(bodies[0], bodies[1], { gap: 0 }).x).toBe(0);
    for (const b of bodies) {
      expect(b.x - b.hw).toBeGreaterThanOrEqual(0);
      expect(b.x + b.hw).toBeLessThanOrEqual(600);
    }
  });

  it("lets cards at clearly different depths overlap a little", () => {
    const a = { x: 100, y: 100, hw: 100, hh: 60, z: -0.9 };
    const b = { x: 270, y: 100, hw: 100, hh: 60, z: 0.8 };
    expect(overlapOf(a, b, { gap: 0 }).x).toBe(0);
    expect(overlapOf({ ...a, z: 0 }, { ...b, z: 0.2 }, { gap: 0 }).x).toBeGreaterThan(0);
  });

  it("pushes a card out of the keep-out", () => {
    const c = [{ x: 300, y: 200, hw: 40, hh: 30, z: 0 }];
    const keepOut = { x: 250, y: 150, w: 200, h: 120 };
    separate(c, { keepOut });
    const inside = c[0].x + c[0].hw > keepOut.x && c[0].x - c[0].hw < keepOut.x + keepOut.w && c[0].y + c[0].hh > keepOut.y && c[0].y - c[0].hh < keepOut.y + keepOut.h;
    expect(inside).toBe(false);
  });
});

describe.each([
  ["orbit", orbit],
  ["scatter", scatter],
  ["arc", arc],
] as const)("%s", (name, layout) => {
  it("is deterministic for a seed", () => {
    const a = layout(STAGES[0]);
    const b = layout(STAGES[0]);
    expect(b).toEqual(a);
    const c = layout({ ...STAGES[0], seed: 8 });
    expect(c.map((p) => [Math.round(p.x), Math.round(p.y)])).not.toEqual(a.map((p) => [Math.round(p.x), Math.round(p.y)]));
  });

  it("places every card once, with a reading order and stacking", () => {
    const ps = layout(STAGES[0]);
    expect(ps.map((p) => p.id).sort()).toEqual(items.map((i) => i.id).sort());
    expect(ps.map((p) => p.order).sort((a, b) => a - b)).toEqual(items.map((_, i) => i));
    expect(new Set(ps.map((p) => p.zIndex)).size).toBe(items.length);
    for (const p of ps) {
      expect(p.z).toBeGreaterThanOrEqual(-1);
      expect(p.z).toBeLessThanOrEqual(1);
      expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
    }
  });

  it("respects the keep-out and keeps overlaps within tolerance on desktop stages", () => {
    for (const s of name === "arc" ? STAGES.slice(0, 2) : STAGES) {
      const ps = layout(s);
      expect(keepOutIntrusion(ps, s.keepOut), `${name} ${s.stage.w}×${s.stage.h}`).toBeLessThanOrEqual(name === "arc" ? 12 : 4);
      expect(worstOverlap(ps), `${name} ${s.stage.w}×${s.stage.h}`).toBeLessThanOrEqual(name === "arc" ? 0.12 : 0.04);
    }
  });

  it("never lets a card leave the stage sideways", () => {
    for (const s of STAGES) {
      for (const p of layout(s)) {
        const b = body(p);
        expect(b.x - b.hw).toBeGreaterThanOrEqual(-0.5);
        expect(b.x + b.hw).toBeLessThanOrEqual(s.stage.w + 0.5);
      }
    }
  });
});

describe("orbit", () => {
  it("tilts cards toward the headline", () => {
    const s = STAGES[0];
    const cx = s.keepOut.x + s.keepOut.w / 2;
    const cy = s.keepOut.y + s.keepOut.h / 2;
    for (const p of orbit(s)) {
      if (p.x < cx - 200) expect(p.rotY).toBeGreaterThan(0);
      if (p.x > cx + 200) expect(p.rotY).toBeLessThan(0);
      if (p.y < cy - 150) expect(p.rotX).toBeLessThan(0);
      if (p.y > cy + 150) expect(p.rotX).toBeGreaterThan(0);
    }
  });

  it("blurs only the two farthest cards", () => {
    const ps = orbit(STAGES[0]);
    const blurred = ps.filter((p) => p.blur > 0);
    expect(blurred.length).toBe(2);
    const farthest = [...ps].sort((a, b) => a.z - b.z).slice(0, 2).map((p) => p.id);
    expect(blurred.map((p) => p.id).sort()).toEqual(farthest.sort());
  });

  it("flattens as depth goes to 0", () => {
    const flat = orbit({ ...STAGES[0], depth: 0 });
    for (const p of flat) {
      expect(Math.abs(p.rotY)).toBeLessThanOrEqual(26 * 0.2 + 1e-9);
      expect(p.blur).toBe(0);
    }
  });

  it("supports 6 to 14 cards", () => {
    for (const n of [6, 8, 12, 14]) {
      const its = Array.from({ length: n }, (_, i) => items[i % items.length]).map((it, i) => ({ ...it, id: `c${i}` }));
      const ps = orbit({ ...STAGES[0], items: its });
      expect(ps).toHaveLength(n);
      expect(keepOutIntrusion(ps, STAGES[0].keepOut)).toBeLessThanOrEqual(4);
    }
  });
});

describe("arc below the headline (tablets)", () => {
  it("keeps every card under the headline", () => {
    const s: LayoutInput = { ...input(800, 860, { w: 720, h: 330 }), keepOut: { x: 40, y: 80, w: 720, h: 330 }, side: "below" };
    for (const p of placeCards("arc", s)) expect(p.y).toBeGreaterThan(s.keepOut.y + s.keepOut.h);
  });
});
