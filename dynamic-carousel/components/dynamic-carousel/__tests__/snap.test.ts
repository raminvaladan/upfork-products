import { describe, expect, it } from "vitest";
import { FLICK_SPEED, nearest, snapTarget } from "../engine/snap";

const step = 424;
const base = { step, count: 9, loop: true };

describe("snapTarget", () => {
  it("lands exactly on a card boundary", () => {
    for (const offset of [13, 199, 250, 611, -333, 4040]) {
      const t = snapTarget({ ...base, offset, startOffset: 0, velocity: 0 });
      expect(t % step === 0 || Object.is(t % step, -0)).toBe(true);
    }
  });

  it("stays on the card for a slow, short placement", () => {
    expect(snapTarget({ ...base, offset: 100, startOffset: 0, velocity: 0.05 })).toBe(0);
  });

  it("moves one card for a quick short flick that would otherwise round back", () => {
    expect(snapTarget({ ...base, offset: 40, startOffset: 0, velocity: FLICK_SPEED + 0.2 })).toBe(step);
    expect(snapTarget({ ...base, offset: -40, startOffset: 0, velocity: -(FLICK_SPEED + 0.2) })).toBe(-step);
  });

  it("does not move against the drag when the hand reversed at the end", () => {
    expect(snapTarget({ ...base, offset: 40, startOffset: 0, velocity: -(FLICK_SPEED + 0.2) })).toBe(0);
  });

  it("carries fast flicks across several cards", () => {
    // 4 px/ms projects ~1100 px: two to three cards
    const t = snapTarget({ ...base, offset: 200, startOffset: 0, velocity: 4 });
    expect(t / step).toBeGreaterThanOrEqual(2);
    expect(t / step).toBeLessThanOrEqual(4);
  });

  it("never skips more than half the slides in one flick", () => {
    expect(snapTarget({ ...base, offset: 400, startOffset: 0, velocity: 60 })).toBe(4 * step);
    expect(snapTarget({ ...base, offset: -400, startOffset: 0, velocity: -60 })).toBe(-4 * step);
    expect(snapTarget({ ...base, count: 30, offset: 0, startOffset: 0, velocity: 200 })).toBe(15 * step);
  });

  it("counts the cap from where the gesture began, not from where it was released", () => {
    const start = 10 * step;
    expect(snapTarget({ ...base, offset: start + 3 * step, startOffset: start, velocity: 50 })).toBe(start + 4 * step);
  });

  it("clamps to the ends of a straight track", () => {
    expect(snapTarget({ ...base, loop: false, offset: -300, startOffset: 0, velocity: -5 })).toBe(0);
    expect(snapTarget({ ...base, loop: false, offset: 8 * step + 200, startOffset: 8 * step, velocity: 5 })).toBe(8 * step);
  });
});

describe("nearest", () => {
  it("snaps to the closest card, leaning with the motion", () => {
    expect(nearest(200, step, 9, true)).toBe(0);
    expect(nearest(220, step, 9, true)).toBe(step);
    expect(nearest(150, step, 9, true, 80)).toBe(step);
    expect(nearest(-5000, step, 9, false)).toBe(0);
  });
});
