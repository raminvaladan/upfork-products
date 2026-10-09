// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createMockTickerStream } from "../adapters/mockTickerStream";
import { FlipText } from "../FlipText";
import { StatCounter } from "../StatCounter";
import { formatChange, formatPrice, MarketTicker } from "../MarketTicker";
import type { MarketTick } from "../types";
import { installDom } from "./dom";

beforeAll(installDom);
afterEach(cleanup);

const ticks = (btc: number): MarketTick[] => [
  { symbol: "BTC", name: "Bitcoin", price: btc, change24h: 2.41 },
  { symbol: "ETH", name: "Ether", price: 3412.8, change24h: -1.2 },
];

describe("FlipText", () => {
  it("flips only the characters that changed, compared from the right", () => {
    const { container, rerender } = render(<FlipText value="98,420.50" />);
    expect(container.querySelectorAll(".lf-ch-new")).toHaveLength(0);
    rerender(<FlipText value="98,421.10" />);
    const flipped = Array.from(container.querySelectorAll(".lf-ch-new")).map((e) => e.textContent);
    expect(flipped).toEqual(["1", "1"]);
    expect(container.querySelector(".lf-sr")?.textContent).toBe("98,421.10");
  });

  it("handles a longer value (99.98 → 100.02) and no animation when asked", () => {
    const { container, rerender } = render(<FlipText value="99.98" animate={false} />);
    rerender(<FlipText value="100.02" animate={false} />);
    expect(container.querySelectorAll(".lf-ch-new")).toHaveLength(0);
    expect(container.querySelector(".lf-flip-chars")?.textContent).toBe("100.02");
  });
});

describe("MarketTicker", () => {
  it("formats prices by size and changes with a sign", () => {
    expect(formatPrice(98420.5)).toBe("98,420.50");
    expect(formatPrice(7.2145)).toBe("7.215");
    expect(formatPrice(0.61423)).toBe("0.6142");
    expect(formatChange(2.4)).toBe("+2.40%");
    expect(formatChange(-1.37)).toBe("−1.37%");
  });

  it("hides the moving copy and gives screen readers a quiet summary", () => {
    const { container } = render(<MarketTicker source={ticks(98420.5)} />);
    expect(container.querySelector(".lf-ticker-viewport")?.getAttribute("aria-hidden")).toBe("true");
    const summary = screen.getByRole("list", { name: "Market summary" });
    expect(summary.getAttribute("aria-live")).toBe("off");
    expect(summary.textContent).toContain("Bitcoin: 98,420.50, +2.41% in 24 hours");
    // Two copies for a seamless loop.
    expect(container.querySelectorAll(".lf-ticker-list")).toHaveLength(2);
  });

  it("pauses with its own button (and says so)", () => {
    const { container } = render(<MarketTicker source={ticks(1)} />);
    const button = screen.getByRole("button", { name: "Pause the ticker" });
    fireEvent.click(button);
    expect(container.querySelector(".lf-ticker")?.hasAttribute("data-paused")).toBe(true);
    expect(screen.getByRole("button", { name: "Play the ticker" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("reports price moves (the hero turns them into pulses) and flips only changed digits", () => {
    const onMove = vi.fn();
    const { container, rerender } = render(<MarketTicker source={ticks(100)} onMove={onMove} />);
    rerender(<MarketTicker source={ticks(101)} onMove={onMove} />);
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove.mock.calls[0][0]).toBe("BTC");
    expect(onMove.mock.calls[0][1]).toBeCloseTo(1, 5);
    const flashes = container.querySelectorAll(".lf-tick-flash[data-dir='up']");
    expect(flashes.length).toBe(2); // the item in both copies of the loop
  });

  it("goes static under reduced motion: no loop copy, no pause button", () => {
    const { container } = render(<MarketTicker source={ticks(1)} animate={false} />);
    expect(container.querySelectorAll(".lf-ticker-list")).toHaveLength(1);
    expect(container.querySelector(".lf-ticker")?.hasAttribute("data-static")).toBe(true);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("reads a stream: first snapshot at once, then updates", async () => {
    vi.useFakeTimers();
    const stream = createMockTickerStream({ minMs: 100, maxMs: 100 });
    render(<MarketTicker source={stream} />);
    const summary = screen.getByRole("list", { name: "Market summary" });
    expect(summary.children).toHaveLength(14);
    const before = summary.textContent;
    for (let i = 0; i < 20 && summary.textContent === before; i++) await act(async () => void vi.advanceTimersByTime(120));
    expect(summary.textContent).not.toBe(before);
    vi.useRealTimers();
  });
});

describe("StatCounter", () => {
  it("counts up from zero and never shows a negative number, even when a frame's timestamp is early", async () => {
    const raf = window.requestAnimationFrame;
    const seen: string[] = [];
    window.requestAnimationFrame = ((cb: FrameRequestCallback) =>
      window.setTimeout(() => cb(performance.now() - 40), 4)) as typeof window.requestAnimationFrame;
    const { container } = render(<StatCounter stat={{ label: "Uptime", value: 99.99, suffix: "%", decimals: 2 }} delay={0} />);
    const live = container.querySelector(".lf-stat-live")!;
    for (let i = 0; i < 40; i++) {
      await act(() => new Promise((r) => setTimeout(r, 8)));
      seen.push(live.textContent ?? "");
    }
    window.requestAnimationFrame = raf;
    expect(seen.some((t) => t.includes("-"))).toBe(false);
    expect(seen[0]).toBe("0.00%");
    expect(container.querySelector(".lf-stat-ghost")?.textContent).toBe("99.99%");
  });
});
