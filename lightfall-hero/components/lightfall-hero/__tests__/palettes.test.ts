import { describe, expect, it } from "vitest";
import {
  deriveInks,
  findPalette,
  hexToLinear,
  linearToHex,
  linearToOklab,
  lookCss,
  mixLook,
  mixOklab,
  oklabToLinear,
  PALETTES,
  resolveLook,
  type Vec3,
} from "../gl/palettes";

const rand = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

describe("OKLab", () => {
  it("round-trips linear sRGB", () => {
    const r = rand(11);
    for (let i = 0; i < 500; i++) {
      const c: Vec3 = [r(), r(), r()];
      const back = oklabToLinear(linearToOklab(c));
      for (let k = 0; k < 3; k++) expect(back[k]).toBeCloseTo(c[k], 5);
    }
  });

  it("round-trips hex through linear", () => {
    for (const p of PALETTES) for (const hex of p.colors) expect(linearToHex(hexToLinear(hex))).toBe(hex.toLowerCase());
  });

  it("mixes with exact endpoints", () => {
    const a = hexToLinear("#1e3a8a");
    const b = hexToLinear("#f59e0b");
    expect(mixOklab(a, b, 0)).toEqual(a);
    expect(mixOklab(a, b, 1)).toEqual(b);
  });

  it("mixes monotonically in lightness", () => {
    for (const p of PALETTES) {
      const a = hexToLinear(p.colors[0]);
      const b = hexToLinear(p.colors[3]);
      let last = -Infinity;
      for (let t = 0; t <= 1.0001; t += 0.05) {
        const L = linearToOklab(mixOklab(a, b, t))[0];
        expect(L).toBeGreaterThanOrEqual(last - 1e-9);
        last = L;
      }
    }
  });

  it("passes no muddy grey on the way from blue to orange (chroma stays up)", () => {
    const a = hexToLinear("#1557ff");
    const b = hexToLinear("#ff6a1f");
    const [, ma, mb] = linearToOklab(mixOklab(a, b, 0.5));
    expect(Math.hypot(ma, mb)).toBeGreaterThan(0.05);
  });
});

describe("palettes", () => {
  it("ships six palettes with four stops each, dark → bright", () => {
    expect(PALETTES.map((p) => p.id)).toEqual(["tidewater", "ember", "aurora", "orchid", "glacier", "ledger"]);
    for (const p of PALETTES) {
      expect(p.colors).toHaveLength(4);
      const L = p.colors.map((c) => linearToOklab(hexToLinear(c))[0]);
      expect(L[0]).toBeLessThan(L[1]);
      expect(L[0]).toBeLessThan(L[3]);
    }
  });

  it("Ledger is the near-monochrome exchange palette with one amber order in ~40", () => {
    const l = findPalette(PALETTES, "ledger");
    expect(l.colors).toEqual(["#0a0f1a", "#1e3a8a", "#60a5fa", "#ffffff"]);
    expect(l.accent).toBe("#f59e0b");
    expect(resolveLook(l).accentShare).toBeCloseTo(1 / 40, 3);
  });

  it("falls back to Tidewater for an unknown id, and takes a custom palette as is", () => {
    expect(findPalette(PALETTES, "nope").id).toBe("tidewater");
    const custom = { id: "x", name: "X", colors: ["#000000", "#222222", "#444444", "#ffffff"] as [string, string, string, string] };
    expect(findPalette(PALETTES, custom)).toBe(custom);
  });

  it("derives light-theme inks: in gamut, heads deepest, hue borrowed for a white stop", () => {
    for (const p of PALETTES) {
      const inks = deriveInks(p.colors.map(hexToLinear));
      const L = inks.map((c) => linearToOklab(c)[0]);
      for (let i = 1; i < 4; i++) expect(L[i]).toBeLessThan(L[i - 1]);
      for (const c of inks)
        for (const v of c) {
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(1);
        }
    }
    const [, a, b] = linearToOklab(deriveInks(findPalette(PALETTES, "ledger").colors.map(hexToLinear))[3]);
    expect(Math.hypot(a, b)).toBeGreaterThan(0.04);
  });

  it("crossfades whole looks and exposes them as CSS colours for either theme", () => {
    const a = resolveLook(findPalette(PALETTES, "ledger"));
    const b = resolveLook(findPalette(PALETTES, "ember"));
    expect(mixLook(a, b, 0).dark.colors[2]).toEqual(a.dark.colors[2]);
    const css = lookCss(mixLook(a, b, 1), 0);
    expect(css.c[2]).toBe("#ff8a1e");
    expect(lookCss(a, 1).bg).not.toBe(lookCss(a, 0).bg);
    expect(css.c.every((c) => /^#[0-9a-f]{6}$/.test(c))).toBe(true);
  });
});
