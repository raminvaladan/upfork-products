import { describe, expect, it } from "vitest";
import { atlasBytes, chooseTier, deviceClass, FrameStore, loadOrder, nearestIndex } from "./frame-store";
import { angleToU, gazeAngle, gazeToSource, indexToSource, invertMonotone, sourceToIndex } from "./gaze";
import { resolveDraw } from "./renderer";
import { hexToRgb, recolour, scarfMask, scarfMaskImage } from "./scarf";
import { stepSpring } from "./spring";
import type { AtlasInfo, ClipTier, TierInfo } from "./types";

describe("spring", () => {
  const O = { k: 120, maxSpeed: 70, min: 150, max: 229 };

  it("converges on the target without overshoot", () => {
    let s = { x: 150, v: 0 };
    let max = 150;
    for (let i = 0; i < 300; i++) {
      s = stepSpring(s, 200, 1 / 60, O);
      max = Math.max(max, s.x);
    }
    expect(s.x).toBeCloseTo(200, 2);
    expect(max).toBeLessThanOrEqual(200 + 1e-9);
  });

  it("never passes either end, even with speed towards it", () => {
    let s = { x: 225, v: 70 };
    for (let i = 0; i < 120; i++) {
      s = stepSpring(s, 400, 1 / 60, O);
      expect(s.x).toBeLessThanOrEqual(229);
    }
    expect(s.x).toBe(229);
    s = { x: 152, v: -70 };
    for (let i = 0; i < 120; i++) {
      s = stepSpring(s, 0, 1 / 60, O);
      expect(s.x).toBeGreaterThanOrEqual(150);
    }
  });

  it("is speed-limited", () => {
    let s = { x: 150, v: 0 };
    let prev = s.x;
    for (let i = 0; i < 60; i++) {
      s = stepSpring(s, 229, 1 / 60, O);
      expect((s.x - prev) * 60).toBeLessThanOrEqual(70 + 1e-6);
      prev = s.x;
    }
  });

  it("stays stable over a long frame", () => {
    const s = stepSpring({ x: 150, v: 0 }, 229, 0.5, O);
    expect(s.x).toBeGreaterThan(150);
    expect(s.x).toBeLessThanOrEqual(229);
  });
});

describe("gaze mapping", () => {
  const cal = { angleFarLeft: -62, angleAxisEnd: 14 };
  const H = { x: 1000, y: 300 };

  it("measures θ from straight down, negative to the left", () => {
    expect(gazeAngle({ x: 1000, y: 800 }, H)).toBeCloseTo(0);
    expect(gazeAngle({ x: 500, y: 800 }, H)).toBeCloseTo(-45);
    expect(gazeAngle({ x: 1500, y: 800 }, H)).toBeCloseTo(45);
  });

  it("maps the calibrated angles to the ends of the axis and clamps beyond them", () => {
    expect(angleToU(-62, cal)).toBe(0);
    expect(angleToU(14, cal)).toBe(1);
    expect(angleToU(-24, cal)).toBeCloseTo(0.5);
    expect(angleToU(-120, cal)).toBe(0);
    expect(angleToU(80, cal)).toBe(1);
  });

  it("inverts a rising table, middle of a flat run", () => {
    const t = [0, 0.1, 0.3, 0.3, 0.3, 0.8, 1];
    expect(invertMonotone(t, 0)).toBe(0);
    expect(invertMonotone(t, 1)).toBe(6);
    expect(invertMonotone(t, 0.2)).toBeCloseTo(1.5);
    expect(invertMonotone(t, 0.3)).toBe(3);
    expect(invertMonotone(t, 0.55)).toBeCloseTo(4.5);
    expect(invertMonotone(t, -1)).toBe(0);
    expect(invertMonotone(t, 2)).toBe(6);
  });

  it("goes between tier indices and source frames both ways", () => {
    const src = [150, 152, 156, 160];
    expect(indexToSource(src, 1.5)).toBe(154);
    expect(sourceToIndex(src, 154)).toBeCloseTo(1.5);
    expect(sourceToIndex(src, 100)).toBe(0);
    expect(sourceToIndex(src, 300)).toBe(3);
  });

  it("points far left of her at the axis's first frame and down-right at its last", () => {
    const yaw = [0, 0.25, 0.5, 0.75, 1];
    const src = [150, 170, 190, 210, 229];
    expect(gazeToSource({ x: 0, y: 600 }, H, yaw, src, cal)).toBe(150);
    expect(gazeToSource({ x: 1400, y: 900 }, H, yaw, src, cal)).toBe(229);
    const mid = gazeToSource({ x: 1000 - Math.tan((24 * Math.PI) / 180) * 500, y: 800 }, H, yaw, src, cal);
    expect(mid).toBeCloseTo(190, 3);
  });
});

