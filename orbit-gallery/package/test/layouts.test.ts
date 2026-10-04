import { describe, expect, it } from "vitest";
import { arcLayout, arcOffset, arcPitch, arcRingSlots, createTransform, gridLayout, gridShape, lerpTransform, stackLayout } from "../src/layouts";
import { damp, wrapIndex, wrapSigned } from "../src/math";
import type { LayoutParams } from "../src/types";

const params = (over: Partial<LayoutParams> = {}): LayoutParams => ({
  position: 0,
  infinite: true,
  radius: 4.2,
  gap: 0.08,
  cardWidth: 1.6,
  cardHeight: 1,
  viewWidth: 5.04,
  viewHeight: 3.15,
  ...over,
});

describe("wrap helpers", () => {
  it("wrapIndex keeps any integer in [0, n)", () => {
    for (let i = -40; i <= 40; i++) {
      const w = wrapIndex(i, 12);
      expect(w).toBeGreaterThanOrEqual(0);
      expect(w).toBeLessThan(12);
      expect(Math.abs((w - i) % 12)).toBe(0);
    }
  });

  it("wrapSigned centres on zero: [-n/2, n/2)", () => {
    for (let x = -30; x <= 30; x += 0.25) {
      const w = wrapSigned(x, 12);
      expect(w).toBeGreaterThanOrEqual(-6);
      expect(w).toBeLessThan(6);
      expect(Math.abs(((w - x) / 12) % 1)).toBeLessThan(1e-9);
    }
  });

  it("damp is frame-rate independent", () => {
    let a = 0;
    for (let i = 0; i < 60; i++) a = damp(a, 1, 4, 1 / 60);
    let b = 0;
    for (let i = 0; i < 240; i++) b = damp(b, 1, 4, 1 / 240);
    expect(a).toBeCloseTo(b, 10);
    expect(a).toBeCloseTo(1 - Math.exp(-4), 10);
  });
});

describe("arc layout", () => {
  it("puts the active card at the origin, facing the camera", () => {
    const t = arcLayout(3, 12, params({ position: 3 }));
    expect(t.position[0]).toBeCloseTo(0);
    expect(t.position[1]).toBeCloseTo(0);
    expect(t.position[2]).toBeCloseTo(0);
    expect(t.rotation[1]).toBeCloseTo(0);
    expect(t.opacity).toBe(1);
    expect(t.bend).toBe(1);
  });

  it("places neighbours symmetrically, receding round the ring", () => {
    const p = params({ position: 5 });
    const left = arcLayout(4, 12, p);
    const right = arcLayout(6, 12, p);
    expect(left.position[0]).toBeCloseTo(-right.position[0]);
    expect(left.position[2]).toBeCloseTo(right.position[2]);
    expect(right.position[2]).toBeLessThan(0);
    expect(right.rotation[1]).toBeCloseTo(arcPitch(4.2, 1.6, 0.08));
    // every card sits on the circle round the axis at z = -radius
    for (let i = 0; i < 12; i++) {
      const t = arcLayout(i, 12, p);
      expect(Math.hypot(t.position[0], t.position[2] + 4.2)).toBeCloseTo(4.2);
    }
  });

  it("uses the card's arc length plus the gap as its angle", () => {
    expect(arcPitch(4.2, 1.6, 0.08)).toBeCloseTo(1.6 / 4.2 + 0.08);
  });

  it("sizes an endless ring so its seam stays past edge-on", () => {
    const slots = arcRingSlots(4.2, 1.6, 0.08);
    expect(slots).toBe(9);
    const pitch = arcPitch(4.2, 1.6, 0.08);
    // the seam is half the ring away from the front; it must be beyond 90° by a card
    expect((slots / 2) * pitch).toBeGreaterThan(Math.PI / 2 + pitch * 0.9);
  });

  it("wraps offsets on an endless ring and leaves a finite one alone", () => {
    expect(arcOffset(0, 12, { position: 11, infinite: true })).toBeCloseTo(1);
    expect(arcOffset(11, 12, { position: 0, infinite: true })).toBeCloseTo(-1);
    expect(arcOffset(0, 12, { position: 11, infinite: false })).toBeCloseTo(-11);
    expect(arcOffset(2, 4, { position: 0, infinite: true, ring: 12 })).toBeCloseTo(2);
  });

  it("has no seam: a card crossing the wrap point moves continuously", () => {
    // Card 0 of 12, while the position runs through the wrap: its x must change smoothly, never jump.
    let previous = arcLayout(0, 12, params({ position: 5.9 })).position[0];
    for (let pos = 5.9; pos <= 7.1; pos += 0.01) {
      const x = arcLayout(0, 12, params({ position: pos })).position[0];
      // either it moved a little, or it is hidden at the back where it jumps
      const t = arcLayout(0, 12, params({ position: pos }));
      if (t.opacity > 0) expect(Math.abs(x - previous)).toBeLessThan(0.1);
      previous = x;
    }
    // …and at the wrap point (6 cards from the front) it is fully hidden
    expect(arcLayout(0, 12, params({ position: 6 })).opacity).toBe(0);
  });

  it("fades cards turning edge-on and hides them before they face away", () => {
    const p = params({ position: 0, infinite: false });
    const opacities = Array.from({ length: 8 }, (_, i) => arcLayout(i, 30, p).opacity);
    expect(opacities[0]).toBe(1);
    expect(opacities[2]).toBe(1);
    for (let i = 1; i < opacities.length; i++) expect(opacities[i]!).toBeLessThanOrEqual(opacities[i - 1]!);
    expect(opacities[5]).toBe(0);
  });
});

