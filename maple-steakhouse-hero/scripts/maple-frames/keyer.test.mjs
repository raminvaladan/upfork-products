import { describe, expect, it } from "vitest";
import {
  components,
  decontaminate,
  distanceMap,
  ellipseCoverage,
  enclosedHoles,
  findRim,
  floodFromBorder,
  floorShadow,
  keyFrame,
  medianBorder,
  removeSpecks,
  temporalAlpha,
} from "./keyer.mjs";
import { coarseToFine, equalMotionPick, forceInclude, gridFor, monotoneYaw, passLevel, planAtlases, smoothMedian } from "./plan.mjs";

const BG = [200, 194, 185];

/** A w×h RGB image filled with the background, with `paint(x, y)` returning a colour or null. */
function image(w, h, paint = () => null) {
  const rgb = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const c = paint(x, y) ?? BG;
      rgb.set(c, (y * w + x) * 3);
    }
  }
  return rgb;
}

describe("keyer: background and flood fill", () => {
  it("takes the per-channel median of the border strips", () => {
    const rgb = image(40, 30, (x, y) => (x === 0 && y < 3 ? [0, 0, 0] : null));
    expect(medianBorder(rgb, 40, 30, 4)).toEqual(BG);
  });

  it("floods from the border only through passable pixels", () => {
    // A ring of subject with background inside: the flood must not reach the inside.
    const w = 20;
    const h = 20;
    const rgb = image(w, h, (x, y) => (x >= 5 && x <= 14 && y >= 5 && y <= 14 && !(x >= 8 && x <= 11 && y >= 8 && y <= 11) ? [120, 50, 20] : null));
    const d = distanceMap(rgb, w, h, BG);
    const passable = new Uint8Array(w * h).map((_, p) => (d[p] < 22 ? 1 : 0));
    const reached = floodFromBorder(passable, w, h);
    expect(reached[0]).toBe(1);
    expect(reached[9 * w + 9]).toBe(0); // inside the ring
    expect(reached[6 * w + 6]).toBe(0); // the ring itself
  });

  it("keys a cream face that is close to the background but not connected to the border", () => {
    // Chestnut body with a cream patch (d = 12) in the middle: a plain threshold would eat it, the flood keeps it.
    const w = 30;
    const h = 30;
    const rgb = image(w, h, (x, y) => {
      if (x >= 10 && x <= 19 && y >= 10 && y <= 19) return [212, 200, 190];
      if (x >= 5 && x <= 24 && y >= 5 && y <= 24) return [130, 55, 20];
      return null;
    });
    const k = keyFrame(rgb, w, h, BG, { holeArea: 250 });
    expect(k.alpha[15 * w + 15]).toBe(1);
    expect(k.alpha[0]).toBe(0);
  });

  it("finds enclosed background holes larger than the minimum area", () => {
    const w = 40;
    const h = 40;
    const rgb = image(w, h, (x, y) => {
      const inBody = x >= 4 && x <= 35 && y >= 4 && y <= 35;
      const bigHole = x >= 8 && x <= 22 && y >= 8 && y <= 22; // 225 px
      const smallHole = x >= 28 && x <= 30 && y >= 28 && y <= 30; // 9 px
      if (inBody && !bigHole && !smallHole) return [120, 50, 20];
      return null;
    });
    const d = distanceMap(rgb, w, h, BG);
    const passable = new Uint8Array(w * h).map((_, p) => (d[p] < 22 ? 1 : 0));
    const reached = floodFromBorder(passable, w, h);
    const holes = enclosedHoles(d, w, h, { thr: 10, minArea: 100, grow: 0, reached });
    expect(holes[15 * w + 15]).toBe(1);
    expect(holes[29 * w + 29]).toBe(0);
  });

  it("labels components with their area and border contact", () => {
    const w = 6;
    const h = 4;
    const mask = new Uint8Array(w * h);
    mask[0] = 1;
    mask[1] = 1;
    mask[2 * w + 3] = 1;
    const { labels, areas, border } = components(mask, w, h);
    expect(areas[labels[0]]).toBe(2);
    expect(border[labels[0]]).toBe(true);
    expect(areas[labels[2 * w + 3]]).toBe(1);
    expect(border[labels[2 * w + 3]]).toBe(false);
  });
});

