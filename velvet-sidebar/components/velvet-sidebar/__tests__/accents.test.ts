import { describe, expect, it } from "vitest";
import { ACCENT_PRESETS, accentVars, contrast, parseHex, resolveAccent } from "../accents";

describe("accents", () => {
  it("parses short and long hex", () => {
    expect(parseHex("#fff")).toEqual([255, 255, 255]);
    expect(parseHex("E00616")).toEqual([224, 6, 22]);
    expect(parseHex("nope")).toBeNull();
  });

  it("keeps white on the bar only where it reads at 4.5:1", () => {
    for (const key of Object.keys(ACCENT_PRESETS)) {
      const a = resolveAccent(key);
      const ratio = contrast(parseHex(a.base)!, parseHex(a.ink)!);
      expect(ratio, key).toBeGreaterThanOrEqual(4.5);
    }
    expect(resolveAccent("crimson").ink).toBe("#FFFFFF");
    expect(resolveAccent("violet").ink).toBe("#FFFFFF");
    expect(resolveAccent("ice").ink).toBe("#0b0b0d");
    expect(resolveAccent("emerald").ink).toBe("#0b0b0d");
  });

  it("derives a gradient from any hex", () => {
    const a = resolveAccent("#3366ff");
    expect(a.base).toBe("#3366FF");
    expect(a.hi).not.toBe(a.base);
    expect(a.lo).not.toBe(a.base);
    expect(a.rgb).toBe("51 102 255");
  });

  it("falls back to crimson on a bad colour", () => {
    expect(resolveAccent("not-a-colour").base).toBe("#E00616");
  });

  it("exposes CSS variables", () => {
    expect(accentVars("ember")["--vs-accent"]).toBe("#CC4708");
  });
});