describe("frame store", () => {
  it("chooses the mobile tier for small screens, Save-Data and slow connections", () => {
    expect(chooseTier({ viewportWidth: 1440, devicePixelRatio: 1 })).toBe("desktop");
    expect(chooseTier({ viewportWidth: 1024, devicePixelRatio: 1 })).toBe("mobile");
    expect(chooseTier({ viewportWidth: 600, devicePixelRatio: 2 })).toBe("desktop");
    expect(chooseTier({ viewportWidth: 390, devicePixelRatio: 3 })).toBe("mobile");
    expect(chooseTier({ viewportWidth: 1440, devicePixelRatio: 1, saveData: true })).toBe("mobile");
    expect(chooseTier({ viewportWidth: 1440, devicePixelRatio: 1, effectiveType: "3g" })).toBe("mobile");
    expect(chooseTier({ viewportWidth: 1440, devicePixelRatio: 1, effectiveType: "4g" })).toBe("desktop");
  });

  it("classes devices by memory and cores", () => {
    expect(deviceClass({ deviceMemory: 8, hardwareConcurrency: 8 })).toBe("high");
    expect(deviceClass({ deviceMemory: 8, hardwareConcurrency: 4 })).toBe("mid");
    expect(deviceClass({ deviceMemory: 2, hardwareConcurrency: 8 })).toBe("low");
    expect(deviceClass({})).toBe("mid");
  });

  it("finds the nearest frame, leaning the way she moves", () => {
    const has = (i: number) => i === 2 || i === 6;
    expect(nearestIndex(4, 10, has, 1)).toBe(6);
    expect(nearestIndex(4, 10, has, -1)).toBe(2);
    expect(nearestIndex(2, 10, has)).toBe(2);
    expect(nearestIndex(4, 10, () => false)).toBe(-1);
  });

  /** A tier with `n` frames a clip, 4 frames an atlas, atlases 100×100 (40 KB decoded). */
  function fakeTier(n = 8): TierInfo {
    const clip = (name: string): ClipTier => {
      const atlases: AtlasInfo[] = [];
      const rects: [number, number, number][] = [];
      const order = [0, 4, 7, 2, 6, 1, 3, 5].filter((i) => i < n);
      order.forEach((i, k) => {
        const a = Math.floor(k / 4);
        if (!atlases[a]) atlases[a] = { url: `/${name}-${a}.webp`, width: 100, height: 100, bytes: 1000, level: a };
        rects[i] = [a, (k % 4) * 10, 0];
      });
      return { src: [...Array(n).keys()].map((i) => i + 1), rects, atlases, muzzle: [], head: [] };
    };
    return { scale: 1, frame: { width: 10, height: 10 }, bytes: 0, clips: { lower: clip("lower"), axis: clip("axis"), rise: clip("rise") } };
  }

  it("fetches the coarse atlas of axis, rise and lower first, then pass by pass", () => {
    const order = loadOrder(fakeTier());
    expect(order.slice(0, 3)).toEqual([
      { clip: "axis", index: 0 },
      { clip: "rise", index: 0 },
      { clip: "lower", index: 0 },
    ]);
    expect(order.slice(3).map((r) => r.clip)).toEqual(["axis", "rise", "lower"]);
  });

  async function flush() {
    for (let i = 0; i < 20; i++) await Promise.resolve();
  }

  it("keeps decoded atlases within the budget, releasing the least urgent first, and stands in nearest frames", async () => {
    const tier = fakeTier();
    const released: string[] = [];
    const store = new FrameStore<string>({
      tier,
      budgetBytes: atlasBytes({ width: 100, height: 100 }) * 3,
      fetchBlob: async (url) => new Blob([url]),
      decode: async (blob) => ({ close() {}, width: 100, height: 100, label: await blob.text() }) as unknown as ImageBitmap,
      sink: {
        upload: (b) => (b as unknown as { label: string }).label,
        release: (h) => released.push(h),
      },
    });
    store.setRoute(["axis", "rise"]);
    store.start();
    await flush();
    // Three atlases fit: both of axis and the coarse one of rise; lower is not on the route.
    expect(store.residentBytes).toBe(atlasBytes({ width: 100, height: 100 }) * 3);
    expect(store.has("axis", 0)).toBe(true);
    expect(store.has("axis", 5)).toBe(true);
    expect(store.has("rise", 0)).toBe(true);
    expect(store.has("lower", 0)).toBe(false);
    // rise's fine atlas (frames 6,1,3,5) is not resident: frame 3 is stood in for by the nearest coarse frame,
    // on the side she is moving towards.
    expect(store.frame("rise", 3)?.index).toBe(4);
    // The route changes to lower: rise and axis atlases go, lower's come in.
    store.setRoute(["lower", "axis"]);
    await flush();
    expect(store.has("lower", 0)).toBe(true);
    expect(released.some((h) => h.startsWith("/rise"))).toBe(true);
    expect(store.residentBytes).toBeLessThanOrEqual(atlasBytes({ width: 100, height: 100 }) * 3);
    store.dispose();
  });

  it("blends two exact neighbours, but never with a stand-in", async () => {
    const tier = fakeTier();
    const store = new FrameStore<string>({
      tier,
      budgetBytes: 1e9,
      fetchBlob: async (url) => new Blob([url]),
      decode: async (blob) => ({ close() {}, label: await blob.text() }) as unknown as ImageBitmap,
      sink: { upload: (b) => (b as unknown as { label: string }).label, release: () => {} },
    });
    store.start();
    await flush();
    // 0.4 of the way: in the crossfade (0.25–0.75), smoothstep of 0.3 = 0.216.
    const both = resolveDraw(store, tier, { a: { clip: "axis", s: 3.4 }, mix: 0 });
    expect(both.layers.map((l) => l.id)).toEqual(["axis:2", "axis:3"]);
    expect(both.mix).toBeCloseTo(0.216, 3);
    // Near a frame it is drawn alone.
    const alone = resolveDraw(store, tier, { a: { clip: "axis", s: 3.15 }, mix: 0 });
    expect(alone.layers.map((l) => l.id)).toEqual(["axis:2"]);
    store.dispose();
  });
});

