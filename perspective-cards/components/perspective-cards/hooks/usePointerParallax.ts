"use client";

import { frame, springValue, type MotionValue } from "motion/react";
import { useEffect, useRef, useState, type RefObject } from "react";

export type PointerParallaxOptions = {
  /** Default true. Only fine pointers that can hover move the scene (never touch). */
  enabled?: boolean;
  stiffness?: number;
  damping?: number;
  /** Called once per frame with the latest pointer position and the element's rect. */
  onMove?: (clientX: number, clientY: number, rect: DOMRect) => void;
  onLeave?: () => void;
};

export type PointerParallax = { x: MotionValue<number>; y: MotionValue<number> };

/**
 * One `pointermove` listener on an element → two springs, -1 … 1 from its centre, back to 0 when the pointer leaves.
 * Moves are coalesced to one update per frame and the element's rect is cached until a scroll or resize, so moving
 * the pointer never forces a layout. Pass `springs` to drive values you already own.
 */
export function usePointerParallax(
  ref: RefObject<HTMLElement | null>,
  options: PointerParallaxOptions = {},
  springs?: PointerParallax,
): PointerParallax {
  const { enabled = true, stiffness = 60, damping = 20 } = options;
  const [own] = useState(() => springs ?? { x: springValue<number>(0, { stiffness, damping }), y: springValue<number>(0, { stiffness, damping }) });
  const callbacks = useRef(options);
  useEffect(() => {
    callbacks.current = options;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled || typeof window === "undefined") return;
    const fine = window.matchMedia?.("(hover: hover) and (pointer: fine)");
    let rect: DOMRect | null = null;
    let queued = false;
    let cx = 0;
    let cy = 0;
    const apply = () => {
      queued = false;
      rect ??= el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      own.x.set(Math.max(-1, Math.min(1, ((cx - rect.left) / rect.width) * 2 - 1)));
      own.y.set(Math.max(-1, Math.min(1, ((cy - rect.top) / rect.height) * 2 - 1)));
      callbacks.current.onMove?.(cx, cy, rect);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch" || (fine && !fine.matches)) return;
      cx = e.clientX;
      cy = e.clientY;
      if (!queued) {
        queued = true;
        frame.read(apply);
      }
    };
    const leave = () => {
      own.x.set(0);
      own.y.set(0);
      callbacks.current.onLeave?.();
    };
    const stale = () => (rect = null);
    el.addEventListener("pointermove", move, { passive: true });
    el.addEventListener("pointerleave", leave);
    window.addEventListener("scroll", stale, { passive: true, capture: true });
    window.addEventListener("resize", stale);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      window.removeEventListener("scroll", stale, { capture: true });
      window.removeEventListener("resize", stale);
      own.x.set(0);
      own.y.set(0);
    };
  }, [ref, enabled, own]);

  return own;
}
