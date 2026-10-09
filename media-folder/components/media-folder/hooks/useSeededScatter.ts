"use client";

import { useMemo, useSyncExternalStore } from "react";
import { useDesktop } from "../context";
import { naturalSize, placeWindows, type Placement } from "../engine/scatter";
import type { Box } from "../engine/separate";
import type { WmState } from "../engine/windowManager";
import type { FolderLayout, MediaItem } from "../types";

/** The placement engine as a hook: where each item's window would rest round `folder` on a stage. */
export function useSeededScatter(
  items: MediaItem[],
  stage: { w: number; h: number } | null,
  folder: Box | null,
  seed = 1,
  layout: FolderLayout = "scatter",
): Placement[] {
  return useMemo(() => {
    if (!stage || !folder) return [];
    return placeWindows({ sizes: items.map((i) => naturalSize(i, seed)), ids: items.map((i) => i.id), stage, folder, seed, layout });
  }, [items, stage, folder, seed, layout]);
}

/**
 * The desktop's window manager and its state (or a slice of it, re-rendering only when the slice changes): build
 * your own dock, window list or keyboard shortcuts on top of it.
 */
export function useWindowManager<T = WmState>(select?: (s: WmState) => T) {
  const { wm } = useDesktop();
  const pick = select ?? ((s: WmState) => s as unknown as T);
  const state = useSyncExternalStore(wm.subscribe, () => pick(wm.getState()), () => pick(wm.getState()));
  return { wm, state };
}
