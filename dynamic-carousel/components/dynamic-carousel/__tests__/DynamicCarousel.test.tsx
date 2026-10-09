import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import DynamicCarousel from "../DynamicCarousel";
import type { CarouselSlide } from "../types";

// ---- a browser that jsdom lacks: sizes, observers, media queries, media elements ---------------------------------

let reduce = false;
let hidden = false;

beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "clientWidth", {
    configurable: true,
    get() {
      return (this as HTMLElement).classList.contains("dc-root") ? 1440 : 0;
    },
  });
  const rect = HTMLElement.prototype.getBoundingClientRect;
  HTMLElement.prototype.getBoundingClientRect = function () {
    if (this.classList.contains("dc-sizer")) return { x: 520, y: 0, left: 520, top: 0, width: 400, height: 550, right: 920, bottom: 550, toJSON() {} } as DOMRect;
    return rect.call(this);
  };
  class RO {
    constructor(private cb: ResizeObserverCallback) {}
    observe() {
      this.cb([], this as unknown as ResizeObserver);
    }
    disconnect() {}
    unobserve() {}
  }
  class IO {
    constructor(private cb: IntersectionObserverCallback) {}
    observe() {
      this.cb([{ intersectionRatio: 1, intersectionRect: { height: 700 }, boundingClientRect: { height: 700 }, rootBounds: { height: 900 } } as unknown as IntersectionObserverEntry], this as unknown as IntersectionObserver);
    }
    disconnect() {}
    unobserve() {}
    takeRecords() {
      return [];
    }
  }
  vi.stubGlobal("ResizeObserver", RO);
  vi.stubGlobal("IntersectionObserver", IO);
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: q.includes("reduced-motion") ? reduce : q.includes("pointer: fine"),
    media: q,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    onchange: null,
    dispatchEvent: () => false,
  }));
  Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
  HTMLMediaElement.prototype.play = () => Promise.resolve();
  HTMLMediaElement.prototype.pause = () => {};
  Element.prototype.setPointerCapture = () => {};
  Element.prototype.releasePointerCapture = () => {};
  Element.prototype.hasPointerCapture = () => false;
  document.elementFromPoint = () => null;
});

beforeEach(() => {
  reduce = false;
  hidden = false;
});
afterEach(cleanup);

const slides: CarouselSlide[] = [
  { kind: "image", id: "a", src: "/a.webp", alt: "A portrait", width: 640, height: 880, title: "Night shift", caption: "One streetlight", tag: "Portrait" },
  { kind: "statement", id: "b", bg: "#3B4C7A", fg: "#ffffff", word: "Signal", subtitle: "Hard to forget" },
  { kind: "text", id: "c", bg: "#E8E3DA", fg: "#111111", title: "A Fresh Angle", titleFont: "script", body: "Turn a familiar idea a few degrees." },
  { kind: "stat", id: "d", bg: "#DFC24A", fg: "#111111", value: "48%", label: "faster to first draft", delta: "+12 pts" },
  { kind: "video", id: "e", src: "/e.mp4", poster: "/e.webp", alt: "Ink in water", title: "Ink study" },
  { kind: "custom", id: "f", label: "Custom card", render: () => <div>Anything at all</div> },
  { kind: "image", id: "g", src: "/g.webp", alt: "Stairs", width: 640, height: 880 },
];

function pointer(type: string, init: Record<string, unknown>) {
  const e = new MouseEvent(type, { bubbles: type !== "pointerenter" && type !== "pointerleave", cancelable: true, ...init });
  for (const [k, v] of Object.entries({ pointerId: 1, pointerType: "mouse", isPrimary: true })) Object.defineProperty(e, k, { value: v });
  return e;
}

const setup = (props: Partial<Parameters<typeof DynamicCarousel>[0]> = {}) => {
  const view = render(<DynamicCarousel slides={slides} label="Work" {...props} />);
  const root = view.container.querySelector(".dc-root") as HTMLElement;
  const track = screen.getByRole("region", { name: "Work" });
  return { ...view, root, track };
};

