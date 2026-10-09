"use client";

import type { MotionValue } from "motion/react";
import { useEffect, type RefObject } from "react";

/**
 * Plays a video only while `isActive()` and the carousel is at least half in view; pauses it otherwise. Re-checks
 * whenever any of the given motion values changes (the active index, the share in view), so nothing re-renders.
 */
export function useInViewPlayback(
  video: RefObject<HTMLVideoElement | null>,
  isActive: () => boolean,
  watch: MotionValue<number>[],
  inView: MotionValue<number>,
  enabled = true,
) {
  useEffect(() => {
    if (!enabled) return;
    const check = () => {
      const el = video.current;
      if (!el) return;
      const should = isActive() && inView.get() >= 0.5 && !document.hidden;
      if (should && el.paused) el.play().catch(() => {});
      else if (!should && !el.paused) el.pause();
    };
    check();
    const offs = [...watch, inView].map((mv) => mv.on("change", check));
    document.addEventListener("visibilitychange", check);
    return () => {
      offs.forEach((off) => off());
      document.removeEventListener("visibilitychange", check);
    };
    // `isActive` reads live values; the subscriptions are what keep this current.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [video, inView, enabled, ...watch]);
}
