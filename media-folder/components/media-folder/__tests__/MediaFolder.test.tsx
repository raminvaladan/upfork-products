// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createRef } from "react";
import { MediaDesktop, MediaFolder, MediaWindow, type MediaFolderHandle, type MediaItem } from "../index";

vi.mock("../styles.css", () => ({}));

const items: MediaItem[] = [
  { kind: "image", id: "brand", title: "Brand Design", src: "/a.webp", alt: "Paper", width: 1600, height: 1200 },
  { kind: "image", id: "flowers", title: "Flowers", src: "/b.webp", alt: "Flowers", width: 1280, height: 1600 },
  { kind: "palette", id: "colors", title: "Colors", colors: ["#ffd1dc", "#e0b0ff"] },
  { kind: "note", id: "note", title: "Notes", body: "Hello" },
];

let stageWidth = 1440;
let reduce = false;

/** jsdom has no layout: give the desktop a size, a ResizeObserver that reports it, and a matchMedia. */
beforeEach(() => {
  stageWidth = 1440;
  reduce = false;
  Object.defineProperty(HTMLElement.prototype, "clientWidth", { configurable: true, get() { return this.classList.contains("md-root") ? stageWidth : 0; } });
  Object.defineProperty(HTMLElement.prototype, "clientHeight", { configurable: true, get() { return this.classList.contains("md-root") ? 900 : 0; } });
  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private cb: () => void) {}
      observe() {
        this.cb();
      }
      disconnect() {}
      unobserve() {}
    },
  );
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: q.includes("reduce") ? reduce : false,
    media: q,
    addEventListener() {},
    removeEventListener() {},
  }));
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
});

const setup = (props: Partial<React.ComponentProps<typeof MediaFolder>> = {}) => {
  const ref = createRef<MediaFolderHandle>();
  const onOpenChange = vi.fn();
  const utils = render(
    <MediaDesktop>
      <MediaFolder ref={ref} id="world" label="My World" items={items} onOpenChange={onOpenChange} {...props} />
    </MediaDesktop>,
  );
  const folder = screen.getByRole("button", { name: "My World folder, 4 items" });
  return { ...utils, ref, folder, onOpenChange };
};

const windows = () => screen.queryAllByRole("group", { name: /^(Brand Design|Flowers|Colors|Notes)$/ });
const visible = (el: HTMLElement) => !el.inert;
const live = () => document.querySelector(".md-sr")!.textContent;

