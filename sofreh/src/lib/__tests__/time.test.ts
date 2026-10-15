import { describe, expect, it } from "vitest";
import { createRng } from "@/lib/rng";
import { iso } from "@/lib/time";

describe("iso", () => {
  it("matches Date#toISOString for any timestamp", () => {
    const rng = createRng(7);
    const samples = [0, 951782400000, 1709251199999, 4102444800000, Date.UTC(2026, 9, 15, 20, 12, 3, 45)];
    for (let i = 0; i < 2000; i++) samples.push(Math.floor(rng.float(0, 4_200_000_000_000)));
    for (const ms of samples) expect(iso(ms)).toBe(new Date(ms).toISOString());
    expect(iso(new Date(1709251199999))).toBe("2024-02-29T23:59:59.999Z");
  });
});