describe("grid layout", () => {
  it("lays 12 cards on a 16:10 view out in four columns of three", () => {
    const shape = gridShape(12, params());
    expect(shape.columns).toBe(4);
    expect(shape.rows).toBe(3);
  });

  it("goes to two columns on a phone", () => {
    const shape = gridShape(12, params({ viewWidth: 2.0, viewHeight: 4.35 }));
    expect(shape.columns).toBe(2);
  });

  it("is centred and fits inside the view", () => {
    const p = params();
    const xs: number[] = [];
    const ys: number[] = [];
    for (let i = 0; i < 12; i++) {
      const t = gridLayout(i, 12, p);
      xs.push(t.position[0]);
      ys.push(t.position[1]);
      expect(t.rotation).toEqual([0, 0, 0]);
      expect(t.bend).toBe(0);
      const halfW = (1.6 * t.scale[0]) / 2;
      expect(Math.abs(t.position[0]) + halfW).toBeLessThanOrEqual(p.viewWidth / 2);
    }
    expect(Math.min(...xs) + Math.max(...xs)).toBeCloseTo(0);
    expect(new Set(ys.map((y) => y.toFixed(4))).size).toBe(3);
  });

  it("centres a partial last row", () => {
    const p = params();
    // 10 items in 4 columns: the last row has 2, centred on x = 0
    const shape = gridShape(10, p);
    const lastRowStart = Math.floor(9 / shape.columns) * shape.columns;
    const xs = [];
    for (let i = lastRowStart; i < 10; i++) xs.push(gridLayout(i, 10, p).position[0]);
    expect(xs.reduce((a, b) => a + b, 0)).toBeCloseTo(0);
  });
});

describe("stack layout", () => {
  it("puts the active card in front and the next ones behind, higher and smaller", () => {
    const p = params({ position: 2, infinite: false });
    const front = stackLayout(2, 12, p);
    const behind = stackLayout(3, 12, p);
    expect(front.position[1]).toBe(0);
    expect(Math.abs(front.position[2])).toBe(0);
    expect(front.position[0]).toBeLessThan(0); // the deck as a whole is centred, so its front card sits left of centre
    expect(behind.position[2]).toBeLessThan(front.position[2]);
    expect(behind.position[1]).toBeGreaterThan(front.position[1]);
    expect(behind.scale[0]).toBeLessThan(front.scale[0]);
  });

  it("deals passed cards off to the left and fades them", () => {
    const p = params({ position: 4, infinite: false });
    const passed = stackLayout(3, 12, p);
    expect(passed.position[0]).toBeLessThan(0);
    expect(passed.opacity).toBeLessThan(0.5);
    expect(stackLayout(1, 12, p).opacity).toBe(0);
  });
});

describe("layout morph", () => {
  it("lerps every field between two layouts", () => {
    const p = params({ position: 0 });
    const a = arcLayout(1, 12, p);
    const b = gridLayout(1, 12, p);
    const mid = lerpTransform(a, b, 0.5, createTransform());
    for (let k = 0; k < 3; k++) {
      expect(mid.position[k]).toBeCloseTo((a.position[k]! + b.position[k]!) / 2);
      expect(mid.scale[k]).toBeCloseTo((a.scale[k]! + b.scale[k]!) / 2);
    }
    expect(mid.bend).toBeCloseTo(0.5);
    expect(lerpTransform(a, b, 0).position).toEqual(a.position);
    expect(lerpTransform(a, b, 1).position).toEqual(b.position);
  });
});
