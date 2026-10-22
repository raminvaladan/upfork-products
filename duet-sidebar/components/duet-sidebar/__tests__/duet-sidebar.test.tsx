// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DuetSidebar } from "../duet-sidebar";
import { Compass, Frames, Gear, House, Info, Shorts, SignOut } from "../glyphs";
import type { DuetAccount, DuetItem, DuetSidebarProps } from "../types";

let reduce = false;

beforeAll(() => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("reduce") ? reduce : query.includes("hover") ? true : false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
  class RO {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  (globalThis as unknown as { ResizeObserver: typeof RO }).ResizeObserver = RO;
  window.requestAnimationFrame = (cb: FrameRequestCallback) => window.setTimeout(() => cb(performance.now()), 0) as unknown as number;
  window.cancelAnimationFrame = (id: number) => window.clearTimeout(id);
  window.scrollTo = vi.fn() as unknown as typeof window.scrollTo;
});

beforeEach(() => {
  reduce = false;
  window.localStorage.clear();
});
afterEach(cleanup);

const items: DuetItem[] = [
  { id: "home", label: "Home", icon: House, group: "primary" },
  { id: "explore", label: "Explore", icon: Compass, group: "primary" },
  { id: "shorts", label: "Shorts", icon: Shorts, group: "primary" },
  {
    id: "subscriptions",
    label: "Subscriptions",
    icon: Frames,
    group: "primary",
    dot: true,
    channels: [
      { id: "a", name: "Northbound Kitchen", avatar: "/a.webp", live: true },
      { id: "b", name: "Ada Codes", avatar: "/b.webp", fresh: true },
    ],
  },
  { id: "help", label: "Help & info", icon: Info, group: "secondary", view: "help" },
  { id: "settings", label: "Settings", icon: Gear, group: "secondary", view: "settings" },
  { id: "logout", label: "Log out", icon: SignOut, group: "secondary", action: "logout" },
];

const account: DuetAccount = {
  id: "sami",
  name: "Sami Rowan",
  handle: "@samirowan",
  avatar: "/sami.webp",
  plan: "Premium",
  others: [{ id: "mina", name: "Mina Rowe", avatar: "/mina.webp" }],
};

const flush = () => act(() => new Promise((r) => setTimeout(r, 40)));

function setup(props: Partial<DuetSidebarProps> = {}) {
  return render(<DuetSidebar brand={{ name: "Playtide" }} items={items} account={account} layout="desktop" {...props} />);
}

const dock = () => screen.getByRole("group", { name: "Dock" });
const panel = () => screen.queryByRole("region", { name: "Menu" });
const mark = () => screen.getByRole("button", { name: /^(Open|Close) menu$/ });

async function openPanel() {
  fireEvent.click(mark());
  await flush();
  await flush();
}

