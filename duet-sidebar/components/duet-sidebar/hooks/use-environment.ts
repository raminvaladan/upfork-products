"use client";

import * as React from "react";
import type { DuetLayout, DuetMode, DuetTheme } from "../types";
import { useIsoLayoutEffect } from "./use-controllable";

/** Calls back when a class, data-theme or dir attribute changes anywhere in the document, or the system scheme does. */
function subscribeDocument(cb: () => void) {
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  mq.addEventListener("change", cb);
  const mo = new MutationObserver(cb);
  mo.observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ["class", "data-theme", "dir"] });
  return () => {
    mq.removeEventListener("change", cb);
    mo.disconnect();
  };
}

/** "auto" → the nearest .dark/.light or [data-theme] ancestor, then the system. Server render: null (the CSS decides). */
export function useResolvedTheme(theme: DuetTheme, root: () => HTMLElement | null): "light" | "dark" | null {
  const auto = React.useSyncExternalStore(
    subscribeDocument,
    () => {
      const marked = root()?.parentElement?.closest(".dark, .light, [data-theme='dark'], [data-theme='light']");
      if (marked) return marked.classList.contains("dark") || marked.getAttribute("data-theme") === "dark" ? "dark" : "light";
      return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    },
    () => null,
  );
  return theme === "auto" ? auto : theme;
}

/** The writing direction the sidebar sits in, from the nearest [dir]. */
export function useDirection(root: () => HTMLElement | null): "ltr" | "rtl" {
  return React.useSyncExternalStore(
    subscribeDocument,
    () => (root()?.parentElement?.closest("[dir]")?.getAttribute("dir")?.toLowerCase() === "rtl" ? "rtl" : "ltr"),
    () => "ltr",
  );
}

/** desktop ≥ 1024 px, compact 640–1023, mobile < 640: measured on the sidebar's own container, so a phone frame works. */
export function modeForWidth(width: number): DuetMode {
  if (width < 640) return "mobile";
  if (width < 1024) return "compact";
  return "desktop";
}

/** The layout mode from the width of the element the sidebar sits in (ResizeObserver), plus that width. */
export function useContainerMode(layout: DuetLayout, root: () => HTMLElement | null) {
  const [state, setState] = React.useState<{ mode: DuetMode; room: number; ready: boolean }>({
    mode: layout === "mobile" ? "mobile" : "desktop",
    room: 0,
    ready: layout !== "auto",
  });

  useIsoLayoutEffect(() => {
    const parent = root()?.parentElement;
    if (!parent) return;
    const measure = () => {
      const width = parent.clientWidth;
      const mode = layout === "auto" ? modeForWidth(width) : layout;
      setState((s) => (s.mode === mode && s.room === width && s.ready ? s : { mode, room: width, ready: true }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(parent);
    return () => ro.disconnect();
  }, [layout, root]);

  return state;
}
