"use client";

import * as React from "react";

export const useIsoLayoutEffect = typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;

/** Controlled when `value` is given, uncontrolled otherwise, like a native input. */
export function useControllable<T>(value: T | undefined, defaultValue: T, onChange?: (v: T) => void) {
  const [inner, setInner] = React.useState(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? (value as T) : inner;
  const onChangeRef = useLatest(onChange);
  const set = React.useCallback(
    (next: T) => {
      if (!controlled) setInner(next);
      onChangeRef.current?.(next);
    },
    [controlled, onChangeRef],
  );
  return [current, set] as const;
}

/** A ref that always holds the latest value: for callbacks that must not re-subscribe. */
export function useLatest<T>(value: T) {
  const ref = React.useRef(value);
  useIsoLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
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

export function useMediaQuery(query: string, server = false): boolean {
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
    () => server,
  );
}

/**
 * Reduced motion as a store. During SSR and hydration it reads false, so motion's initial styles are written for the
 * full animation; the CSS `prefers-reduced-motion` block covers those first frames.
 */
export function useReducedMotion(): boolean {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}

export function useFinePointer(): boolean {
  return useMediaQuery("(hover: hover) and (pointer: fine)", true);
}

/** An element held in state (set by a callback ref) and a getter for hooks that read it in their effects. */
export function useNode<T extends HTMLElement>() {
  const [node, setNode] = React.useState<T | null>(null);
  const get = React.useCallback(() => node, [node]);
  return [get, setNode] as const;
}
