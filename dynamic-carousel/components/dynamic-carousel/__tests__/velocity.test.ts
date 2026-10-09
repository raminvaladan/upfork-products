import { describe, expect, it } from "vitest";
import { createVelocityTracker, projectDistance } from "../engine/velocity";

describe("createVelocityTracker", () => {
  it("measures a steady drag", () => {
    const t = createVelocityTracker();
    for (let i = 0; i <= 10; i++) t.add(i * 16, i * 32); // 2 px/ms
    expect(t.velocity(160)).toBeCloseTo(2, 5);
  });

  it("follows the end of the gesture, not its average", () => {
    const t = createVelocityTracker();
    // slow start, fast finish
    [0, 16, 32, 48].forEach((ms, i) => t.add(ms, i * 4));
    [64, 80, 96].forEach((ms, i) => t.add(ms, 12 + (i + 1) * 64));
    expect(t.velocity(96)).toBeGreaterThan(2.5);
  });

  it("has no velocity when the pointer stopped before release", () => {
    const t = createVelocityTracker();
    for (let i = 0; i <= 5; i++) t.add(i * 16, i * 50);
    expect(t.velocity(80 + 61)).toBe(0);
  });

  it("ignores samples older than the window", () => {
    const t = createVelocityTracker(5, 100, 1000);
    t.add(0, 0);
    t.add(10, 1000); // an old spike
    t.add(200, 1000);
    t.add(216, 1016);
    expect(t.velocity(216)).toBeCloseTo(1, 5);
  });

  it("is zero with fewer than two samples and after reset", () => {
    const t = createVelocityTracker();
    expect(t.velocity(0)).toBe(0);
    t.add(0, 0);
    expect(t.velocity(0)).toBe(0);
    t.add(16, 30);
    t.reset();
    expect(t.velocity(16)).toBe(0);
  });

  it("keeps the sign of the motion", () => {
    const t = createVelocityTracker();
    for (let i = 0; i <= 5; i++) t.add(i * 16, -i * 24);
    expect(t.velocity(80)).toBeCloseTo(-1.5, 5);
  });
});

describe("projectDistance", () => {
  it("carries a flick about 0.28 s of its release speed", () => {
    expect(projectDistance(1)).toBeCloseTo(280, -1);
    expect(projectDistance(-3)).toBeCloseTo(-840, -1);
    expect(projectDistance(0)).toBe(0);
  });
});