describe("keyer: floor shadow", () => {
  it("removes a darker background-coloured shadow under the subject, keeps the dark hoof and its grey sheen", () => {
    const w = 40;
    const h = 60;
    const rgb = image(w, h, (x, y) => {
      if (x >= 15 && x <= 24 && y >= 5 && y <= 50) {
        // A grey highlight on the hoof: background-coloured, but enclosed by the dark hoof.
        if (y >= 46 && y <= 47 && x >= 19 && x <= 20) return [150, 146, 139];
        return y >= 44 ? [60, 52, 48] : [130, 55, 20];
      }
      // The contact shadow under and round the hoof: 70% of the background, fading out softly to the sides.
      const dx = Math.max(0, 10 - x, x - 29);
      if (y >= 51 && y <= 54 && dx < 8) return BG.map((v) => Math.round(v * (0.7 + 0.3 * (dx / 8))));
      return null;
    });
    const k = keyFrame(rgb, w, h, BG, { holeArea: 4, speck: 2 });
    expect(k.alpha[52 * w + 12]).toBe(0); // shadow beside the hoof
    expect(k.alpha[52 * w + 20]).toBe(0); // shadow under it
    expect(k.alpha[46 * w + 19]).toBe(1); // the sheen inside the hoof stays
    expect(k.alpha[40 * w + 20]).toBe(1); // the leg
  });

  it("keeps a hoof's outer toe as light a grey as the shadow: it has a hard outline, a shadow fades", () => {
    const w = 40;
    const h = 60;
    const shade = (f) => BG.map((v) => Math.round(v * f));
    const rgb = image(w, h, (x, y) => {
      if (x >= 15 && x <= 24 && y >= 5 && y <= 50) return y >= 44 ? [60, 52, 48] : [130, 55, 20];
      // The outer toe beside the hoof: shadow-coloured (60% of the background), hard-edged.
      if (x >= 11 && x <= 14 && y >= 45 && y <= 50) return shade(0.6);
      const dx = Math.max(0, 10 - x, x - 29);
      if (y >= 51 && y <= 54 && dx < 8) return shade(0.75 + 0.25 * (dx / 8));
      return null;
    });
    const k = keyFrame(rgb, w, h, BG, { holeArea: 4, speck: 2 });
    expect(k.alpha[47 * w + 12]).toBe(1); // the toe stays
    expect(k.alpha[53 * w + 12]).toBe(0); // the shadow under it goes
  });

  it("only works in the floor zone", () => {
    const w = 20;
    const h = 40;
    const bgMask = new Uint8Array(w * h).fill(1);
    for (let y = 5; y <= 35; y++) for (let x = 8; x <= 11; x++) bgMask[y * w + x] = 0;
    const rgb = image(w, h, (x, y) => (bgMask[y * w + x] ? null : BG.map((v) => Math.round(v * 0.8))));
    const { mask, from } = floorShadow(rgb, w, h, BG, bgMask, { zone: 0.9 });
    expect(from).toBe(32);
    expect(mask[10 * w + 9]).toBe(0);
  });
});

describe("keyer: alpha clean-up and colour", () => {
  it("removes islands smaller than the minimum area", () => {
    const w = 10;
    const h = 10;
    const a = new Float32Array(w * h);
    a[0] = 1; // a 1 px island
    for (let y = 4; y < 8; y++) for (let x = 4; x < 8; x++) a[y * w + x] = 1;
    const out = removeSpecks(a, w, h, 5);
    expect(out[0]).toBe(0);
    expect(out[5 * w + 5]).toBe(1);
  });

  it("removes the background from half-covered pixels and fills transparent ones from the subject", () => {
    const w = 12;
    const h = 1;
    const fur = [120, 50, 20];
    const rgb = new Uint8Array(w * 3);
    const alpha = new Float32Array(w);
    for (let x = 0; x < w; x++) {
      const a = x < 5 ? 1 : x === 5 ? 0.5 : 0;
      alpha[x] = a;
      for (let c = 0; c < 3; c++) rgb[x * 3 + c] = Math.round(fur[c] * a + BG[c] * (1 - a));
    }
    const fg = decontaminate(rgb, alpha, w, h, BG, { rimAllowance: 255 });
    // The half pixel comes back to the fur colour (leaning on the fur inside it), not grey.
    expect(Math.abs(fg[5 * 3] - fur[0])).toBeLessThan(6);
    expect(Math.abs(fg[5 * 3 + 1] - fur[1])).toBeLessThan(6);
    // A transparent pixel gets a fur colour, never the background or black.
    expect(fg[9 * 3]).toBeGreaterThan(100);
    expect(fg[9 * 3 + 2]).toBeLessThan(40);
  });

  it("does not let an edge pixel glow brighter than the fur inside it (the baked rim)", () => {
    const w = 12;
    const h = 1;
    const rgb = new Uint8Array(w * 3);
    const alpha = new Float32Array(w);
    for (let x = 0; x < w; x++) {
      alpha[x] = x < 6 ? 1 : x === 6 ? 0.4 : 0;
      rgb.set(x < 6 ? [120, 50, 20] : x === 6 ? [235, 200, 180] : BG, x * 3);
    }
    const fg = decontaminate(rgb, alpha, w, h, BG, { rimAllowance: 36 });
    expect(fg[6 * 3]).toBeLessThanOrEqual(120 + 36);
  });

  it("takes the temporal median only where the pixel holds still", () => {
    const w = 2;
    const h = 1;
    const rgb = new Uint8Array([100, 100, 100, 100, 100, 100]);
    const moved = new Uint8Array([100, 100, 100, 180, 180, 180]);
    const prev = { alpha: new Float32Array([0.2, 0.2]) };
    const cur = { alpha: new Float32Array([0.8, 0.8]) };
    const next = { alpha: new Float32Array([0.3, 0.3]) };
    const out = temporalAlpha(prev, cur, next, rgb, rgb, moved, w, h);
    expect(out[0]).toBeCloseTo(0.3);
    expect(out[1]).toBeCloseTo(0.8);
  });
});

