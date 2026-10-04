// @vitest-environment happy-dom
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useOrbitGallery } from "../src/hooks/useOrbitGallery";
import type { OrbitItem } from "../src/types";

const ITEMS: OrbitItem[] = Array.from({ length: 6 }, (_, i) => ({ id: `p${i}`, title: `Project ${i}`, image: `/p${i}.jpg`, featured: i < 2 }));

describe("useOrbitGallery", () => {
  it("re-renders when the active item changes, not on every frame", () => {
    let renders = 0;
    const { result } = renderHook(() => {
      renders++;
      return useOrbitGallery({ items: ITEMS });
    });
    expect(result.current.state.index).toBe(0);
    const before = renders;
    act(() => {
      result.current.next();
      for (let i = 0; i < 60; i++) result.current.step(1 / 60);
    });
    expect(result.current.state.index).toBe(1);
    // one frame of motion crosses the halfway point once: a single re-render for 60 frames of physics
    expect(renders - before).toBeLessThanOrEqual(2);
  });

  it("settles with inline items and an inline filter instead of re-rendering forever", () => {
    let renders = 0;
    const { result, rerender } = renderHook(() => {
      renders++;
      return useOrbitGallery({ items: ITEMS.map((item) => ({ ...item })), filter: (item) => Boolean(item.featured) });
    });
    rerender();
    rerender();
    expect(result.current.state.visible).toEqual([0, 1]);
    expect(renders).toBeLessThan(10);
  });

  it("toggles the filter", () => {
    const { result } = renderHook(() => useOrbitGallery({ items: ITEMS, filter: (item) => Boolean(item.featured) }));
    expect(result.current.state.filtered).toBe(true);
    act(() => result.current.toggleFilter());
    expect(result.current.state.filtered).toBe(false);
    expect(result.current.state.visible).toHaveLength(6);
  });
});