describe("scarf recolour", () => {
  const rgb = (r: number, g: number, b: number) => [r / 255, g / 255, b / 255] as const;
  // Colours measured on the frames (HSV in the comments).
  const scarf = [rgb(222, 166, 30), rgb(200, 140, 20), rgb(245, 215, 90)]; // 33° .86 .85; 33° .9 .78; 40° .63 .96
  const iris = [rgb(110, 62, 27), rgb(96, 58, 25), rgb(84, 46, 18)]; // 24–27°, s .75, v .3–.43
  const fur = [rgb(122, 58, 20), rgb(160, 92, 66), rgb(140, 70, 30)];
  const muzzle = [rgb(236, 176, 170), rgb(225, 150, 140)];
  // Horns and belly measured on the frames: hue 24–32°, saturation up to 0.55.
  const fromHsv = (h: number, s: number, v: number) => {
    const c = v * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const [r, g] = h < 60 ? [c, x] : [x, c];
    return [r + v - c, g + v - c, v - c] as const;
  };
  const horn = [rgb(226, 214, 190), fromHsv(28, 0.55, 0.8), fromHsv(32, 0.35, 0.75), fromHsv(24, 0.5, 0.7), fromHsv(28, 0.25, 0.9)];
  const facePatch = [rgb(176, 112, 70)];

  it("masks the knit", () => {
    for (const c of scarf) expect(scarfMask(...c)).toBeGreaterThan(0.9);
  });

  it("takes in the knit's blended edge next to scarf, but not cream, fur or a lone pale pixel", () => {
    // One row: scarf, pale knit edge (hue 42°, s 0.4), cream belly; and far away a lone pale rim pixel.
    const px = [scarf[0], fromHsv(42, 0.4, 0.98), rgb(240, 226, 206), rgb(122, 58, 20), rgb(0, 0, 0), rgb(0, 0, 0), fromHsv(42, 0.4, 0.98)];
    const img = new Uint8Array(px.length * 4);
    px.forEach((c, i) => img.set([Math.round(c[0] * 255), Math.round(c[1] * 255), Math.round(c[2] * 255), 255], i * 4));
    const m = scarfMaskImage(img, px.length, 1);
    expect(m[0]).toBeGreaterThan(0.9);
    expect(m[1]).toBeGreaterThan(0.85);
    expect(m[2]).toBeLessThan(0.05);
    expect(m[3]).toBeLessThan(0.05);
    // Alone it only grazes the soft floor (0.07), far from the 0.9 it gets beside the knit.
    expect(m[6]).toBeLessThan(0.1);
  });

  it("leaves the eyes, fur, muzzle, horns and face patches alone", () => {
    for (const c of [...iris, ...fur, ...muzzle, ...horn, ...facePatch]) expect(scarfMask(...c)).toBeLessThan(0.05);
  });

  it("keeps the knit's shading: darker in, darker out", () => {
    const target = hexToRgb("#7A1F22");
    const lit = recolour(rgb(245, 200, 60), target, 0.55);
    const shade = recolour(rgb(180, 120, 15), target, 0.55);
    expect(lit[0]).toBeGreaterThan(shade[0]);
    expect(recolour(rgb(245, 200, 60), target, 0.55, 0)).toEqual([245 / 255, 200 / 255, 60 / 255]);
  });
});