describe("DuetSidebar", () => {
  it("drives both slabs from one items array", async () => {
    setup();
    const dockLabels = within(dock())
      .getAllByRole("button")
      .map((b) => b.getAttribute("aria-label")?.split(",")[0]);
    expect(dockLabels).toEqual(items.map((i) => i.label));
    await openPanel();
    const rows = [...panel()!.querySelectorAll(".duet-row .duet-row-label")].map((l) => l.textContent);
    expect(rows).toEqual(items.map((i) => i.label));
  });

  it("marks the active item on both slabs and moves it from either", async () => {
    const onValueChange = vi.fn();
    setup({ onValueChange, closeOnSelect: false });
    await openPanel();
    const dockHome = within(dock()).getByRole("button", { name: "Home" });
    const rowHome = within(panel()!).getByRole("button", { name: "Home" });
    expect(dockHome.getAttribute("aria-current")).toBe("page");
    expect(rowHome.getAttribute("aria-current")).toBe("page");
    fireEvent.click(within(dock()).getByRole("button", { name: "Shorts" }));
    expect(onValueChange).toHaveBeenLastCalledWith("shorts");
    expect(within(panel()!).getByRole("button", { name: "Shorts" }).getAttribute("aria-current")).toBe("page");
    fireEvent.click(within(panel()!).getByRole("button", { name: "Explore" }));
    expect(within(dock()).getByRole("button", { name: "Explore" }).getAttribute("aria-current")).toBe("page");
  });

  it("opens from the mark onto the active row and returns focus to the mark on close", async () => {
    const onOpenChange = vi.fn();
    setup({ onOpenChange });
    expect(mark().getAttribute("aria-expanded")).toBe("false");
    await openPanel();
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(mark().getAttribute("aria-expanded")).toBe("true");
    expect(document.activeElement?.getAttribute("data-duet-id")).toBe("home");
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await flush();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(document.activeElement).toBe(mark());
  });

  it("moves between the slabs with the arrow keys", async () => {
    setup();
    const shorts = within(dock()).getByRole("button", { name: "Shorts" });
    shorts.focus();
    fireEvent.keyDown(shorts, { key: "ArrowDown" });
    expect(document.activeElement?.getAttribute("data-duet-id")).toBe("subscriptions");
    fireEvent.keyDown(document.activeElement!, { key: "ArrowRight" });
    await flush();
    await flush();
    expect(panel()).not.toBeNull();
    expect(document.activeElement?.classList.contains("duet-row")).toBe(true);
    expect(document.activeElement?.getAttribute("data-duet-id")).toBe("subscriptions");
    fireEvent.keyDown(document.activeElement!, { key: "End" });
    expect(document.activeElement?.getAttribute("data-duet-id")).toBe("logout");
    fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" });
    expect(document.activeElement?.classList.contains("duet-tile")).toBe(true);
    expect(document.activeElement?.getAttribute("data-duet-id")).toBe("logout");
  });

  it("goes back from a view on the first Esc and closes on the second", async () => {
    setup({ settings: <p>Settings body</p> });
    await openPanel();
    fireEvent.click(within(panel()!).getByRole("button", { name: "Settings" }));
    await flush();
    expect(screen.getByText("Settings body")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Back to menu" })).toBeTruthy();
    fireEvent.keyDown(document.body, { key: "Escape" });
    await flush();
    await waitFor(() => expect(screen.queryByRole("button", { name: "Back to menu" })).toBeNull());
    expect(panel()).not.toBeNull();
    fireEvent.keyDown(document.body, { key: "Escape" });
    await flush();
    expect(mark().getAttribute("aria-expanded")).toBe("false");
  });

  it("remembers pinned under persistKey", async () => {
    const first = setup({ persistKey: "duet-test" });
    await openPanel();
    fireEvent.click(screen.getByRole("button", { name: "Pin menu" }));
    expect(window.localStorage.getItem("duet-test:pinned")).toBe("1");
    first.unmount();
    setup({ persistKey: "duet-test" });
    await flush();
    expect(panel()).not.toBeNull();
    expect(screen.getByRole("button", { name: "Unpin menu" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("toggles with Ctrl+B, but not while typing in a field", async () => {
    render(
      <>
        <input aria-label="Elsewhere" />
        <DuetSidebar brand={{ name: "Playtide" }} items={items} layout="desktop" />
      </>,
    );
    const field = screen.getByRole("textbox", { name: "Elsewhere" });
    fireEvent.keyDown(field, { key: "b", ctrlKey: true });
    await flush();
    expect(panel()).toBeNull();
    fireEvent.keyDown(document.body, { key: "b", ctrlKey: true });
    await flush();
    expect(panel()).not.toBeNull();
  });

  it("expands Subscriptions with → and collapses it with ←, clearing the dot on both slabs", async () => {
    const onDotSeen = vi.fn();
    setup({ onDotSeen });
    expect(within(dock()).getByRole("button", { name: /^Subscriptions, 2 new/ })).toBeTruthy();
    await openPanel();
    const row = within(panel()!).getByRole("button", { name: /^Subscriptions/ });
    row.focus();
    fireEvent.keyDown(row, { key: "ArrowRight" });
    await flush();
    expect(row.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByText("Northbound Kitchen")).toBeTruthy();
    expect(onDotSeen).toHaveBeenCalledWith("subscriptions");
    expect(within(dock()).getByRole("button", { name: "Subscriptions" })).toBeTruthy();
    fireEvent.keyDown(row, { key: "ArrowDown" });
    expect(document.activeElement?.textContent).toContain("Northbound Kitchen");
    fireEvent.keyDown(document.activeElement!, { key: "ArrowLeft" });
    await flush();
    expect(row.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(row);
  });

  it("switches accounts from the account popover and announces it", async () => {
    const onAccountSwitch = vi.fn();
    setup({ onAccountSwitch });
    fireEvent.click(screen.getByRole("button", { name: /Account: Sami Rowan/ }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "Switch account" }));
    await flush();
    fireEvent.click(within(dialog).getByRole("button", { name: /Mina Rowe/ }));
    expect(onAccountSwitch).toHaveBeenCalledWith("mina");
    await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Switched to Mina Rowe"));
  });

  it("asks before signing out and waits for an async onLogout", async () => {
    let finish = () => {};
    const onLogout = vi.fn(() => new Promise<void>((r) => (finish = r)));
    setup({ onLogout });
    fireEvent.click(within(dock()).getByRole("button", { name: "Log out" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Sign out of Playtide?")).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Sign out" }));
    expect(onLogout).toHaveBeenCalledOnce();
    expect(within(dialog).getByText("Signing out…")).toBeTruthy();
    await act(async () => finish());
    await waitFor(() => expect(within(dialog).getByText("Signed out")).toBeTruthy());
  });

  it("mirrors in RTL: the dock takes the right edge and ← opens the panel", async () => {
    render(
      <div dir="rtl">
        <DuetSidebar brand={{ name: "Playtide" }} items={items} layout="desktop" />
      </div>,
    );
    await flush();
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(nav.getAttribute("dir")).toBe("rtl");
    expect(nav.getAttribute("data-edge")).toBe("right");
    const home = within(dock()).getByRole("button", { name: "Home" });
    home.focus();
    fireEvent.keyDown(home, { key: "ArrowLeft" });
    await flush();
    await flush();
    expect(panel()).not.toBeNull();
  });

  it("still works with reduced motion", async () => {
    reduce = true;
    const onValueChange = vi.fn();
    setup({ onValueChange });
    await openPanel();
    expect(panel()).not.toBeNull();
    fireEvent.click(within(panel()!).getByRole("button", { name: "Shorts" }));
    expect(onValueChange).toHaveBeenCalledWith("shorts");
  });

  it("turns into a bottom dock on a phone", async () => {
    setup({ layout: "mobile" });
    await flush();
    await waitFor(() => expect(screen.getByRole("button", { name: "Open menu" })).toBeTruthy());
    const bar = screen.getByRole("group", { name: "Dock" });
    expect(within(bar).getAllByRole("button").map((b) => b.getAttribute("aria-label")?.split(",")[0])).toEqual([
      "Home",
      "Explore",
      "Shorts",
      "Subscriptions",
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    expect(await screen.findByRole("dialog", { name: "Menu" })).toBeTruthy();
  });
});
