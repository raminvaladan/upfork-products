import { describe, expect, it } from "vitest";
import {
  GazeController,
  buildTable,
  mapY,
  nodKeyframes,
  resolveTarget,
  springStep,
  type GazeMotion,
} from "./gaze-controller";

const motion: GazeMotion = {
  stiffness: 140,
  idleAfterMs: 4000,
  patrolPeriodMs: 7000,
  patrolAmplitude: 0.3,
  nodDepth: 0.18,
  nodMs: 650,
  tiltRange: 0.1,
};

describe("mapY", () => {
  const table = buildTable({ height: 900, eyeY: 345, neutral: 36, count: 90 });

  it("passes through the calibration points", () => {
    expect(mapY(table, 0)).toBe(0);
    expect(mapY(table, 345)).toBe(36);
    expect(mapY(table, 900)).toBe(89);
  });

  it("interpolates linearly between them", () => {
    expect(mapY(table, 172.5)).toBeCloseTo(18);
    expect(mapY(table, 345 + (900 - 345) / 2)).toBeCloseTo(36 + 53 / 2);
  });

  it("clamps outside the hero", () => {
    expect(mapY(table, -200)).toBe(0);
    expect(mapY(table, 5000)).toBe(89);
  });

  it("keeps the eye line inside the hero", () => {
    const t = buildTable({ height: 900, eyeY: -40, neutral: 36, count: 90 });
    expect(t[1].y).toBeGreaterThan(0);
    expect(mapY(t, 0)).toBe(0);
  });
});

describe("springStep", () => {
  const run = (x: number, v: number, target: number, steps = 600, dt = 1 / 60) => {
    let s = { x, v };
    let max = -Infinity;
    let min = Infinity;
    for (let i = 0; i < steps; i++) {
      s = springStep(s, target, 140, dt, 0, 89);
      max = Math.max(max, s.x);
      min = Math.min(min, s.x);
    }
    return { s, max, min };
  };

  it("converges on the target", () => {
    const { s } = run(0, 0, 60);
    expect(s.x).toBeCloseTo(60, 3);
    expect(Math.abs(s.v)).toBeLessThan(1e-3);
  });

  it("does not overshoot from rest (critically damped)", () => {
    expect(run(0, 0, 60).max).toBeLessThanOrEqual(60 + 1e-9);
    expect(run(80, 0, 10).min).toBeGreaterThanOrEqual(10 - 1e-9);
  });

  it("never passes the first or the last frame", () => {
    const fast = run(80, 900, 89);
    expect(fast.max).toBeLessThanOrEqual(89);
    expect(fast.s.x).toBeCloseTo(89, 3);
    const back = run(5, -900, 0);
    expect(back.min).toBeGreaterThanOrEqual(0);
  });

  it("is stable for long frames", () => {
    const { s } = run(0, 0, 50, 20, 0.5);
    expect(s.x).toBeCloseTo(50, 2);
  });
});

describe("resolveTarget", () => {
  const base = { script: null, target: null, pointer: null, scroll: null, hold: null, idle: false, patrol: 36 };

  it("orders the sources", () => {
    expect(resolveTarget({ ...base, script: 1, target: 2, pointer: 3, scroll: 4 }).source).toBe("script");
    expect(resolveTarget({ ...base, target: 2, pointer: 3, scroll: 4 }).source).toBe("target");
    expect(resolveTarget({ ...base, pointer: 3, scroll: 4 }).source).toBe("pointer");
    expect(resolveTarget({ ...base, scroll: 4 })).toEqual({ source: "scroll", frame: 4 });
    expect(resolveTarget(base)).toEqual({ source: "patrol", frame: 36 });
  });

  it("holds the last position until idle, then patrols", () => {
    expect(resolveTarget({ ...base, hold: 70 })).toEqual({ source: "hold", frame: 70 });
    expect(resolveTarget({ ...base, hold: 70, idle: true }).source).toBe("patrol");
  });

  it("patrols when idle, unless an element holds attention", () => {
    expect(resolveTarget({ ...base, pointer: 3, idle: true }).source).toBe("patrol");
    expect(resolveTarget({ ...base, scroll: 4, idle: true }).source).toBe("patrol");
    expect(resolveTarget({ ...base, target: 2, pointer: 3, idle: true }).source).toBe("target");
  });
});

