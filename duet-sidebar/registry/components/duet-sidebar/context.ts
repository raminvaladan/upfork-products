"use client";

import * as React from "react";
import type { DuetLabels } from "./labels";
import type { DuetAccount, DuetChannel, DuetEdge, DuetItem, DuetLinkProps, DuetMode, DuetSidebarProps, DuetTheme } from "./types";

export type TooltipApi = { show(el: HTMLElement, label: string, kbd?: string): void; hide(): void };
export type GhostApi = (id: string | null, strength: number) => void;

/**
 * Hover between the slabs, without React: the dock and the panel register their elements here, and pointer events
 * write straight to the DOM (a data attribute on a dock tile, motion values on the panel's ghost). Only methods: the
 * parts never assign to it, so it stays out of React's render data entirely.
 */
export type HoverBus = {
  register(kind: "dock" | "rows", id: string, el: HTMLElement | null): void;
  dockEl(id: string | undefined): HTMLElement | null;
  rowEl(id: string | undefined): HTMLElement | null;
  hasDock(id: string): boolean;
  setGhost(api: GhostApi): void;
  clearGhost(api: GhostApi): void;
  /** The panel's ghost: glide to a row at a strength (1 = hovered there, 0.6 = sympathy from the dock). */
  ghost(id: string | null, strength: number): void;
  setTooltip(api: TooltipApi): void;
  clearTooltip(api: TooltipApi): void;
  tooltip(): TooltipApi | null;
  sync(active: string | undefined, open: boolean): void;
  active(): string | undefined;
  /** The pointer is over a dock item (or left it: null). */
  fromDock(id: string | null): void;
  /** The pointer is over a panel row (or left them: null). */
  fromPanel(id: string | null): void;
};

export function createBus(): HoverBus {
  const dock = new Map<string, HTMLElement>();
  const rows = new Map<string, HTMLElement>();
  let ghost: GhostApi | null = null;
  let tip: TooltipApi | null = null;
  let active: string | undefined;
  let open = false;
  let sym: HTMLElement | null = null;
  const live = (el: HTMLElement | undefined) => (el && el.isConnected ? el : null);
  return {
    register(kind, id, el) {
      const map = kind === "dock" ? dock : rows;
      if (el) map.set(id, el);
      else map.delete(id);
    },
    dockEl: (id) => (id ? live(dock.get(id)) : null),
    rowEl: (id) => (id ? live(rows.get(id)) : null),
    hasDock: (id) => !!live(dock.get(id)),
    setGhost(api) {
      ghost = api;
    },
    clearGhost(api) {
      if (ghost === api) ghost = null;
    },
    ghost(id, strength) {
      ghost?.(id, strength);
    },
    setTooltip(api) {
      tip = api;
    },
    clearTooltip(api) {
      if (tip === api) tip = null;
    },
    tooltip: () => tip,
    sync(a, o) {
      active = a;
      open = o;
    },
    active: () => active,
    fromDock(id) {
      if (open) ghost?.(id, 0.6);
    },
    fromPanel(id) {
      const el = id ? live(dock.get(id)) : null;
      if (sym && sym !== el) sym.removeAttribute("data-sym");
      sym = el;
      if (sym && id !== active) sym.setAttribute("data-sym", "");
    },
  };
}

export type NodeName = "root" | "dock" | "dockList" | "panel" | "panelList" | "logo" | "search" | "profile" | "avatar";

/**
 * The sidebar's shared elements, registered by callback refs and read only in effects and handlers (never while
 * rendering), plus the one-shot hand-offs between parts: where focus goes when the panel opens, and how it folds.
 */
export type DuetDom = {
  /** A stable callback ref for a part. */
  ref(name: NodeName): (el: HTMLElement | null) => void | (() => void);
  get(name: NodeName): HTMLElement | null;
  /** A stable getter, for hooks that read the element in their effects. */
  getter(name: NodeName): () => HTMLElement | null;
  /** Where focus goes once the panel's content has mounted: "menu", "view", "search" or "row:<id>". */
  setFocus(value: string | null): void;
  takeFocus(match?: (value: string) => boolean): string | null;
  setSquash(value: boolean): void;
  squash(): boolean;
};

