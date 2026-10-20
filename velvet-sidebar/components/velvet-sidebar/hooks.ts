"use client";

import * as React from "react";
import type { VelvetTheme } from "./types";

export const useIsoLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/** Controlled when `value` is given, uncontrolled otherwise, like a native input. */
export function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (v: T) => void) {
  const [inner, setInner] = React.useState(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? (value as T) : inner;
  const onChangeRef = React.useRef(onChange);
  useIsoLayoutEffect(() => {
    onChangeRef.current = onChange;
  });
  const set = React.useCallback(
    (next: T) => {
      if (!controlled) setInner(next);
      onChangeRef.current?.(next);
    },
    [controlled],
  );
  return [current, set, setInner] as const;
}

export function useMediaQuery(query: string): boolean {
  const subscribe = React.useCallback(
    (cb: () => void) => {
      const mq = window.matchMedia(query);
      mq.addEventListener("change", cb);
      return () => mq.removeEventListener("change", cb);
    },
    [query],
  );
  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

const noopSubscribe = () => () => {};

/** False on the server and during hydration, true afterwards. */
export function useIsClient(): boolean {
  return React.useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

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

/** "auto" → the nearest .dark/.light or [data-theme] ancestor, then the system. Server render: null (CSS decides). */
export function useResolvedTheme(theme: VelvetTheme, rootRef: React.RefObject<HTMLElement | null>): "light" | "dark" | null {
  const auto = React.useSyncExternalStore(
    subscribeDocument,
    () => {
      const marked = rootRef.current?.parentElement?.closest(".dark, .light, [data-theme='dark'], [data-theme='light']");
      if (marked) return marked.classList.contains("dark") || marked.getAttribute("data-theme") === "dark" ? "dark" : "light";
      return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
    },
    () => null,
  );
  return theme === "auto" ? auto : theme;
}

/** The writing direction the sidebar sits in, from the nearest [dir]. */
export function useDirection(rootRef: React.RefObject<HTMLElement | null>): "ltr" | "rtl" {
  return React.useSyncExternalStore(
    subscribeDocument,
    () => (rootRef.current?.closest("[dir]")?.getAttribute("dir")?.toLowerCase() === "rtl" ? "rtl" : "ltr"),
    () => "ltr",
  );
}

const storeListeners = new Set<() => void>();
function subscribeStore(cb: () => void) {
  storeListeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    storeListeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

/** A persisted value: null on the server and wherever storage is missing or blocked. */
export function useStored(key: string | undefined, field: string): string | null {
  return React.useSyncExternalStore(
    subscribeStore,
    () => readStore(key, field),
    () => null,
  );
}

export function readStore(key: string | undefined, field: string): string | null {
  if (!key) return null;
  try {
    return window.localStorage.getItem(`${key}:${field}`);
  } catch {
    return null;
  }
}

export function writeStore(key: string | undefined, field: string, value: string) {
  if (!key) return;
  try {
    window.localStorage.setItem(`${key}:${field}`, value);
  } catch {
    /* private mode, blocked storage: the sidebar just forgets */
  }
  storeListeners.forEach((cb) => cb());
}

/** True while the user is typing somewhere a hotkey must not fire. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag === "INPUT") {
    const type = (target as HTMLInputElement).type;
    return !["button", "checkbox", "radio", "range", "submit", "reset", "color", "file"].includes(type);
  }
  return false;
}

export function useLatest<T>(value: T) {
  const ref = React.useRef(value);
  useIsoLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}

/** Pointer-hover intent: fires after `delay` ms of rest, cancels on leave. */
export function useHoverIntent(delay: number) {
  const timer = React.useRef<number | undefined>(undefined);
  React.useEffect(() => () => window.clearTimeout(timer.current), []);
  return React.useMemo(
    () => ({
      start(fn: () => void, ms = delay) {
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(fn, ms);
      },
      cancel() {
        window.clearTimeout(timer.current);
      },
    }),
    [delay],
  );
}

export function finePointer(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
}