describe("spring with a top acceleration", () => {
  it("starts gently, keeps to the top speed, brakes in time and lands without overshooting", () => {
    const o = { k: 120, maxSpeed: 70, maxAccel: 420, min: 150, max: 301 };
    let st = { x: 150, v: 0 };
    const xs: number[] = [];
    for (let i = 0; i < 300; i++) {
      const prev = st.v;
      st = stepSpring(st, 290, 1 / 60, o);
      expect(Math.abs(st.v - prev)).toBeLessThanOrEqual(420 / 60 + 1e-6);
      expect(Math.abs(st.v)).toBeLessThanOrEqual(70 + 1e-6);
      xs.push(st.x);
    }
    expect(xs[0] - 150).toBeLessThan(0.2);
    expect(Math.max(...xs)).toBeLessThanOrEqual(290);
    expect(xs[xs.length - 1]).toBeCloseTo(290, 3);
  });

  it("slows to a lower top speed ahead by braking, not by a sudden drop", () => {
    const o = { k: 120, maxSpeed: (x: number) => (x < 200 ? 70 : 30), maxAccel: 420, min: 0, max: 400 };
    let st = { x: 0, v: 0 };
    for (let i = 0; i < 400; i++) {
      const prev = st.v;
      st = stepSpring(st, 390, 1 / 60, o);
      expect(prev - st.v).toBeLessThanOrEqual(420 / 60 + 1e-6);
    }
  });
});
