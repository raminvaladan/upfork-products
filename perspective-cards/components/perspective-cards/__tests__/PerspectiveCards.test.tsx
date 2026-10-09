// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import PerspectiveCards from "../PerspectiveCards";
import type { PerspectiveCardItem } from "../types";

const TITLES = ["Studio Kit", "Field Notes", "Sequence Lab", "Live Insights", "Signal Board", "Pattern Pack", "Texture Set", "Essentials", "Quick Start", "Form Study"];
const items: PerspectiveCardItem[] = TITLES.map((title, i) => ({
  id: title.toLowerCase().replace(/\s+/g, "-"),
  title,
  alt: `Photo for ${title}`,
  src: `/cards/${i}.webp`,
  width: i % 2 ? 1600 : 1200,
  height: i % 3 ? 1067 : 1500,
  description: `About ${title}`,
}));

let reduced = false;
let stageWidth = 1440;

beforeAll(() => {
  // jsdom has no layout: give the stage and the headline the sizes a 1440 × 880 desktop would.
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    get() {
      return this.classList?.contains("pc-stage") ? stageWidth : 0;
    },
  });
  Object.defineProperty(HTMLElement.prototype, "clientHeight", {
    configurable: true,
    get() {
      return this.classList?.contains("pc-stage") ? 880 : 0;
    },
  });
  const head = (v: number, fallback = 0) => ({
    configurable: true,
    get(this: HTMLElement) {
      return this.classList?.contains("pc-head") ? v : fallback;
    },
  });
  Object.defineProperty(HTMLElement.prototype, "offsetLeft", head(380));
  Object.defineProperty(HTMLElement.prototype, "offsetTop", head(280));
  Object.defineProperty(HTMLElement.prototype, "offsetWidth", head(680));
  Object.defineProperty(HTMLElement.prototype, "offsetHeight", head(320));

  window.matchMedia = ((query: string) => ({
    matches: query.includes("reduced-motion") ? reduced : false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof window.matchMedia;

  class RO {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  class IO {
    constructor(private cb: IntersectionObserverCallback) {}
    observe(target: Element) {
      this.cb([{ isIntersecting: true, intersectionRatio: 1, intersectionRect: { height: 800 }, target } as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver);
    }
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal("ResizeObserver", RO);
  vi.stubGlobal("IntersectionObserver", IO);
});

beforeEach(() => {
  reduced = false;
  stageWidth = 1440;
});

afterEach(() => {
  cleanup();
  document.documentElement.style.overflow = "";
});

const headline = (
  <>
    Everything you need,
    <br />
    <span>in one place.</span>
  </>
);

function cardButton(name: string) {
  return within(screen.getByRole("group", { name: "Gallery" })).getByRole("button", { name });
}

describe("PerspectiveCards", () => {
  it("renders the headline, the section label and one button per card in reading order", () => {
    render(<PerspectiveCards items={items} headline={headline} subheadline="A growing library." headingAs="h1" />);
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.textContent).toBe("Everything you need,in one place.");
    const section = heading.closest("section")!;
    expect(section.getAttribute("aria-labelledby")).toBe(heading.id);
    expect(section.dataset.pcMode).toBe("desktop");
    const buttons = within(screen.getByRole("group", { name: "Gallery" })).getAllByRole("button");
    expect(buttons).toHaveLength(items.length);
    for (const t of TITLES) expect(cardButton(t)).toBeTruthy();
    // Visible captions, not only labels.
    expect(screen.getAllByText("Studio Kit").length).toBeGreaterThan(0);
  });

  it("opens the lightbox, navigates with the keyboard and announces each image", async () => {
    render(<PerspectiveCards items={items} headline={headline} />);
    fireEvent.click(cardButton("Texture Set"));
    const dialog = await screen.findByRole("dialog", { name: "Texture Set" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(document.documentElement.style.overflow).toBe("hidden");
    await waitFor(() => expect(document.activeElement).toBe(screen.getByRole("button", { name: "Close" })));

    fireEvent.keyDown(dialog, { key: "ArrowRight" });
    expect(screen.getByRole("dialog").getAttribute("aria-label")).toBe("Essentials");
    expect(dialog.querySelector("[aria-live]")?.textContent).toBe("Image 8 of 10, Essentials");

    fireEvent.keyDown(dialog, { key: "End" });
    expect(screen.getByRole("dialog").getAttribute("aria-label")).toBe("Form Study");
    fireEvent.keyDown(dialog, { key: "Home" });
    expect(screen.getByRole("dialog").getAttribute("aria-label")).toBe("Studio Kit");
    fireEvent.keyDown(dialog, { key: "ArrowLeft" });
    expect(screen.getByRole("dialog").getAttribute("aria-label")).toBe("Form Study");
  });

  it("closes on Escape and gives focus back to the card it closed on", async () => {
    render(<PerspectiveCards items={items} headline={headline} />);
    fireEvent.click(cardButton("Signal Board"));
    const dialog = await screen.findByRole("dialog");
    fireEvent.keyDown(dialog, { key: "ArrowRight" });
    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull(), { timeout: 4000 });
    await waitFor(() => expect(document.activeElement).toBe(cardButton("Pattern Pack")));
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("keeps Tab inside the lightbox", async () => {
    render(<PerspectiveCards items={items} headline={headline} />);
    fireEvent.click(cardButton("Studio Kit"));
    await screen.findByRole("dialog");
    const close = screen.getByRole("button", { name: "Close" });
    const next = screen.getByRole("button", { name: "Next image" });
    next.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    // The last control wraps to the first.
    const focusable = screen.getByRole("dialog").querySelectorAll("button, a[href]");
    const last = focusable[focusable.length - 1] as HTMLElement;
    last.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(close);
  });

  it("grows the photo out of the card, but only cross-fades under reduced motion", async () => {
    const { unmount } = render(<PerspectiveCards items={items} headline={headline} />);
    fireEvent.click(cardButton("Studio Kit"));
    await screen.findByRole("dialog");
    const morph = document.querySelector<HTMLElement>(".pc-lb-morph")!;
    expect(morph.style.transform).not.toBe("translate3d(0.00px,0.00px,0) scale(1.00000)");
    unmount();

    reduced = true;
    render(<PerspectiveCards items={items} headline={headline} />);
    fireEvent.click(cardButton("Studio Kit"));
    await screen.findByRole("dialog");
    await act(async () => {});
    expect(document.querySelector<HTMLElement>(".pc-lb-morph")!.style.transform).toBe("translate3d(0.00px,0.00px,0) scale(1.00000)");
  });

  it("skips the lightbox when onCardClick returns false", () => {
    const onCardClick = vi.fn(() => false);
    render(<PerspectiveCards items={items} headline={headline} onCardClick={onCardClick} />);
    fireEvent.click(cardButton("Quick Start"));
    expect(onCardClick).toHaveBeenCalledWith(items[8], 8);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("renders links when the lightbox is off and items have an href", () => {
    const linked = items.map((it) => ({ ...it, href: `/library/${it.id}` }));
    render(<PerspectiveCards items={linked} headline={headline} lightbox={false} />);
    const link = within(screen.getByRole("group", { name: "Gallery" })).getByRole("link", { name: "Field Notes" });
    expect(link.getAttribute("href")).toBe("/library/field-notes");
  });

  it("shows phones a strip of every card, each opening the lightbox", async () => {
    stageWidth = 390;
    render(<PerspectiveCards items={items} headline={headline} />);
    // The deck is its own chunk, loaded on phones only.
    const strip = await screen.findByRole("list", { name: "Gallery" });
    expect(within(strip).getAllByRole("listitem")).toHaveLength(items.length);
    fireEvent.click(within(strip).getByRole("button", { name: "Live Insights" }));
    expect(await screen.findByRole("dialog", { name: "Live Insights" })).toBeTruthy();
  });
});
