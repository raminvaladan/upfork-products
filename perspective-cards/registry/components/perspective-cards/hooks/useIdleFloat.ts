"use client";

import { cancelFrame, frame, type MotionValue } from "motion/react";
import { useEffect, useRef } from "react";

export type FloatTarget = {
  y: MotionValue<number>;
  r: MotionValue<number>;
  /** px and degrees. */
  amp: number;
  ampR: number;
  /** Seconds per cycle. */
  period: number;
  periodR: number;
  phase: number;
};

/**
 * Slow, independent sine drift written to MotionValues on motion's frame loop (so it composes with parallax and
 * hover instead of fighting a CSS transform). Runs only while `active` and the tab is visible; time resumes where it
 * paused, so nothing jumps.
 */
export function useIdleFloat(targets: () => Iterable<FloatTarget>, active: boolean) {
  const clock = useRef(0);
  const read = useRef(targets);
  useEffect(() => {
    read.current = targets;
  });

  useEffect(() => {
    if (!active || typeof document === "undefined") return;
    let running = false;
    const tick = ({ delta }: { delta: number }) => {
      clock.current += Math.min(delta, 50) / 1000;
      const t = clock.current;
      for (const f of read.current()) {
        f.y.set(f.amp * Math.sin((t / f.period) * Math.PI * 2 + f.phase));
        f.r.set(f.ampR * Math.sin((t / f.periodR) * Math.PI * 2 + f.phase * 1.7));
      }
    };
    const sync = () => {
      const want = document.visibilityState === "visible";
      if (want && !running) frame.update(tick, true);
      else if (!want && running) cancelFrame(tick);
      running = want;
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => {
      document.removeEventListener("visibilitychange", sync);
      cancelFrame(tick);
    };
  }, [active]);
}
