import { describe, expect, it } from "vitest";
import { isValidTint, normalizeHex, resolveTint, TINTS } from "../tints";

describe("tints", () => {
  it("resolves the presets to their glass colours", () => {
    expect(resolveTint("crimson")).toBe(TINTS.crimson);
    expect(resolveTint("ocean")).toBe(TINTS.ocean);
    expect(resolveTint("violet")).toBe(TINTS.violet);
    expect(resolveTint("graphite")).toBe(TINTS.graphite);
  });

  it("defaults to crimson and treats clear as no tint", () => {
    expect(resolveTint(undefined)).toBe(TINTS.crimson);
    expect(resolveTint("clear")).toBeNull();
  });

  it("accepts a custom hex, short or long, and normalises it", () => {
    expect(resolveTint("#0FA")).toBe("#00ffaa");
    expect(resolveTint("#12AbEf")).toBe("#12abef");
    expect(normalizeHex("  #abc ")).toBe("#aabbcc");
  });

  it("falls back to crimson for anything that is not a colour", () => {
    expect(resolveTint("teal")).toBe(TINTS.crimson);
    expect(resolveTint("#12345")).toBe(TINTS.crimson);
    expect(resolveTint("rgb(1,2,3)")).toBe(TINTS.crimson);
  });

  it("validates tints", () => {
    expect(isValidTint("clear")).toBe(true);
    expect(isValidTint("ocean")).toBe(true);
    expect(isValidTint("#fff")).toBe(true);
    expect(isValidTint("blue")).toBe(false);
  });
});
