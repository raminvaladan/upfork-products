"use client";

import { animate, useMotionTemplate, useMotionValue, type MotionValue } from "motion/react";
import * as React from "react";

export type Sheen = { mx: MotionValue<string>; my: MotionValue<string>; opacity: MotionValue<number> };

/**
 * The pointer sheen: a soft highlight eased toward the pointer (lerp 0.12) in one rAF loop, written to --duet-mx and
 * --duet-my through motion values, so moving the pointer never renders React. One listener per slab, and only while
 * the pointer is over it (pointermove fires only inside).
 */
export function useSheen(target: () => HTMLElement | null, enabled: boolean): Sheen {
  const x = useMotionValue(-600);
  const y = useMotionValue(-600);
  const opacity = useMotionValue(0);
  const mx = useMotionTemplate`${x}px`;
  const my = useMotionTemplate`${y}px`;

  React.useEffect(() => {
    const el = target();
    if (!el || !enabled) return;
    let raf = 0;
    let tx = x.get();
    let ty = y.get();
    let fade: { stop(): void } | undefined;
    let entering = true;

    const tick = () => {
      const cx = x.get();
      const cy = y.get();
      const nx = cx + (tx - cx) * 0.12;
      const ny = cy + (ty - cy) * 0.12;
      x.set(nx);
      y.set(ny);
      raf = Math.abs(tx - nx) + Math.abs(ty - ny) > 0.3 ? requestAnimationFrame(tick) : 0;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      const r = el.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      if (entering) {
        // Start where the pointer is, then follow: no glide in from where it last left.
        x.set(tx);
        y.set(ty);
        entering = false;
        fade?.stop();
        fade = animate(opacity, 1, { duration: 0.3, ease: "easeOut" });
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onLeave = () => {
      entering = true;
      fade?.stop();
      fade = animate(opacity, 0, { duration: 0.3, ease: "easeOut" });
    };
    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      fade?.stop();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [target, enabled, x, y, opacity]);

  return { mx, my, opacity };
}
