"use client";

import { useMotionValueEvent, useScroll, useTransform } from "motion/react";
import { useEffect, useRef, type RefObject } from "react";

/**
 * The hero leaving the screen: progress 0..1 over its own height. Returns motion values for the content (rises 80 px
 * and fades) and the background (drifts down a third as fast, so the next section slides over it), and reports the
 * progress to the shader (horizon up, floor faster, exposure down). Transform and opacity only: no layout, no jank.
 */
export function useScrollReact(target: RefObject<HTMLElement | null>, enabled: boolean, onProgress: (p: number) => void) {
  const on = useRef(enabled);
  const cb = useRef(onProgress);
  useEffect(() => {
    on.current = enabled;
    cb.current = onProgress;
  });
  const { scrollYProgress } = useScroll({ target, offset: ["start start", "end start"] });
  const p = useTransform(scrollYProgress, (v) => (on.current ? Math.min(1, Math.max(0, v)) : 0));
  const contentY = useTransform(p, (v) => v * -80);
  const contentOpacity = useTransform(p, (v) => Math.max(0, 1 - v * 1.2));
  const bgY = useTransform(p, (v) => `${v * 30}%`);
  useMotionValueEvent(p, "change", (v) => cb.current(v));
  return { contentY, contentOpacity, bgY };
}
