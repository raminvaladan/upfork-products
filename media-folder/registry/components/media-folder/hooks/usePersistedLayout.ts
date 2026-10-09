"use client";

import { useMemo } from "react";

export type SavedWindow = { x: number; y: number; z: number };
export type SavedLayout = Record<string, SavedWindow>;

/**
 * Where the user dragged a folder's windows, kept in localStorage under `key` as { [itemId]: { x, y, z } } (x, y
 * are the window's centre on the stage). A null key keeps nothing. Storage errors (private mode, quota) are
 * ignored: the layout simply is not remembered.
 */
export function usePersistedLayout(key: string | null) {
  return useMemo(() => {
    const read = (): SavedLayout => {
      if (!key) return {};
      try {
        const raw = localStorage.getItem(key);
        const v: unknown = raw ? JSON.parse(raw) : null;
        return v && typeof v === "object" ? (v as SavedLayout) : {};
      } catch {
        return {};
      }
    };
    return {
      read,
      save(itemId: string, w: SavedWindow) {
        if (!key) return;
        try {
          localStorage.setItem(key, JSON.stringify({ ...read(), [itemId]: w }));
        } catch {}
      },
      clear() {
        if (!key) return;
        try {
          localStorage.removeItem(key);
        } catch {}
      },
    };
  }, [key]);
}
