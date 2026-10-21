"use client";

// Numbers that count to their new value instead of jumping (the readout's temperature, the ticket's price).
// The text is written straight into the element: no React render per step.

import { useEffect, useRef } from "react";

export function useCount<T extends HTMLElement>(value: number, format: (v: number) => string, ms: number, reduced: boolean) {
  const ref = useRef<T | null>(null);
  const shown = useRef(value);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const from = shown.current;
    const to = value;
    if (from === to || reduced) {
      shown.current = to;
      el.textContent = format(to);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / ms);
      const e = 1 - Math.pow(1 - t, 3);
      const v = from + (to - from) * e;
      shown.current = v;
      el.textContent = format(t >= 1 ? to : v);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, format, ms, reduced]);
  return ref;
}
