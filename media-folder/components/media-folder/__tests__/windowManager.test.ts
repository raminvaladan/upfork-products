import { describe, expect, it, vi } from "vitest";
import { createWindowManager, winKey } from "../engine/windowManager";

const setup = () => {
  const wm = createWindowManager();
  wm.register("world", ["a", "b", "c", "d"]);
  wm.register("insp", ["x", "y"]);
  return wm;
};
const k = winKey;

describe("windowManager", () => {
  it("registers folders closed with every window ready to come out", () => {
    const wm = setup();
    const s = wm.getState();
    expect(s.folders.world).toEqual({ open: false, keys: ["world/a", "world/b", "world/c", "world/d"] });
    expect(wm.order()).toEqual([]);
    expect(wm.count("world")).toBe(4);
  });

  it("opens a folder: every window visible, the last on top, the folder selected", () => {
    const wm = setup();
    wm.openFolder("world");
    expect(wm.order()).toEqual(["world/d", "world/c", "world/b", "world/a"]);
    expect(wm.getState().selected).toBe("world");
  });

  it("keeps at most `max` open and minimizes the rest (tablets)", () => {
    const wm = setup();
    wm.openFolder("world", 2);
    expect(wm.order()).toHaveLength(2);
    expect(wm.minimized("world")).toEqual(["world/c", "world/d"]);
    expect(wm.count("world")).toBe(4);
  });

  it("shares one z-order between folders and raises on focus", () => {
    const wm = setup();
    wm.openFolder("world");
    wm.openFolder("insp");
    expect(wm.order()[0]).toBe("insp/y");
    wm.focus(k("world", "a"));
    expect(wm.order()[0]).toBe("world/a");
    expect(wm.getState().focused).toBe("world/a");
    expect(wm.getState().selected).toBe("world");
    const z = wm.getState().topZ;
    wm.focus(k("world", "a"));
    expect(wm.getState().topZ).toBe(z);
  });

  it("closes a window, moves focus to the next one of its folder, counts it out", () => {
    const wm = setup();
    wm.openFolder("world");
    wm.focus(k("world", "b"));
    wm.close(k("world", "b"));
    expect(wm.getState().wins["world/b"].status).toBe("closed");
    expect(wm.getState().focused).toBe("world/d");
    expect(wm.count("world")).toBe(3);
    expect(wm.isVisible("world/b")).toBe(false);
  });

  it("minimizes and restores, oldest minimized first", () => {
    const wm = setup();
    wm.openFolder("world");
    wm.minimize(k("world", "c"));
    wm.minimize(k("world", "a"));
    expect(wm.minimized("world")).toEqual(["world/c", "world/a"]);
    expect(wm.count("world")).toBe(4);
    wm.restore(k("world", "c"));
    expect(wm.order()[0]).toBe("world/c");
    expect(wm.getState().focused).toBe("world/c");
    expect(wm.minimized("world")).toEqual(["world/a"]);
  });

  it("restores a window of a closed folder by opening the folder", () => {
    const wm = setup();
    wm.restore(k("insp", "x"));
    expect(wm.getState().folders.insp.open).toBe(true);
    expect(wm.order()).toContain("insp/x");
  });

  it("is empty when every window was closed one by one; opening again brings them all back", () => {
    const wm = setup();
    wm.openFolder("insp");
    wm.close(k("insp", "x"));
    expect(wm.isEmpty("insp")).toBe(false);
    wm.close(k("insp", "y"));
    expect(wm.isEmpty("insp")).toBe(true);
    expect(wm.count("insp")).toBe(0);
    wm.openFolder("insp");
    expect(wm.isEmpty("insp")).toBe(false);
    expect(wm.order()).toHaveLength(2);
  });

  it("closing a folder hides its windows and drops their focus and expanded view, keeping states", () => {
    const wm = setup();
    wm.openFolder("world");
    wm.minimize(k("world", "a"));
    wm.expand(k("world", "b"));
    expect(wm.getState().expanded).toBe("world/b");
    wm.closeFolder("world");
    const s = wm.getState();
    expect(s.focused).toBeNull();
    expect(s.expanded).toBeNull();
    expect(wm.order()).toEqual([]);
    expect(s.wins["world/a"].status).toBe("minimized");
  });

  it("only expands visible windows", () => {
    const wm = setup();
    wm.expand(k("world", "a"));
    expect(wm.getState().expanded).toBeNull();
  });

  it("pins dragged windows and tidies them per folder or all", () => {
    const wm = setup();
    wm.pin(k("world", "a"));
    wm.pin(k("insp", "x"));
    wm.tidy("world");
    expect(wm.getState().wins["world/a"].pinned).toBe(false);
    expect(wm.getState().wins["insp/x"].pinned).toBe(true);
    wm.tidy();
    expect(wm.getState().wins["insp/x"].pinned).toBe(false);
  });

  it("steps through a z-order snapshot and stops at its ends", () => {
    const wm = setup();
    wm.openFolder("world");
    const snap = wm.order();
    expect(wm.step(snap, snap[0], 1)).toBe(snap[1]);
    wm.focus(snap[1]);
    expect(wm.step(snap, snap[1], 1)).toBe(snap[2]);
    expect(wm.step(snap, snap[3], 1)).toBeNull();
    expect(wm.step(snap, snap[0], -1)).toBeNull();
  });

  it("re-registering keeps known windows and drops removed ones", () => {
    const wm = setup();
    wm.openFolder("world");
    wm.minimize(k("world", "a"));
    wm.register("world", ["a", "b", "e"]);
    const s = wm.getState();
    expect(s.wins["world/a"].status).toBe("minimized");
    expect(s.wins["world/c"]).toBeUndefined();
    expect(s.wins["world/e"].status).toBe("open");
    expect(s.folders.world.open).toBe(true);
  });

  it("notifies subscribers once per change and stops after unsubscribe", () => {
    const wm = setup();
    const fn = vi.fn();
    const off = wm.subscribe(fn);
    wm.openFolder("world");
    wm.focus(k("world", "a"));
    expect(fn).toHaveBeenCalledTimes(2);
    off();
    wm.blur();
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("unregisters a folder and everything that pointed into it", () => {
    const wm = setup();
    wm.openFolder("insp");
    wm.focus(k("insp", "x"));
    wm.unregister("insp");
    const s = wm.getState();
    expect(s.folders.insp).toBeUndefined();
    expect(s.focused).toBeNull();
    expect(s.selected).toBeNull();
  });
});