describe("DynamicCarousel", () => {
  it("renders every kind of slide as a labelled group inside a carousel region", () => {
    const { track } = setup();
    expect(track.getAttribute("aria-roledescription")).toBe("carousel");
    const cards = screen.getAllByRole("group", { name: /of 7/ });
    expect(cards).toHaveLength(7);
    expect(cards[0].getAttribute("aria-roledescription")).toBe("slide");
    expect(cards[0].getAttribute("aria-label")).toBe("1 of 7: Night shift");
    expect(screen.getByText("Signal")).toBeTruthy();
    expect(screen.getByText("A Fresh Angle")).toBeTruthy();
    expect(screen.getByText("faster to first draft")).toBeTruthy();
    expect(screen.getByText("Anything at all")).toBeTruthy();
    expect(track.querySelector("video")).toBeTruthy();
    expect(screen.getByAltText("A portrait")).toBeTruthy();
  });

  it("uses a roving tabindex: only the active card is tabbable", () => {
    const { track } = setup({ initialIndex: 2 });
    const tabbable = track.querySelectorAll('[data-dc-slot][tabindex="0"]');
    expect(tabbable).toHaveLength(1);
    expect(tabbable[0].getAttribute("aria-label")).toBe("3 of 7: A Fresh Angle");
    expect(track.tabIndex).toBe(0);
  });

  it("moves with the arrow keys, announces the slide and hands the roving tab stop on", async () => {
    const onChange = vi.fn();
    const { track, container } = setup({ onChange, autoplay: false });
    track.focus();
    fireEvent.keyDown(track, { key: "ArrowRight" });
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(1, slides[1]), { timeout: 8000 });
    const live = container.querySelector('[aria-live="polite"]') as HTMLElement;
    await waitFor(() => expect(live.textContent).toBe("Slide 2 of 7, Signal"), { timeout: 8000 });
    expect(track.querySelector('[data-dc-slot][tabindex="0"]')?.getAttribute("aria-label")).toBe("2 of 7: Signal");
    fireEvent.keyDown(track, { key: "End" });
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith(6, slides[6]), { timeout: 8000 });
  });

  it("moves the cards themselves, in a render that never repeats (a client-only app, UpFork's preview)", async () => {
    const { track } = setup({ autoplay: false });
    const card = track.querySelector('[data-dc-slot="1"]') as HTMLElement;
    // measured: the second card sits one step (400 + 24 px) right of the anchor
    await waitFor(() => expect(card.style.transform).toMatch(/^translate3d\(424px/), { timeout: 8000 });
    track.focus();
    fireEvent.keyDown(track, { key: "ArrowRight" });
    await waitFor(() => expect(card.style.transform).toMatch(/^translate3d\(0px/), { timeout: 8000 });
  });

  it("pauses autoplay on hover and in a hidden tab, and stops it for good after a drag", async () => {
    const { root, track } = setup();
    await waitFor(() => expect(root.getAttribute("data-dc-autoplay")).toBe("playing"));
    act(() => {
      track.dispatchEvent(pointer("pointerenter", { clientX: 700, clientY: 200 }));
    });
    expect(root.getAttribute("data-dc-autoplay")).toBe("paused");
    act(() => {
      track.dispatchEvent(pointer("pointerleave", { clientX: 2000, clientY: 200 }));
    });
    expect(root.getAttribute("data-dc-autoplay")).toBe("playing");
    hidden = true;
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(root.getAttribute("data-dc-autoplay")).toBe("paused");
    hidden = false;
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(root.getAttribute("data-dc-autoplay")).toBe("playing");
    act(() => {
      track.dispatchEvent(pointer("pointerdown", { clientX: 700, clientY: 200, button: 0 }));
      track.dispatchEvent(pointer("pointermove", { clientX: 640, clientY: 200 }));
      track.dispatchEvent(pointer("pointermove", { clientX: 560, clientY: 200 }));
      track.dispatchEvent(pointer("pointerup", { clientX: 560, clientY: 200 }));
    });
    expect(root.getAttribute("data-dc-autoplay")).toBe("stopped");
    // the toggle brings it back
    fireEvent.click(screen.getByRole("button", { name: "Play slideshow" }));
    expect(root.getAttribute("data-dc-autoplay")).toBe("playing");
  });

  it("opens the detail view from the keyboard and gives focus back to the card when it closes", async () => {
    reduce = true; // cross-fades instead of the morph: quick to run here
    const { track } = setup({ autoplay: false });
    track.focus();
    fireEvent.keyDown(track, { key: "Enter" });
    const dialog = await screen.findByRole("dialog");
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(screen.getByRole("heading", { name: "Night shift" })).toBeTruthy();
    await waitFor(() => expect(document.activeElement?.getAttribute("aria-label")).toBe("Close"));
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull(), { timeout: 8000 });
    expect(document.activeElement?.getAttribute("aria-label")).toBe("1 of 7: Night shift");
  });

  it("calls onSlideClick and lets it cancel the detail view", async () => {
    const onSlideClick = vi.fn(() => false as const);
    const { track } = setup({ onSlideClick, autoplay: false });
    track.focus();
    fireEvent.keyDown(track, { key: "Enter" });
    expect(onSlideClick).toHaveBeenCalledWith(slides[0], 0);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("takes the reduced-motion branch: autoplay is off until the viewer presses play", async () => {
    reduce = true;
    const { root } = setup();
    await waitFor(() => expect(root.getAttribute("data-dc-autoplay")).toBe("stopped"));
    expect(screen.getByRole("button", { name: "Play slideshow" })).toBeTruthy();
  });

  it("leaves no listeners behind after mounting and unmounting 50 times", () => {
    const counts = new Map<EventTarget, number>();
    const add = EventTarget.prototype.addEventListener;
    const remove = EventTarget.prototype.removeEventListener;
    const spyAdd = vi.spyOn(EventTarget.prototype, "addEventListener").mockImplementation(function (this: EventTarget, ...args) {
      counts.set(this, (counts.get(this) ?? 0) + 1);
      return add.apply(this, args as Parameters<typeof add>);
    });
    const spyRemove = vi.spyOn(EventTarget.prototype, "removeEventListener").mockImplementation(function (this: EventTarget, ...args) {
      counts.set(this, (counts.get(this) ?? 0) - 1);
      return remove.apply(this, args as Parameters<typeof remove>);
    });
    const net = () => (counts.get(document) ?? 0) + (counts.get(window) ?? 0);
    const once = () => {
      const v = render(<DynamicCarousel slides={slides} />);
      v.unmount();
    };
    once();
    const after1 = net();
    for (let i = 0; i < 49; i++) once();
    const after50 = net();
    spyAdd.mockRestore();
    spyRemove.mockRestore();
    expect(after50 - after1).toBe(0);
  });
});