describe("keyer: plates", () => {
  // A plate seen at 45°: its gold rim an ellipse 3 px wide, porcelain inside, a yellow sauce on it, and a bone
  // (gold-ish too) reaching out past the rim on the right.
  const w = 200;
  const h = 140;
  const rim = { cx: 98.5, cy: 70.5, rx: 80, ry: 54 };
  const r = (x, y) => Math.hypot((x + 0.5 - rim.cx) / rim.rx, (y + 0.5 - rim.cy) / rim.ry);
  const rgb = image(w, h, (x, y) => {
    const e = r(x, y);
    if (Math.hypot(x - 105, y - 82) < 14) return [236, 206, 120]; // sauce
    if (y >= 60 && y <= 66 && x >= 150 && x <= 196) return [200, 168, 110]; // bone
    if (e <= 1 && e >= 1 - 3 / rim.rx) return [196, 160, 80];
    return e < 1 ? [242, 238, 231] : null;
  });

  it("finds the rim's outer edge as an ellipse, past a sauce and a bone that are gold too", () => {
    const found = findRim(rgb, w, h);
    expect(found).not.toBeNull();
    expect(found.inliers).toBeGreaterThan(0.6);
    const cover = ellipseCoverage(w, h, found.ellipse, 0);
    for (let a = 0; a < 2 * Math.PI; a += Math.PI / 12) {
      const at = (k) => cover[Math.floor(rim.cy + Math.sin(a) * rim.ry * k) * w + Math.floor(rim.cx + Math.cos(a) * rim.rx * k)];
      expect(at(0.95)).toBe(1);
      expect(at(1.05)).toBe(0);
    }
  });

  it("finds nothing without a gold rim", () => {
    expect(findRim(image(w, h, (x, y) => (r(x, y) < 1 ? [242, 238, 231] : null)), w, h)).toBeNull();
  });
});

describe("plan: thinning, order and atlases", () => {
  it("picks frames by equal motion, keeping both ends", () => {
    // Motion bunched at the start: picks crowd there too.
    const cum = [0, 5, 9, 12, 13, 13.5, 14, 14.5, 15];
    const picks = equalMotionPick(cum, 4);
    expect(picks[0]).toBe(0);
    expect(picks[picks.length - 1]).toBe(8);
    expect(picks.length).toBe(4);
    expect(picks[1]).toBeLessThanOrEqual(2);
  });

  it("returns every frame when asked for at least as many", () => {
    expect(equalMotionPick([0, 1, 2], 5)).toEqual([0, 1, 2]);
  });

  it("forces a frame in by replacing the nearest pick", () => {
    expect(forceInclude([0, 4, 8, 12], 6)).toEqual([0, 6, 8, 12]);
    expect(forceInclude([0, 4, 8], 0)).toEqual([0, 4, 8]);
  });

  it("orders frames coarse to fine and packs the coarse pass first", () => {
    expect(passLevel(0, 20)).toBe(0);
    expect(passLevel(19, 20)).toBe(0);
    expect(passLevel(4, 20)).toBe(1);
    expect(passLevel(2, 20)).toBe(2);
    expect(passLevel(3, 20)).toBe(3);
    expect(coarseToFine(10).slice(0, 3)).toEqual([0, 8, 9]);
    const atlases = planAtlases(80, 12);
    expect(atlases[0].frames).toEqual(expect.arrayContaining([0, 8, 16, 72, 79]));
    expect(atlases.flatMap((a) => a.frames).sort((a, b) => a - b)).toEqual([...Array(80).keys()]);
  });

  it("fits the atlas grid within the size limit", () => {
    const g = gridFor(12, 470, 718, 2, 4096);
    expect(g.cols * g.rows).toBeGreaterThanOrEqual(12);
    expect(g.width).toBeLessThanOrEqual(4096);
    expect(g.height).toBeLessThanOrEqual(4096);
  });

  it("makes the yaw table rise from 0 to 1 even when the measure wobbles", () => {
    const yaw = monotoneYaw([560, 562, 561, 600, 650, 648, 663]);
    expect(yaw[0]).toBe(0);
    expect(yaw[yaw.length - 1]).toBe(1);
    for (let i = 1; i < yaw.length; i++) expect(yaw[i]).toBeGreaterThanOrEqual(yaw[i - 1]);
  });

  it("smooths with a running median that skips gaps", () => {
    expect(smoothMedian([1, 100, 3, null, 5], 3)).toEqual([50.5, 3, 51.5, 4, 5]);
  });
});
