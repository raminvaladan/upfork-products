import { describe, expect, it, vi } from "vitest";
import { FrameStore, chooseSet, coarseCount, frameBudget, isSparse, loadOrder, nearestIndex, pinPlan, windowIndices } from "./frame-store";
import type { StageManifest } from "./manifest";

describe("loadOrder", () => {
  it("goes coarse to fine and covers every frame once", () => {
    const order = loadOrder(90);
    expect(order.slice(0, 13)).toEqual([0, 8, 16, 24, 32, 40, 48, 56, 64, 72, 80, 88, 89]);
    expect(order.slice(13, 18)).toEqual([4, 12, 20, 28, 36]);
    expect(new Set(order).size).toBe(90);
    expect(order).toHaveLength(90);
  });

  it("starts with the frames asked for first", () => {
    const order = loadOrder(90, { first: [31] });
    expect(order[0]).toBe(31);
    expect(order.filter((i) => i === 31)).toHaveLength(1);
    expect(coarseCount(90, { first: [31] })).toBe(14);
  });

  it("skips odd frames when sparse, but keeps the last one", () => {
    const order = loadOrder(90, { sparse: true });
    expect(order.every((i) => i % 2 === 0 || i === 89)).toBe(true);
    expect(order).toHaveLength(46);
  });
});

describe("nearestIndex", () => {
  const has = (i: number) => [0, 8, 16].includes(i);

  it("returns the exact frame when it is there", () => {
    expect(nearestIndex(8, 90, has)).toBe(8);
  });

  it("finds the closest decoded frame, preferring the way we move", () => {
    expect(nearestIndex(6, 90, has)).toBe(8);
    expect(nearestIndex(4, 90, has, 1)).toBe(8);
    expect(nearestIndex(4, 90, has, -1)).toBe(0);
    expect(nearestIndex(60, 90, has)).toBe(16);
    expect(nearestIndex(-3, 90, has)).toBe(0);
  });

  it("returns -1 when nothing is decoded", () => {
    expect(nearestIndex(10, 90, () => false)).toBe(-1);
  });
});

describe("windowIndices", () => {
  it("leans two to one towards the motion", () => {
    expect(windowIndices(40, 90, 7, 1)).toEqual([40, 41, 42, 39, 43, 44, 38]);
    expect(windowIndices(40, 90, 4, -1)).toEqual([40, 39, 38, 41]);
  });

  it("fills from the other side at the ends", () => {
    const w = windowIndices(89, 90, 6, 1);
    expect(w).toHaveLength(6);
    expect(Math.min(...w)).toBe(84);
  });
});

describe("pinPlan", () => {
  it("pins every frame when they all fit", () => {
    expect(pinPlan(90, 90)).toEqual({ step: 1, pinned: Array.from({ length: 90 }, (_, i) => i) });
  });

  it("pins every second frame when that still leaves a window", () => {
    const plan = pinPlan(90, 61);
    expect(plan.step).toBe(2);
    expect(plan.pinned).toHaveLength(46);
    expect(plan.pinned.at(-1)).toBe(89);
  });

  it("falls back to sparser anchors on small budgets", () => {
    expect(pinPlan(90, 40).step).toBe(4);
    expect(pinPlan(90, 26).step).toBe(8);
    expect(pinPlan(90, 16).pinned.length).toBeLessThanOrEqual(8);
  });
});

describe("frameBudget", () => {
  const budgetsMB = { high: 420, mid: 260, low: 140 };
  const desktop = 1181 * 900 * 4;
  it("scales with the device's memory", () => {
    expect(frameBudget({ count: 90, frameBytes: desktop, deviceMemory: 8, budgetsMB })).toBe(90);
    expect(frameBudget({ count: 90, frameBytes: desktop, deviceMemory: 4, budgetsMB })).toBe(64);
    expect(frameBudget({ count: 90, frameBytes: desktop, deviceMemory: 2, budgetsMB })).toBe(34);
    expect(frameBudget({ count: 90, frameBytes: 590 * 450 * 4, deviceMemory: 2, budgetsMB })).toBe(90);
  });
});

describe("chooseSet", () => {
  it("picks by screen size, density and connection", () => {
    expect(chooseSet({ viewportWidth: 1440, devicePixelRatio: 1 })).toBe("desktop");
    expect(chooseSet({ viewportWidth: 1000, devicePixelRatio: 1 })).toBe("mobile");
    expect(chooseSet({ viewportWidth: 412, devicePixelRatio: 2.6 })).toBe("mobile");
    expect(chooseSet({ viewportWidth: 600, devicePixelRatio: 2 })).toBe("desktop");
    expect(chooseSet({ viewportWidth: 1440, devicePixelRatio: 2, saveData: true })).toBe("mobile");
    expect(chooseSet({ viewportWidth: 1440, devicePixelRatio: 2, effectiveType: "3g" })).toBe("mobile");
    expect(isSparse({ viewportWidth: 1440, devicePixelRatio: 2, effectiveType: "2g" })).toBe(true);
    expect(isSparse({ viewportWidth: 1440, devicePixelRatio: 2, effectiveType: "4g" })).toBe(false);
  });
});

describe("FrameStore", () => {
  const manifest = {
    count: 90,
    sets: {
      desktop: { path: "/d/", width: 1600, quality: 71, crop: { width: 10, height: 10 }, bytes: 0 },
      mobile: { path: "/m/", width: 800, quality: 67, crop: { width: 5, height: 5 }, bytes: 0 },
    },
    plates: { path: "/plates.webp", cols: 10, rows: 9, tileWidth: 16, tileHeight: 9, gutter: 1, width: 0, height: 0, bytes: 0 },
  } as unknown as StageManifest;

  type Fake = { url: string; close: () => void };

  const setup = (lruSize = 24) => {
    const live = new Set<Fake>();
    const store = new FrameStore<Fake>({
      manifest,
      set: "mobile",
      lruSize,
      first: [31],
      fetchBlob: async (url) => new Blob([url]),
      decode: async (blob) => {
        const url = await blob.text();
        const bitmap: Fake = { url, close: vi.fn(() => void live.delete(bitmap)) };
        live.add(bitmap);
        return bitmap;
      },
    });
    return { store, live };
  };

  const settle = async () => {
    for (let i = 0; i < 400; i++) await new Promise((r) => setImmediate(r));
  };

  it("fetches everything, signals ready, and never holds more than its budget", async () => {
    const { store, live } = setup(24);
    const ready = vi.fn();
    store.on("ready", ready);
    store.start();
    await settle();
    expect(ready).toHaveBeenCalledTimes(1);
    expect(store.progress).toBe(1);
    expect(store.plates).not.toBeNull();
    // 24 frames plus the plate sheet.
    expect(live.size).toBeLessThanOrEqual(25);
    expect(store.getDrawable(31)?.index).toBe(31);
  });

  it("follows the focus and stands in with the nearest frame", async () => {
    const { store } = setup(16);
    store.start();
    await settle();
    store.setFocus(70, 1);
    expect(store.getDrawable(70)?.index).toBeGreaterThanOrEqual(0);
    await settle();
    expect(store.has(70)).toBe(true);
    expect(store.has(71)).toBe(true);
  });

  it("closes every bitmap on dispose", async () => {
    const { store, live } = setup();
    store.start();
    await settle();
    expect(live.size).toBeGreaterThan(0);
    store.dispose();
    expect(live.size).toBe(0);
    expect(store.getDrawable(10)).toBeNull();
  });
});