describe("nodKeyframes", () => {
  const nod = (from: number, direction: "up-to-down" | "down-to-up") =>
    nodKeyframes({ from, count: 90, depth: 0.18, ms: 650, direction });

  it("goes down, a little past the start, then back", () => {
    const k = nod(40, "up-to-down");
    expect(k.map((x) => x.at)).toEqual([0, 273, 468]);
    expect(k[0].frame).toBeCloseTo(40 + 0.18 * 89);
    expect(k[1].frame).toBeCloseTo(40 - 0.04 * 89);
    expect(k[2].frame).toBe(40);
  });

  it("goes the other way when the frames run down-to-up", () => {
    const k = nod(40, "down-to-up");
    expect(k[0].frame).toBeCloseTo(40 - 0.18 * 89);
    expect(k[1].frame).toBeCloseTo(40 + 0.04 * 89);
    expect(k[2].frame).toBe(40);
  });

  it("makes room for its full depth near the end of the range", () => {
    const k = nod(86, "up-to-down");
    expect(k[0].frame).toBeCloseTo(89);
    expect(k[0].frame - k[1].frame).toBeCloseTo(0.22 * 89);
    expect(k[2].frame).toBe(86);
    const r = nod(2, "down-to-up");
    expect(r[0].frame).toBeCloseTo(0);
  });
});

describe("GazeController", () => {
  const make = (mode: "pointer" | "touch" = "pointer") => {
    let t = 0;
    const c = new GazeController({
      count: 90,
      neutral: 36,
      start: 31,
      direction: "up-to-down",
      motion,
      mode,
      onUpdate: () => {},
      now: () => t,
      requestFrame: () => 1,
      cancelFrame: () => {},
    });
    c.setGeometry({ heroTop: 0, heroHeight: 900, viewportHeight: 900, eyeY: 345 });
    const advance = (ms: number) => {
      const end = t + ms;
      while (t < end) {
        t += 16;
        c.step(t);
      }
    };
    return { c, advance };
  };

  it("follows the pointer", () => {
    const { c, advance } = make();
    c.setPointer(900);
    advance(1500);
    expect(c.position).toBeCloseTo(89, 1);
    expect(c.source).toBe("pointer");
  });

  it("looks at a gaze target over the pointer, and lets go", () => {
    const { c, advance } = make();
    c.setPointer(900);
    c.setTarget("search", 0);
    advance(1500);
    expect(c.position).toBeCloseTo(0, 1);
    c.clearTarget("search");
    advance(1500);
    expect(c.position).toBeCloseTo(89, 1);
  });

  it("keeps looking where the pointer left", () => {
    const { c, advance } = make();
    c.setPointer(900);
    advance(1200);
    c.setPointer(null);
    advance(1500);
    expect(c.source).toBe("hold");
    expect(c.position).toBeCloseTo(89, 1);
  });

  it("patrols round the neutral frame after a quiet spell", () => {
    const { c, advance } = make();
    c.setPointer(900);
    advance(4200);
    expect(c.source).toBe("patrol");
    const seen: number[] = [];
    for (let i = 0; i < 60; i++) {
      advance(120);
      seen.push(c.position);
    }
    expect(Math.max(...seen)).toBeGreaterThan(50);
    expect(Math.min(...seen)).toBeLessThan(22);
  });

  it("nods and comes back to where it was", async () => {
    const { c, advance } = make();
    c.setTarget("card", 345);
    advance(1500);
    const before = c.position;
    let peak = before;
    const done = c.nod();
    for (let i = 0; i < 40; i++) {
      advance(16);
      peak = Math.max(peak, c.position);
    }
    expect(peak).toBeGreaterThan(before + 8);
    advance(1500);
    await done;
    expect(c.position).toBeCloseTo(before, 1);
  });

  it("maps scrolling on touch layouts, with tilt on top", () => {
    const { c, advance } = make("touch");
    c.setGeometry({ heroTop: 0, heroHeight: 1800, viewportHeight: 900, eyeY: 345 });
    c.setScroll(900);
    advance(1500);
    expect(c.position).toBeCloseTo(89, 1);
    c.setScroll(0);
    c.setTilt(1);
    advance(1500);
    expect(c.position).toBeCloseTo(36 + 8.9, 1);
  });
});
