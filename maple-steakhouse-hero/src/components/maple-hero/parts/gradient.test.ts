import { describe, expect, it } from "vitest";
import { heroSettings } from "../hero-settings";
import { hexToOklab, railColours, railGradient } from "./gradient";

describe("probe rail gradient", () => {
  const colours = heroSettings.doneness.map((d) => d.rail);
  const L = railColours(colours).map((c) => hexToOklab(c)[0]);

  it("puts the six doneness colours exactly under the six detents", () => {
    const cs = railColours(colours, 51);
    for (let i = 0; i < 6; i++) expect(cs[i * 10].toLowerCase()).toBe(colours[i].toLowerCase());
    expect(railGradient(colours)).toMatch(/^linear-gradient\(90deg, /);
  });

  it("has no plateaus: lightness never stalls for three steps outside the one turning point", () => {
    const turn = L.indexOf(Math.max(...L));
    let flat = 0;
    for (let i = 1; i < L.length; i++) {
      if (Math.abs(i - turn) <= 2) {
        flat = 0;
        continue;
      }
      flat = Math.abs(L[i] - L[i - 1]) < 0.002 ? flat + 1 : 0;
      expect(flat).toBeLessThan(3);
    }
  });

  it("has no bands: no step is a visible jump", () => {
    for (let i = 1; i < L.length; i++) expect(Math.abs(L[i] - L[i - 1])).toBeLessThan(0.03);
  });
});
