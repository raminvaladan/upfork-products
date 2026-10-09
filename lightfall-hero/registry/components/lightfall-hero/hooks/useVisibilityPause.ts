"use client";

import { useEffect, useRef, type RefObject } from "react";

/**
 * Calls `onChange(true|false)` as the element crosses 10% in view and as the tab is shown or hidden: the render loop
 * pauses whenever nobody can see it.
 */
export function useVisibilityPause(ref: RefObject<Element | null>, onChange: (visible: boolean) => void) {
  const cb = useRef(onChange);
  useEffect(() => {
    cb.current = onChange;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let inView = true;
    let shown = typeof document === "undefined" || document.visibilityState !== "hidden";
    let last: boolean | null = null;
    const emit = () => {
      const v = inView && shown;
      if (v !== last) {
        last = v;
        cb.current(v);
      }
    };
    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            ([e]) => {
              inView = e.isIntersecting && e.intersectionRatio >= 0.1;
              emit();
            },
            { threshold: [0, 0.1, 0.2] },
          );
    io?.observe(el);
    const onVis = () => {
      shown = document.visibilityState !== "hidden";
      emit();
    };
    document.addEventListener("visibilitychange", onVis);
    emit();
    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [ref]);
}
