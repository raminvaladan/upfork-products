// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { LightfallHero } from "../LightfallHero";
import type { LightfallHeroProps, MarketTick } from "../types";
import { installDom, media } from "./dom";

beforeAll(installDom);
beforeEach(() => {
  media.reduce = false;
  media.phone = false;
  localStorage.clear();
});
afterEach(cleanup);

const TICKS: MarketTick[] = [{ symbol: "BTC", name: "Bitcoin", price: 98420.5, change24h: 2.41 }];

const props: LightfallHeroProps = {
  headline: (
    <>
      Trade at the speed of <span data-accent>light</span>.
    </>
  ),
  subheadline: "Spot, perps and on-chain swaps on one order book.",
  primaryCta: { label: "Start trading", href: "/start" },
  secondaryCta: { label: "View markets", href: "/markets" },
  stats: [
    { label: "24h volume", value: 4.2, prefix: "$", suffix: "B", decimals: 1 },
    { label: "Markets", value: 480, suffix: "+" },
  ],
  ticker: TICKS,
  palette: "ledger",
};

/** Lets the deferred engine start (two frames and an idle callback) and settle. */
const settle = () => act(() => new Promise((r) => setTimeout(r, 120)));

describe("LightfallHero", () => {
  it("renders an accessible hero: labelled section, h1, links, stats, a decorative canvas", () => {
    const { container } = render(<LightfallHero {...props} />);
    const h1 = screen.getByRole("heading", { level: 1 });
    expect(h1.textContent).toBe("Trade at the speed of light.");
    const section = container.querySelector("section.lf")!;
    expect(section.getAttribute("aria-labelledby")).toBe(h1.id);
    expect(screen.getByRole("link", { name: "Start trading" }).getAttribute("href")).toBe("/start");
    expect(screen.getByRole("link", { name: "View markets" }).getAttribute("href")).toBe("/markets");
    // The final value reserves the width (and is what the server renders); the live copy counts up to it.
    expect(container.querySelector(".lf-stat-ghost")?.textContent).toBe("$4.2B");
    expect(container.querySelector(".lf-canvas")?.getAttribute("aria-hidden")).toBe("true");
    // Each word animates on its own; the accent word stays whole.
    expect(container.querySelectorAll(".lf-word")).toHaveLength(6);
    expect(container.querySelector(".lf-word [data-accent]")?.textContent).toBe("light");
    // Defaults: dark by design, the column right of the copy.
    expect(section.getAttribute("data-lf-theme")).toBe("dark");
    expect(section.getAttribute("data-align")).toBe("left");
  });

  it("falls back to the poster when WebGL2 is unavailable", async () => {
    const { container } = render(<LightfallHero {...props} poster="/p-{palette}-{theme}.webp" />);
    await settle();
    const canvas = container.querySelector(".lf-canvas")!;
    expect(canvas.getAttribute("data-state")).toBe("fallback");
    expect((container.querySelector(".lf-fallback") as HTMLElement).style.backgroundImage).toContain("/p-ledger-dark.webp");
  });

  it("takes the reduced-motion branch: a static ticker, no digit flips", () => {
    media.reduce = true;
    const { container } = render(<LightfallHero {...props} />);
    expect(container.querySelector(".lf-ticker")?.hasAttribute("data-static")).toBe(true);
    expect(screen.queryByRole("button", { name: /pause the ticker/i })).toBeNull();
  });

  it("opens the palette listbox, picks with a click, announces and remembers it", async () => {
    const first = render(<LightfallHero {...props} />);
    const chip = screen.getByRole("button", { name: "Palette: Ledger" });
    expect(chip.getAttribute("aria-haspopup")).toBe("listbox");
    fireEvent.click(chip);
    expect(chip.getAttribute("aria-expanded")).toBe("true");
    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(6);
    expect(options[5].getAttribute("aria-selected")).toBe("true");
    fireEvent.click(screen.getByRole("option", { name: /Orchid/ }));
    expect(chip.getAttribute("aria-expanded")).toBe("false");
    expect(localStorage.getItem("lightfall-palette")).toBe("orchid");
    expect(first.container.querySelector(".lf-picker [aria-live]")?.textContent).toBe("Palette: Orchid");
    first.unmount();

    render(<LightfallHero {...props} />);
    await settle();
    expect(screen.getByRole("button", { name: "Palette: Orchid" })).toBeTruthy();
  });

  it("moves through the listbox with the keyboard and closes on Escape", () => {
    render(<LightfallHero {...props} />);
    const chip = screen.getByRole("button", { name: "Palette: Ledger" });
    fireEvent.keyDown(chip, { key: "ArrowDown" });
    expect(chip.getAttribute("aria-expanded")).toBe("true");
    const list = screen.getByRole("listbox");
    fireEvent.keyDown(list, { key: "Home" });
    fireEvent.keyDown(list, { key: "ArrowDown" });
    fireEvent.keyDown(list, { key: "Enter" });
    expect(screen.getByRole("button", { name: "Palette: Ember" })).toBeTruthy();
    fireEvent.keyDown(chip, { key: "ArrowDown" });
    fireEvent.keyDown(screen.getByRole("listbox"), { key: "Escape" });
    expect(chip.getAttribute("aria-expanded")).toBe("false");
  });

  it("becomes a tap-to-cycle chip on phones", () => {
    media.phone = true;
    render(<LightfallHero {...props} />);
    const chip = screen.getByRole("button", { name: /Palette: Ledger\. Tap for the next one/ });
    expect(chip.hasAttribute("aria-haspopup")).toBe(false);
    fireEvent.click(chip);
    expect(screen.getByRole("button", { name: /Palette: Tidewater/ })).toBeTruthy();
  });

  it("hides the picker when asked and centres everything", () => {
    const { container } = render(<LightfallHero {...props} align="center" showPalettePicker={false} />);
    expect(screen.queryByRole("button", { name: /Palette/ })).toBeNull();
    expect(container.querySelector("section.lf")?.getAttribute("data-align")).toBe("center");
  });
});
