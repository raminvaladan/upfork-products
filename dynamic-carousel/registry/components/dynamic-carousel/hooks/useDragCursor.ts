"use client";

import { useMotionValueEvent, useSpring, type MotionValue } from "motion/react";
import { useRef } from "react";
import type { CursorMode } from "../engine/useCarouselEngine";

/** How the pill trails the pointer: close behind, never wobbling. */
export const CURSOR_SPRING = { stiffness: 400, damping: 30, mass: 0.6 };

/**
 * Drives the "Drag" pill from the engine's pointer values: spring-smoothed x/y, and the mode written straight to
 * the element's data-mode (the stylesheet scales it and swaps "Drag", "← →" and "Open"). Arriving from outside the
 * pill jumps to the pointer instead of flying across the page.
 */
export function useDragCursor(
  values: { cursorX: MotionValue<number>; cursorY: MotionValue<number>; cursorMode: MotionValue<CursorMode> },
  /** Read at every change: lets the pill step aside (narrow stage, touch, an open dialog) without a re-render. */
  isEnabled: () => boolean = () => true,
) {
  const ref = useRef<HTMLDivElement>(null);
  const x = useSpring(values.cursorX, CURSOR_SPRING);
  const y = useSpring(values.cursorY, CURSOR_SPRING);
  const last = useRef<CursorMode>("hidden");
  useMotionValueEvent(values.cursorMode, "change", (mode) => {
    const el = ref.current;
    const next = isEnabled() ? mode : "hidden";
    if (last.current === "hidden" && next !== "hidden") {
      x.jump(values.cursorX.get());
      y.jump(values.cursorY.get());
    }
    last.current = next;
    el?.setAttribute("data-mode", next);
  });
  return { ref, x, y };
}
