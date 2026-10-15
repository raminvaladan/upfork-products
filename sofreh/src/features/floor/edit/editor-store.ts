"use client";

/**
 * The layout editor's working copy (this tab only): the draft layout, the selection, undo/redo history,
 * the active tool (select or drawing a zone outline), snapping and the alignment guides on screen.
 * Nothing reaches the db until "Save layout".
 */
import { produce, type Draft } from "immer";
import { create } from "zustand";
import type { FloorElement, Point } from "@/mock/types";
import type { Layout, LayoutTable } from "@/store/actions/floor";
import type { Guide } from "../geometry";

export type Tool = { kind: "select" } | { kind: "zone"; zoneId: string; points: Point[] };
/** Selection keys: "t:<tableId>" or "e:<elementId>". */
export type Key = `t:${string}` | `e:${string}`;
export const tKey = (id: string): Key => `t:${id}`;
export const eKey = (id: string): Key => `e:${id}`;

const LIMIT = 100;

type State = {
  base: Layout | null;
  baseJson: string;
  layout: Layout | null;
  past: Layout[];
  future: Layout[];
  selection: Key[];
  tool: Tool;
  snap: boolean;
  dirty: boolean;
  guides: Guide[];
  lastKey: { key: string; at: number } | null;
};

type Actions = {
  init: (base: Layout) => void;
  /** A change that makes one undo step (`coalesce` merges quick repeats, e.g. typing in a field). */
  commit: (fn: (l: Draft<Layout>) => void, coalesce?: string) => void;
  /** Starts a gesture: saves an undo step; `live` changes follow without new steps. */
  checkpoint: () => void;
  live: (fn: (l: Draft<Layout>) => void) => void;
  /** Ends a gesture; drops the undo step when nothing moved. */
  settle: () => void;
  undo: () => void;
  redo: () => void;
  select: (keys: Key[], mode?: "replace" | "toggle" | "add") => void;
  setTool: (tool: Tool) => void;
  setGuides: (g: Guide[]) => void;
  toggleSnap: () => void;
  discard: () => void;
  saved: (layout: Layout) => void;
};

const json = (l: Layout | null) => JSON.stringify(l);

export const useEditor = create<State & Actions>((set, get) => {
  const apply = (next: Layout, pushPast: Layout | null) => {
    const s = get();
    set({
      layout: next,
      past: pushPast ? [...s.past, pushPast].slice(-LIMIT) : s.past,
      future: pushPast ? [] : s.future,
      dirty: json(next) !== s.baseJson,
    });
  };
  return {
    base: null,
    baseJson: "",
    layout: null,
    past: [],
    future: [],
    selection: [],
    tool: { kind: "select" },
    snap: true,
    dirty: false,
    guides: [],
    lastKey: null,
    init: (base) => set({ base, baseJson: json(base), layout: base, past: [], future: [], selection: [], tool: { kind: "select" }, dirty: false, guides: [], lastKey: null }),
    commit: (fn, coalesce) => {
      const s = get();
      if (!s.layout) return;
      const next = produce(s.layout, fn);
      if (next === s.layout) return;
      const now = Date.now();
      const merge = !!coalesce && s.lastKey?.key === coalesce && now - s.lastKey.at < 1200;
      apply(next, merge ? null : s.layout);
      set({ lastKey: coalesce ? { key: coalesce, at: now } : null });
    },
    checkpoint: () => {
      const s = get();
      if (s.layout) set({ past: [...s.past, s.layout].slice(-LIMIT), future: [], lastKey: null });
    },
    live: (fn) => {
      const s = get();
      if (!s.layout) return;
      const next = produce(s.layout, fn);
      if (next !== s.layout) apply(next, null);
    },
    settle: () => {
      const s = get();
      const last = s.past[s.past.length - 1];
      if (last && json(last) === json(s.layout)) set({ past: s.past.slice(0, -1) });
      set({ guides: [] });
    },
    undo: () => {
      const s = get();
      const prev = s.past[s.past.length - 1];
      if (!prev || !s.layout) return;
      set({ layout: prev, past: s.past.slice(0, -1), future: [s.layout, ...s.future], dirty: json(prev) !== s.baseJson, selection: s.selection.filter((k) => exists(prev, k)), lastKey: null });
    },
    redo: () => {
      const s = get();
      const next = s.future[0];
      if (!next || !s.layout) return;
      set({ layout: next, past: [...s.past, s.layout], future: s.future.slice(1), dirty: json(next) !== s.baseJson, selection: s.selection.filter((k) => exists(next, k)), lastKey: null });
    },
    select: (keys, mode = "replace") => {
      const cur = get().selection;
      if (mode === "replace") set({ selection: keys });
      else if (mode === "add") set({ selection: [...new Set([...cur, ...keys])] });
      else set({ selection: keys.reduce((acc, k) => (acc.includes(k) ? acc.filter((x) => x !== k) : [...acc, k]), cur) });
    },
    setTool: (tool) => set({ tool }),
    setGuides: (guides) => set({ guides }),
    toggleSnap: () => set({ snap: !get().snap }),
    discard: () => {
      const s = get();
      if (s.base) set({ layout: s.base, past: [], future: [], selection: [], dirty: false, tool: { kind: "select" }, lastKey: null });
    },
    saved: (layout) => set({ base: layout, baseJson: json(layout), layout, dirty: false }),
  };
});

export function exists(l: Layout, k: Key): boolean {
  return k.startsWith("t:") ? !!l.tables[k.slice(2)] : !!l.elements[k.slice(2)];
}

/** The box of a selected item (tables and elements share x, y, w, h, rotation). */
export function itemOf(l: Layout, k: Key): LayoutTable | FloorElement | undefined {
  return k.startsWith("t:") ? l.tables[k.slice(2)] : l.elements[k.slice(2)];
}

export function itemDraft(l: Draft<Layout>, k: Key): Draft<LayoutTable> | Draft<FloorElement> | undefined {
  return k.startsWith("t:") ? l.tables[k.slice(2)] : l.elements[k.slice(2)];
}