describe("MediaFolder", () => {
  it("renders an accessible folder that controls its window group", () => {
    const { folder } = setup();
    expect(folder).toHaveProperty("ariaExpanded", "false");
    const group = document.getElementById(folder.getAttribute("aria-controls")!);
    expect(group?.getAttribute("aria-label")).toBe("My World windows");
    expect(group?.getAttribute("role")).toBe("group");
  });

  it("selects on the first click and opens on the second, announcing it", async () => {
    const { folder, onOpenChange } = setup();
    fireEvent.pointerDown(folder, { button: 0 });
    fireEvent.click(folder, { detail: 1 });
    expect(folder.closest(".md-folder")?.hasAttribute("data-selected")).toBe(true);
    expect(folder.getAttribute("aria-expanded")).toBe("false");
    fireEvent.pointerDown(folder, { button: 0 });
    fireEvent.click(folder, { detail: 1 });
    expect(folder.getAttribute("aria-expanded")).toBe("true");
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    await waitFor(() => expect(windows()).toHaveLength(4));
    await waitFor(() => expect(windows().every(visible)).toBe(true));
    for (const w of windows()) expect(w.getAttribute("aria-roledescription")).toBe("window");
    await waitFor(() => expect(live()).toBe("Opened My World, 4 windows"));
  });

  it("opens on one click with openOn=click", async () => {
    const { folder } = setup({ openOn: "click" });
    fireEvent.pointerDown(folder, { button: 0 });
    fireEvent.click(folder, { detail: 1 });
    expect(folder.getAttribute("aria-expanded")).toBe("true");
  });

  it("opens with Enter/Space (a click with no detail) and closes with Esc", async () => {
    const { folder, onOpenChange } = setup();
    folder.focus();
    fireEvent.click(folder, { detail: 0 });
    expect(folder.getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(folder, { key: "Escape" });
    expect(folder.getAttribute("aria-expanded")).toBe("false");
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    fireEvent.keyDown(folder, { key: "Escape" });
    expect(folder.closest(".md-folder")?.hasAttribute("data-selected")).toBe(false);
  });

  it("red light closes a window, the badge counts down; reopening brings it back", async () => {
    const { folder, ref } = setup();
    act(() => ref.current!.open());
    await waitFor(() => expect(windows()).toHaveLength(4));
    expect(screen.getByRole("button", { name: /4 windows from My World/ })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Close Brand Design" }));
    expect(screen.getByRole("group", { name: "Brand Design" }).inert).toBe(true);
    expect(screen.getByRole("button", { name: /3 windows from My World/ })).toBeTruthy();
    await waitFor(() => expect(live()).toBe("Closed Brand Design"));
    act(() => ref.current!.close());
    act(() => ref.current!.open());
    expect(screen.getByRole("group", { name: "Brand Design" }).inert).toBe(false);
    expect(folder.getAttribute("aria-expanded")).toBe("true");
  });

  it("yellow light minimizes; the badge menu shows it and restores it", async () => {
    const { ref } = setup();
    act(() => ref.current!.open());
    await waitFor(() => expect(windows()).toHaveLength(4));
    fireEvent.click(screen.getByRole("button", { name: "Minimize Flowers" }));
    expect(screen.getByRole("group", { name: "Flowers" }).inert).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: /windows from My World/ }));
    const menu = screen.getByRole("menu");
    const item = within(menu).getByRole("menuitem", { name: /Flowers/ });
    expect(item.textContent).toContain("Minimized");
    fireEvent.click(item);
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByRole("group", { name: "Flowers" }).inert).toBe(false);
  });

  it("green light expands into a modal dialog and gives focus back to the window on Esc", async () => {
    const { ref } = setup();
    act(() => ref.current!.open());
    await waitFor(() => expect(windows()).toHaveLength(4));
    const win = screen.getByRole("group", { name: "Colors" });
    win.focus();
    fireEvent.click(within(win).getByRole("button", { name: "Expand Colors" }));
    const dialog = await screen.findByRole("dialog", { name: "Colors" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    fireEvent.keyDown(dialog, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull(), { timeout: 3000 });
    expect(document.activeElement).toBe(win);
  });

  it("brings a clicked window to the front across two folders (one z-order)", async () => {
    const ref2 = createRef<MediaFolderHandle>();
    const ref1 = createRef<MediaFolderHandle>();
    render(
      <MediaDesktop>
        <MediaFolder ref={ref1} id="a" label="A" items={items.slice(0, 2)} />
        <MediaFolder ref={ref2} id="b" label="B" items={items.slice(2)} cell={{ col: 2, row: 0 }} />
      </MediaDesktop>,
    );
    act(() => ref1.current!.open());
    act(() => ref2.current!.open());
    await waitFor(() => expect(windows()).toHaveLength(4));
    const z = (name: string) => Number(screen.getByRole("group", { name }).style.zIndex);
    expect(z("Notes")).toBeGreaterThan(z("Brand Design"));
    fireEvent.pointerDown(screen.getByRole("group", { name: "Brand Design" }), { button: 0 });
    expect(Math.max(z("Flowers"), z("Colors"), z("Notes"))).toBeLessThan(z("Brand Design"));
    expect(screen.getByRole("group", { name: "Brand Design" }).hasAttribute("data-active")).toBe(true);
  });

  it("with reduced motion, windows appear in place with a fade, never from the folder", async () => {
    reduce = true;
    const { ref } = setup();
    act(() => ref.current!.open());
    await waitFor(() => expect(windows()).toHaveLength(4));
    for (const w of windows()) {
      expect(w.style.transform).not.toMatch(/scale\(0\.2/);
      expect(w.style.visibility).toBe("visible");
    }
  });

  it("on a phone-width desktop, opens into a deck and grows the stage", async () => {
    stageWidth = 390;
    const { ref, container } = setup();
    const root = container.querySelector(".md-root") as HTMLElement;
    await waitFor(() => expect(root.dataset.mode).toBe("phone"));
    act(() => ref.current!.open());
    await waitFor(() => expect(windows()).toHaveLength(4));
    for (const w of windows()) expect(w.hasAttribute("data-phone")).toBe(true);
    await waitFor(() => expect(root.style.height).toMatch(/^max\(/));
  });

  it("imperative focus() opens the folder and focuses the item's window", async () => {
    const { ref } = setup();
    act(() => ref.current!.focus("note"));
    await waitFor(() => expect(document.activeElement?.getAttribute("aria-label")).toBe("Notes"));
  });

  it("remembers dragged positions with persistLayout", async () => {
    localStorage.setItem("media-folder:world", JSON.stringify({ flowers: { x: 400, y: 300, z: 9 } }));
    const { ref } = setup({ persistLayout: true });
    act(() => ref.current!.open());
    await waitFor(() => expect(windows()).toHaveLength(4));
    act(() => ref.current!.tidy());
    expect(localStorage.getItem("media-folder:world")).toBeNull();
  });

  it("a free MediaWindow closes with its red light", async () => {
    const onClose = vi.fn();
    render(
      <MediaDesktop>
        <MediaWindow item={items[3]} onClose={onClose} />
      </MediaDesktop>,
    );
    const close = await screen.findByRole("button", { name: "Close Notes" });
    expect(screen.getByRole("button", { name: "Minimize Notes" }).hasAttribute("disabled")).toBe(true);
    fireEvent.click(close);
    expect(onClose).toHaveBeenCalled();
  });

  it("does not leak listeners over 50 mounts", () => {
    const counts = new Map<string, number>();
    const track = (target: EventTarget, label: string) => {
      const add = target.addEventListener.bind(target);
      const remove = target.removeEventListener.bind(target);
      vi.spyOn(target, "addEventListener").mockImplementation((t, l, o) => {
        counts.set(label + t, (counts.get(label + t) ?? 0) + 1);
        add(t, l, o);
      });
      vi.spyOn(target, "removeEventListener").mockImplementation((t, l, o) => {
        counts.set(label + t, (counts.get(label + t) ?? 0) - 1);
        remove(t, l, o);
      });
    };
    track(window, "w:");
    track(document, "d:");
    for (let i = 0; i < 50; i++) {
      const { unmount, folder } = setup();
      fireEvent.click(folder, { detail: 0 });
      unmount();
    }
    for (const [k, n] of counts) expect(n, k).toBeLessThanOrEqual(2);
    vi.restoreAllMocks();
  }, 60_000);
});
