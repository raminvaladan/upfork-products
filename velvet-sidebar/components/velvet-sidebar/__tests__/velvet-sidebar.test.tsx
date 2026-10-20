// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { House, LogOut, Play, Tv } from "lucide-react";
import * as React from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { VelvetSidebar } from "../velvet-sidebar";
import type { VelvetSection } from "../types";

beforeAll(() => {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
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
});

afterEach(cleanup);

const sections: VelvetSection[] = [
  {
    id: "menu",
    label: "Menu",
    items: [
      { id: "home", label: "Home", icon: House },
      { id: "continue", label: "Continue watching", icon: Play, chip: true, badge: 3 },
      { id: "series", label: "Series", icon: Tv },
    ],
  },
  { id: "general", label: "General", items: [{ id: "logout", label: "Log out", icon: LogOut, action: "logout" }] },
];

function setup(props: Partial<React.ComponentProps<typeof VelvetSidebar>> = {}) {
  return render(<VelvetSidebar brand={{ name: "Kinora" }} sections={sections} search={{ titles: ["Glass Harbor"] }} {...props} />);
}

describe("VelvetSidebar", () => {
  it("marks the active row and changes it on click", () => {
    const onValueChange = vi.fn();
    setup({ onValueChange });
    const home = screen.getByRole("button", { name: /^Home/ });
    expect(home.getAttribute("aria-current")).toBe("page");
    fireEvent.click(screen.getByRole("button", { name: /^Series/ }));
    expect(onValueChange).toHaveBeenCalledWith("series");
    expect(screen.getByRole("button", { name: /^Series/ }).getAttribute("aria-current")).toBe("page");
  });

  it("groups rows under labelled lists and reads badges as text", () => {
    setup();
    expect(screen.getByRole("list", { name: "Menu" })).toBeTruthy();
    expect(screen.getByText("Continue watching, 3 new")).toBeTruthy();
  });

  it("is one tab stop: arrows, Home and End move focus", () => {
    setup();
    const home = screen.getByRole("button", { name: /^Home/ });
    expect(home.tabIndex).toBe(0);
    expect(screen.getByRole("button", { name: /^Series/ }).tabIndex).toBe(-1);
    home.focus();
    fireEvent.keyDown(home, { key: "ArrowDown" });
    expect(document.activeElement?.getAttribute("data-row-id")).toBe("continue");
    fireEvent.keyDown(document.activeElement!, { key: "End" });
    expect(document.activeElement?.getAttribute("data-row-id")).toBe("logout");
    fireEvent.keyDown(document.activeElement!, { key: "Home" });
    expect(document.activeElement?.getAttribute("data-row-id")).toBe("home");
  });

  it("collapses from the edge toggle and the [ key, and reports it", () => {
    const onCollapsedChange = vi.fn();
    setup({ onCollapsedChange });
    const toggle = screen.getByRole("button", { name: "Collapse sidebar" });
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(toggle);
    expect(onCollapsedChange).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole("button", { name: /Expand sidebar/ }).getAttribute("aria-expanded")).toBe("false");
    fireEvent.keyDown(window, { key: "[" });
    expect(onCollapsedChange).toHaveBeenLastCalledWith(false);
  });

  it("ignores hotkeys while typing in a field", () => {
    const onCollapsedChange = vi.fn();
    setup({ onCollapsedChange });
    const input = screen.getByRole("combobox", { name: "Search" });
    input.focus();
    fireEvent.keyDown(input, { key: "[" });
    expect(onCollapsedChange).not.toHaveBeenCalled();
  });

  it("focuses search with /", () => {
    setup();
    fireEvent.keyDown(window, { key: "/" });
    expect(document.activeElement).toBe(screen.getByRole("combobox", { name: "Search" }));
  });

  it("asks before logging out", async () => {
    const onLogout = vi.fn();
    setup({ onLogout });
    fireEvent.click(screen.getByRole("button", { name: /^Log out/ }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 10));
    });
    const dialog = screen.getByRole("dialog");
    expect(dialog.textContent).toContain("Sign out of Kinora");
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(onLogout).toHaveBeenCalledTimes(1);
  });
});
