"use client";

import { createContext, useContext, useSyncExternalStore, type RefObject } from "react";
import type { MotionValue } from "motion/react";
import type { AudioController } from "./engine/audioController";
import type { Size } from "./engine/scatter";
import type { WindowManager, WmState } from "./engine/windowManager";
import type { DesktopCell, MediaItem, RenderImage, Theme } from "./types";
import type { VideoArbiter } from "./hooks/useVisibilityPlayback";

export type Mode = "desktop" | "tablet" | "phone";

/** A window's live geometry, read by the video arbiter, the expanded view and the drag clamp. Natural size w×h. */
export type WinGeo = {
  x: MotionValue<number>;
  y: MotionValue<number>;
  scale: MotionValue<number>;
  rotate: MotionValue<number>;
  vis: MotionValue<string>;
  w: number;
  h: number;
  el: HTMLElement | null;
};

/** What the expanded view needs to show a window. */
export type WinEntry = { item: MediaItem; folder: string; label: string; natural: Size; renderImage?: RenderImage; theme?: Theme };

/** A pointer gesture that owns the desktop's pointermove until it ends. */
export type Gesture = { move(e: PointerEvent): void; up(e: PointerEvent): void };

export type CellStore = ReturnType<typeof createCellStore>;

export function createCellStore() {
  let cells: Readonly<Record<string, DesktopCell>> = {};
  const listeners = new Set<() => void>();
  return {
    getSnapshot: () => cells,
    subscribe(l: () => void) {
      listeners.add(l);
      return () => void listeners.delete(l);
    },
    set(id: string, cell: DesktopCell) {
      const now = cells[id];
      if (now && now.col === cell.col && now.row === cell.row) return;
      cells = { ...cells, [id]: cell };
      for (const l of listeners) l();
    },
    remove(id: string) {
      if (!(id in cells)) return;
      const next = { ...cells };
      delete next[id];
      cells = next;
      for (const l of listeners) l();
    },
  };
}

export type Desktop = {
  id: string;
  wm: WindowManager;
  audio: AudioController;
  videos: VideoArbiter;
  cells: CellStore;
  geo: Map<string, WinGeo>;
  entries: Map<string, WinEntry>;
  stageRef: RefObject<HTMLDivElement | null>;
  stage: { w: number; h: number } | null;
  mode: Mode;
  reduced: boolean;
  theme: Theme;
  grid: boolean;
  /** Pointer position in client coordinates, from the desktop's one pointermove listener. */
  pointer: { x: MotionValue<number>; y: MotionValue<number> };
  capture(g: Gesture | null): void;
  announce(message: string): void;
  /** Phones: a folder's deck needs this much stage height (0 when closed). */
  deck(folder: string, height: number): void;
  /** Ids of folders in the order they mounted (phones lay them out in a row). */
  folderIds: string[];
  /** z-order snapshot for Tab cycling, kept until the pointer or another key is used. */
  cycle: { get(): string[] | null; set(order: string[] | null): void };
  /** Each folder's own open/close (with its choreography), so the desktop's Esc can close the selected one. */
  folderApi: Map<string, { open(): void; close(): void; tidy(): void }>;
};

/** Per-folder timing handed to its windows for the transition in progress: seconds of delay per window key. */
export type Plan = { current: Map<string, number> };

export const DesktopContext = createContext<Desktop | null>(null);

export function useDesktop(): Desktop {
  const d = useContext(DesktopContext);
  if (!d) throw new Error("MediaFolder and MediaWindow must be rendered inside <MediaDesktop>.");
  return d;
}

/** A slice of the window manager's state; re-renders only when the slice changes. */
export function useWm<T>(wm: WindowManager, select: (s: WmState) => T): T {
  return useSyncExternalStore(
    wm.subscribe,
    () => select(wm.getState()),
    () => select(wm.getState()),
  );
}

/** What a window's content knows about the window it is in. */
export type Win = {
  wkey: string;
  /** The active (focused) window: its controls are in the Tab order. */
  active: boolean;
  /** Out of the folder and open (counts the weather up, staggers the palette in). */
  shown: boolean;
  /** Drawn in the expanded view instead of on the desktop. */
  expanded: boolean;
  /** Loaded eagerly (the thumbnails peeking out of the folder). */
  eager: boolean;
  natural: Size;
  renderImage?: RenderImage;
};

export const WinContext = createContext<Win>({ wkey: "", active: false, shown: false, expanded: false, eager: false, natural: { w: 0, h: 0 } });
export const useWin = () => useContext(WinContext);

/** Element ids shared by a folder's button, its window group and its badge menu. */
export const ids = (desktop: string, folder: string) => ({
  button: `${desktop}-${folder}-folder`,
  windows: `${desktop}-${folder}-windows`,
  menu: `${desktop}-${folder}-menu`,
});
