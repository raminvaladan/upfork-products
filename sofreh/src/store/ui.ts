"use client";

/**
 * Per-viewer preferences (this browser only): the theme customizer, the sidebar, pinned items,
 * "view as role", saved views and the dashboard layout. Never shared between tabs' users or synced.
 */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { PresetId } from "@/config/theme-presets";

export type UiPrefs = {
  preset: PresetId;
  sidebarStyle: "espresso" | "light" | "inset";
  radius: "0" | "8" | "14" | "20";
  density: "comfortable" | "compact";
  width: "fluid" | "boxed";
  font: "geist" | "inter" | "plex";
  digits: "native" | "latin";
  motion: "full" | "reduced";
  sidebarCollapsed: boolean;
  pinned: string[];
  /** Role id the demo user is "viewing as" (null = their own role). */
  viewAs: string | null;
  recent: { href: string; label: string }[];
  savedViews: Record<string, { name: string; query: string }[]>;
  /** Dashboard layout: widget order, hidden widgets and widths (columns of 12). */
  dashboard: { order: string[]; hidden: string[]; sizes?: Record<string, number> } | null;
  registerId: string;
  staffId: string | null;
};

export const defaultPrefs: UiPrefs = {
  preset: "saffron",
  sidebarStyle: "espresso",
  radius: "14",
  density: "comfortable",
  width: "fluid",
  font: "geist",
  digits: "native",
  motion: "full",
  sidebarCollapsed: false,
  pinned: ["pos", "floor"],
  viewAs: null,
  recent: [],
  savedViews: {},
  dashboard: null,
  registerId: "reg-1",
  staffId: null,
};

type UiStore = UiPrefs & {
  set: (patch: Partial<UiPrefs>) => void;
  togglePin: (key: string) => void;
  pushRecent: (entry: { href: string; label: string }) => void;
  resetLook: () => void;
};

export const UI_KEY = "sofreh:ui";

export const useUi = create<UiStore>()(
  persist(
    (set, get) => ({
      ...defaultPrefs,
      set: (patch) => set(patch),
      togglePin: (key) => {
        const pinned = get().pinned;
        set({ pinned: pinned.includes(key) ? pinned.filter((k) => k !== key) : [...pinned, key] });
      },
      pushRecent: (entry) => set({ recent: [entry, ...get().recent.filter((r) => r.href !== entry.href)].slice(0, 6) }),
      resetLook: () =>
        set({
          preset: defaultPrefs.preset,
          sidebarStyle: defaultPrefs.sidebarStyle,
          radius: defaultPrefs.radius,
          density: defaultPrefs.density,
          width: defaultPrefs.width,
          font: defaultPrefs.font,
          digits: defaultPrefs.digits,
          motion: defaultPrefs.motion,
        }),
    }),
    {
      name: UI_KEY,
      version: 1,
      storage: createJSONStorage(() => {
        try {
          localStorage.setItem("sofreh:probe", "1");
          localStorage.removeItem("sofreh:probe");
          return localStorage;
        } catch {
          const mem = new Map<string, string>();
          return { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v), removeItem: (k) => void mem.delete(k) };
        }
      }),
      partialize: (s) => {
        const { set: _set, togglePin: _t, pushRecent: _p, resetLook: _r, ...rest } = s;
        void _set;
        void _t;
        void _p;
        void _r;
        return rest;
      },
    },
  ),
);

/**
 * Inline script for <head>: applies the saved look to <html> before the first paint (no flash).
 * Kept tiny and dependency-free on purpose.
 */
export const themeBootScript = `(function(){try{var m=localStorage.getItem("sofreh:theme");var d=m==="dark"||(m!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;if(d){r.classList.add("dark");r.style.colorScheme="dark";}var s=JSON.parse(localStorage.getItem("${UI_KEY}")||"{}").state||{};var h=document.documentElement;if(s.preset&&s.preset!=="saffron")h.dataset.preset=s.preset;if(s.radius&&s.radius!=="14")h.dataset.radius=s.radius;if(s.density)h.dataset.density=s.density;if(s.font&&s.font!=="geist")h.dataset.uiFont=s.font;if(s.motion==="reduced")h.dataset.motion="reduced";if(s.sidebarStyle)h.dataset.sidebar=s.sidebarStyle;if(s.width)h.dataset.width=s.width;}catch(e){}})();`;
