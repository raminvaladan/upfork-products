"use client";

import { motion, type MotionValue } from "motion/react";
import { useEffect, useSyncExternalStore, type RefObject } from "react";
import { createPortal } from "react-dom";
import type { CursorMode } from "./engine/useCarouselEngine";
import { useDragCursor } from "./hooks/useDragCursor";
import { copyVars } from "./portal-vars";

const subscribe = () => () => {};

/** The pill that replaces the pointer over the cards on wide screens with a mouse: "Drag", "← →", "Open". */
export function DragCursor({
  values,
  isEnabled,
  varsFrom,
}: {
  values: { cursorX: MotionValue<number>; cursorY: MotionValue<number>; cursorMode: MotionValue<CursorMode> };
  isEnabled: () => boolean;
  /** The carousel's root, for its fonts. */
  varsFrom?: RefObject<Element | null>;
}) {
  const { ref, x, y } = useDragCursor(values, isEnabled);
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  useEffect(() => copyVars(varsFrom?.current, ref.current), [mounted, varsFrom, ref]);
  if (!mounted) return null;
  return createPortal(
    <motion.div ref={ref} className="dc-cursor" data-mode="hidden" style={{ x, y }} aria-hidden>
      <div className="dc-cursor-pill">
        <span className="dc-cursor-label" data-for="drag">
          Drag
        </span>
        <span className="dc-cursor-label" data-for="dragging">
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 4 2 8l4 4" />
          </svg>
          <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="m10 4 4 4-4 4" />
          </svg>
        </span>
        <span className="dc-cursor-label" data-for="open">
          Open
        </span>
      </div>
    </motion.div>,
    document.body,
  );
}
