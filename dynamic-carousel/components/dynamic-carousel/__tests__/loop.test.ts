import { describe, expect, it } from "vitest";
import { clamp, indexAt, loopCopies, mod, offsetForIndex, rubberBand, slotPosition } from "../engine/loop";
import { arc, cssTransformFor, placement, reveal, UNMEASURED } from "../engine/pose";

const STEP = 424;
const N = 9;
const L = N * STEP;

describe("mod and clamp", () => {
  it("mod is never negative", () => {
    expect(mod(-1, 5)).toBe(4);
    expect(mod(-10, 5)).toBe(0);
    expect(mod(7, 5)).toBe(2);
  });
  it("clamp keeps values in range", () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-2, 0, 3)).toBe(0);
    expect(clamp(1.5, 0, 3)).toBe(1.5);
  });
});

describe("slotPosition: the loop has no seam", () => {
  const offsets = [0, 1, STEP / 2, 1234.567, -987.65, L - 0.001, L * 7 + 13, -L * 31 - 211, 1e7 + 0.5];

  it("keeps every card inside [-L/2, L/2) at any offset", () => {
    for (const o of offsets) {
      for (let i = 0; i < N; i++) {
        const x = slotPosition(i * STEP, o, L);
        expect(x).toBeGreaterThanOrEqual(-L / 2 - 1e-6);
        expect(x).toBeLessThan(L / 2 + 1e-6);
      }
    }
  });

  it("keeps the cards evenly spaced: sorted positions are exactly one step apart", () => {
    for (const o of offsets) {
      const xs = Array.from({ length: N }, (_, i) => slotPosition(i * STEP, o, L)).sort((a, b) => a - b);
      for (let i = 1; i < N; i++) expect(xs[i] - xs[i - 1]).toBeCloseTo(STEP, 6);
    }
  });

  it("moves every card continuously; a card only wraps at the far edge of the loop, never in view", () => {
    const stageHalf = 960 + 400; // half a 1920 stage plus a card of margin
    let prev = Array.from({ length: N }, (_, i) => slotPosition(i * STEP, 0, L));
    for (let o = 0; o <= L * 3; o += 7.3) {
      const now = Array.from({ length: N }, (_, i) => slotPosition(i * STEP, o, L));
      now.forEach((x, i) => {
        const jump = Math.abs(x - prev[i]);
        if (jump > 50) {
          // a wrap: it happens a whole loop away, at ±L/2, well outside the visible stage
          expect(Math.abs(x)).toBeGreaterThan(stageHalf);
          expect(jump).toBeCloseTo(L - 7.3, 3);
        }
      });
      prev = now;
    }
  });

  it("is a straight line without a loop length", () => {
    expect(slotPosition(STEP * 3, STEP, undefined)).toBe(STEP * 2);
    expect(slotPosition(0, STEP * 5, undefined)).toBe(-STEP * 5);
  });
});

describe("indexAt", () => {
  it("rounds to the nearest card and wraps when looping", () => {
    expect(indexAt(0, STEP, N, true)).toBe(0);
    expect(indexAt(STEP * 0.49, STEP, N, true)).toBe(0);
    expect(indexAt(STEP * 0.51, STEP, N, true)).toBe(1);
    expect(indexAt(-STEP, STEP, N, true)).toBe(N - 1);
    expect(indexAt(STEP * N * 4 + STEP * 2, STEP, N, true)).toBe(2);
  });
  it("clamps on a straight track", () => {
    expect(indexAt(-STEP * 3, STEP, N, false)).toBe(0);
    expect(indexAt(STEP * 40, STEP, N, false)).toBe(N - 1);
  });
});

describe("offsetForIndex", () => {
  it("takes the shortest way round", () => {
    // from slide 0, slide 8 of 9 is one step back, not eight forward
    expect(offsetForIndex(8, 0, STEP, N, true)).toBe(-STEP);
    expect(offsetForIndex(3, 0, STEP, N, true)).toBe(3 * STEP);
    // after many laps it still moves by at most half the loop
    const here = 57 * STEP;
    const to = offsetForIndex(2, here, STEP, N, true);
    expect(Math.abs(to - here)).toBeLessThanOrEqual((N / 2) * STEP);
    expect(indexAt(to, STEP, N, true)).toBe(2);
  });
  it("is absolute on a straight track", () => {
    expect(offsetForIndex(4, 999, STEP, N, false)).toBe(4 * STEP);
    expect(offsetForIndex(40, 0, STEP, N, false)).toBe((N - 1) * STEP);
  });
});

describe("loopCopies", () => {
  it("is 1 when the slides more than cover the stage", () => {
    expect(loopCopies(9, STEP, 1920)).toBe(1);
  });
  it("lays few slides round more than once on a wide stage", () => {
    expect(loopCopies(5, STEP, 2560)).toBe(2);
    expect(loopCopies(3, 300, 2560)).toBeGreaterThanOrEqual(4);
    // and the loop is then always longer than the stage plus margin
    for (const [n, stage] of [[5, 2560], [3, 1920], [6, 3840]] as const) {
      expect(n * loopCopies(n, STEP, stage) * STEP).toBeGreaterThanOrEqual(stage + 3 * STEP);
    }
  });
});

describe("rubberBand", () => {
  it("passes values in range and resists overshoot", () => {
    expect(rubberBand(50, 0, 100)).toBe(50);
    expect(rubberBand(-100, 0, 1000)).toBeCloseTo(-35);
    expect(rubberBand(1100, 0, 1000)).toBeCloseTo(1035);
  });
});

describe("pose", () => {
  it("keeps the active card flat, full size and lit", () => {
    const p = arc(0, 0.55);
    expect(p.rotateY).toBeCloseTo(0);
    expect(p.z).toBeCloseTo(0);
    expect(p.scale).toBe(1);
    expect(p.dim).toBe(0);
  });
  it("curves neighbours gently: ±2 cards are ~0.95 scale before perspective, turned towards the viewer", () => {
    const right = arc(2, 0.55);
    const left = arc(-2, 0.55);
    expect(right.scale).toBeCloseTo(0.9505, 4);
    expect(right.rotateY).toBeLessThan(0);
    expect(left.rotateY).toBeGreaterThan(0);
    expect(right.z).toBeLessThan(0);
    expect(right.dim).toBeCloseTo(0.198, 3);
  });
  it("is flat at depth 0", () => {
    const p = arc(3, 0);
    expect(p.scale).toBe(1);
    expect(p.dim).toBe(0);
    expect(Math.abs(p.rotateY)).toBe(0);
  });
  it("places cards relative to the anchor and hides those far off stage", () => {
    const g = { ...UNMEASURED, measured: true, stage: 1440, card: 400, step: STEP, loopLength: L };
    expect(placement(0, 0, g).visible).toBe(true);
    expect(placement(1, 0, g).d).toBeCloseTo(1);
    expect(placement(4, 0, g).visible).toBe(false);
  });
  it("writes the first paint in CSS variables", () => {
    expect(cssTransformFor(0)).toContain("calc(0 * var(--dc-step)");
    expect(cssTransformFor(-2)).toContain("var(--dc-depth-eff)");
  });
  it("reveals captions only near the anchor", () => {
    expect(reveal(0)).toBe(1);
    expect(reveal(0.6)).toBe(0);
    expect(reveal(0.2)).toBeGreaterThan(0.5);
  });
});
