"use client";

import { useEffect, useRef } from "react";
import type { BlackHoleApi, BlackHoleStats } from "./engine/engine";
import type { BlackHoleSettings } from "./engine/settings";

type BlackHoleProps = {
  /** Overrides for the defaults in engine/settings.ts; later changes are applied live. */
  settings?: Partial<BlackHoleSettings>;
  /** Trade resolution for a steady frame rate on slower GPUs (default true). */
  adaptive?: boolean;
  className?: string;
  /** The running engine, for panels that tune it. */
  onReady?: (api: BlackHoleApi) => void;
  onStats?: (stats: BlackHoleStats) => void;
};

/**
 * A live, ray-traced black hole: light bends round it, the disk turns (inner gas faster than outer) and the stars
 * behind are lensed. three.js loads after the page has painted; without WebGL 2 the box simply stays black.
 * Rendering pauses while the box is off screen or the tab is hidden.
 */
export function BlackHole({ settings, adaptive = true, className, onReady, onStats }: BlackHoleProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<BlackHoleApi | null>(null);
  const settingsRef = useRef(settings);
  const adaptiveRef = useRef(adaptive);
  const onReadyRef = useRef(onReady);
  const onStatsRef = useRef(onStats);

  useEffect(() => {
    onReadyRef.current = onReady;
    onStatsRef.current = onStats;
  }, [onReady, onStats]);

  useEffect(() => {
    settingsRef.current = settings;
    if (settings) apiRef.current?.setSettings(settings);
  }, [settings]);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let disposed = false;
    let onScreen = true;
    const sync = () => apiRef.current?.setActive(onScreen && !document.hidden);

    import("./engine/engine")
      .then(({ createBlackHole }) => {
        if (disposed) return;
        try {
          const api = createBlackHole(box, {
            settings: settingsRef.current,
            adaptive: adaptiveRef.current,
            reduced,
            onStats: (s) => onStatsRef.current?.(s),
          });
          apiRef.current = api;
          sync();
          onReadyRef.current?.(api);
        } catch (err) {
          // no WebGL 2: keep the plain black box
          console.warn("Black hole: WebGL 2 is not available, showing the fallback.", err);
        }
      })
      .catch(() => {});

    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    io.observe(box);
    document.addEventListener("visibilitychange", sync);

    return () => {
      disposed = true;
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      apiRef.current?.dispose();
      apiRef.current = null;
    };
  }, []);

  // the box is sized and positioned by className (e.g. "absolute inset-0"); the canvas fills it
  return <div ref={boxRef} className={className} style={{ overflow: "hidden", background: "#000" }} aria-hidden />;
}
