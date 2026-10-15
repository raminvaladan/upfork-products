"use client";

import { animate, useMotionValue, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

/**
 * Counts up to `value` on first show; later changes glide from the old value (the "rolling" total).
 * Formatting is the caller's (money, percent, duration…). Respects reduced motion.
 */
export function AnimatedNumber({ value, format, duration = 0.9, className }: { value: number; format: (n: number) => string; duration?: number; className?: string }) {
  const reduce = useReducedMotion();
  const mv = useMotionValue(0);
  const [shown, setShown] = useState(reduce ? value : 0);
  const first = useRef(true);
  useEffect(() => {
    if (reduce) return;
    const controls = animate(mv, value, {
      duration: first.current ? duration : 0.45,
      ease: [0.2, 0.8, 0.2, 1],
      onUpdate: (v) => setShown(v),
    });
    first.current = false;
    return () => controls.stop();
  }, [value, reduce, mv, duration]);
  return <span className={className}>{format(reduce ? value : shown)}</span>;
}
