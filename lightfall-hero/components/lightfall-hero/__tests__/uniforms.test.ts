import { describe, expect, it } from "vitest";
import { blockEnvelope } from "../gl/engine";
import { buildLanes, LANE_TEX_W, laneCounts } from "../gl/lanes";
import { findPalette, PALETTES, resolveLook } from "../gl/palettes";
import { applyLook, createUniforms, MAX_PULSES, PULSE_LIFE, prunePulses, pushPulse } from "../gl/uniforms";

describe("uniform store", () => {
  it("starts with the tuned defaults and no pulses", () => {
    const u = createUniforms();
    expect(u.horizon).toBe(0.57);
    expect(u.colW).toBe(0.34);
    expect(u.pulseCount).toBe(0);
    expect(u.ring).toBeLessThan(0);
    expect(u.pulses).toHaveLength(MAX_PULSES * 4);
  });

  it("keeps at most eight pulses, replacing the oldest", () => {
    const u = createUniforms();
    for (let i = 0; i < MAX_PULSES; i++) pushPulse(u, i, 10 + i, 1, 0);
    expect(u.pulseCount).toBe(MAX_PULSES);
    pushPulse(u, 99, 50, 1, 0);
    expect(u.pulseCount).toBe(MAX_PULSES);
    const starts = Array.from({ length: MAX_PULSES }, (_, i) => u.pulses[i * 4 + 1]);
    expect(starts).not.toContain(10);
    expect(starts).toContain(50);
  });

  it("clamps pulse strength", () => {
    const u = createUniforms();
    pushPulse(u, 0, 0, 9, 0);
    expect(u.pulses[2]).toBe(1.5);
  });

  it("prunes expired pulses and keeps the live ones packed in order", () => {
    const u = createUniforms();
    pushPulse(u, 1, 0, 1, 0);
    pushPulse(u, 2, 1, 1, 0);
    pushPulse(u, 3, 2, 1, 0);
    prunePulses(u, PULSE_LIFE + 0.5);
    expect(u.pulseCount).toBe(2);
    expect(u.pulses[0]).toBe(2);
    expect(u.pulses[4]).toBe(3);
  });

  it("feeds emitted light in dark, ink absorption on paper in light", () => {
    const u = createUniforms();
    const look = resolveLook(findPalette(PALETTES, "ledger"));
    applyLook(u, look, 0);
    expect(u.pal[6]).toBeCloseTo(look.dark.colors[2][0], 5);
    expect(u.light).toBe(0);
    applyLook(u, look, 1);
    expect(u.light).toBe(1);
    expect(Array.from(u.paper)).toEqual(look.light.bg.map((v) => Math.fround(v)));
    for (const v of u.pal) expect(v).toBeGreaterThanOrEqual(0);
    // A blue ink absorbs red more than blue.
    expect(u.pal[9]).toBeGreaterThan(u.pal[11]);
  });
});

describe("block heartbeat", () => {
  it("draws in, flashes at 500 ms, sweeps the ring, relaxes", () => {
    expect(blockEnvelope(-1)).toEqual({ converge: 0, speed: 1, flash: 0, ring: -1 });
    const peak = blockEnvelope(0.5);
    expect(peak.converge).toBeCloseTo(1, 2);
    expect(peak.speed).toBeCloseTo(2.2, 2);
    expect(blockEnvelope(0.45).flash).toBe(0);
    expect(blockEnvelope(0.58).flash).toBe(1);
    expect(blockEnvelope(0.45).ring).toBe(-1);
    expect(blockEnvelope(0.7).ring).toBeGreaterThan(0);
    expect(blockEnvelope(1.4).converge).toBeLessThan(0.05);
    expect(blockEnvelope(2)).toEqual({ converge: 0, speed: 1, flash: 0, ring: -1 });
  });

  it("never pops: the speed changes smoothly", () => {
    let last = blockEnvelope(0).speed;
    for (let t = 0.01; t < 1.6; t += 0.01) {
      const s = blockEnvelope(t).speed;
      expect(Math.abs(s - last)).toBeLessThan(0.06);
      last = s;
    }
  });
});

describe("lanes", () => {
  it("scales with density and thins out on phones", () => {
    const [a, b, c] = laneCounts(0.6, false);
    expect(a + b + c).toBeGreaterThanOrEqual(110);
    expect(a + b + c).toBeLessThanOrEqual(114);
    const phone = laneCounts(0.6, true);
    expect(phone[0] + phone[1] + phone[2]).toBeLessThan(a + b + c);
    expect(laneCounts(0, false).reduce((s, n) => s + n)).toBe(40);
    expect(laneCounts(1, false).reduce((s, n) => s + n)).toBe(160);
  });

  it("bakes positions in order across the column, some empty slots and three finality lanes", () => {
    const counts = laneCounts(0.6, false);
    const data = buildLanes(counts);
    for (let L = 0; L < 3; L++) {
      let last = -2;
      let empty = 0;
      for (let i = 0; i < counts[L]; i++) {
        const v = data[(L * 2 * LANE_TEX_W + i) * 4];
        expect(v).toBeGreaterThanOrEqual(-1.01);
        expect(v).toBeLessThanOrEqual(1.01);
        expect(v).toBeGreaterThan(last - 0.05);
        last = v;
        if (data[(L * 2 * LANE_TEX_W + i) * 4 + 1] === 0) empty++;
      }
      expect(empty).toBeGreaterThan(0);
      expect(empty).toBeLessThan(counts[L] * 0.3);
    }
    let finality = 0;
    for (let i = 0; i < LANE_TEX_W; i++) finality += data[((2 * 2 + 1) * LANE_TEX_W + i) * 4 + 3];
    expect(finality).toBe(3);
    expect(buildLanes(counts)).toEqual(data);
  });
});