export function createDom(): DuetDom {
  const nodes = new Map<NodeName, HTMLElement>();
  const refs = new Map<NodeName, (el: HTMLElement | null) => void | (() => void)>();
  const getters = new Map<NodeName, () => HTMLElement | null>();
  let focus: string | null = null;
  let squash = false;
  const get = (name: NodeName) => {
    const el = nodes.get(name);
    return el && el.isConnected ? el : null;
  };
  return {
    ref(name) {
      let r = refs.get(name);
      if (!r) {
        r = (el) => {
          if (!el) return;
          nodes.set(name, el);
          // React 19 calls this on unmount; an exiting copy never removes the one that replaced it.
          return () => {
            if (nodes.get(name) === el) nodes.delete(name);
          };
        };
        refs.set(name, r);
      }
      return r;
    },
    get,
    getter(name) {
      let g = getters.get(name);
      if (!g) {
        g = () => get(name);
        getters.set(name, g);
      }
      return g;
    },
    setFocus(value) {
      focus = value;
    },
    takeFocus(match) {
      const v = focus;
      if (v === null || (match && !match(v))) return null;
      focus = null;
      return v;
    },
    setSquash(value) {
      squash = value;
    },
    squash: () => squash,
  };
}

export type Source = "dock" | "panel" | "sheet" | "bottom" | "channel" | "api";
export type ViewState = { id: string } | null;
export type PopoverFrom = "panel" | "dock" | "sheet";

export type DuetContextValue = {
  brand: DuetSidebarProps["brand"];
  items: DuetItem[];
  primary: DuetItem[];
  secondary: DuetItem[];
  labels: DuetLabels;
  renderLink: (props: DuetLinkProps) => React.ReactNode;
  search: DuetSidebarProps["search"];
  settings: React.ReactNode;
  help: DuetSidebarProps["help"];
  chrome: boolean;
  bridge: boolean;

  value: string | undefined;
  select(id: string, from: Source, el?: HTMLElement | null): void;
  open: boolean;
  setOpen(next: boolean, how?: { focus?: "menu" | "logo" | "none"; squash?: boolean }): void;
  pinned: boolean;
  canPin: boolean;
  setPinned(next: boolean): void;
  /** Bumped on every user-initiated open: the light bridge keys off it. */
  openCount: number;

  view: ViewState;
  /** The pushed view's item and title, read from the current items and labels (they follow a language switch). */
  viewInfo(id: string): { item: DuetItem; title: string } | null;
  pushView(item: DuetItem): void;
  popView(): void;
  expanded: string | null;
  setExpanded(id: string | null): void;
  dotVisible(item: DuetItem): boolean;
  freshCount(item: DuetItem): number;
  onChannelSelect?: (channel: DuetChannel, item: DuetItem) => void;

  account?: DuetAccount;
  accountFrom: PopoverFrom | null;
  openAccount(from: PopoverFrom): void;
  closeAccount(): void;
  switchAccount(id: string): void;
  confirm: { from: string; anchor: () => HTMLElement | null | undefined } | null;
  askLogout(from: string, anchor: () => HTMLElement | null | undefined): void;
  closeConfirm(): void;
  logout(): Promise<void>;

  mode: DuetMode;
  edge: DuetEdge;
  dir: "ltr" | "rtl";
  theme: DuetTheme;
  resolved: "light" | "dark" | null;
  tintAttr: string;
  reduced: boolean;
  fine: boolean;
  bus: HoverBus;
  dom: DuetDom;
  ids: { panel: string; title: string; base: string };
  announce(message: string): void;
  portal: { theme: DuetTheme; style: React.CSSProperties; tint: string };
};

export const DuetContext = React.createContext<DuetContextValue | null>(null);

export function useDuet(): DuetContextValue {
  const ctx = React.useContext(DuetContext);
  if (!ctx) throw new Error("Duet Sidebar parts must render inside <DuetSidebar>.");
  return ctx;
}
