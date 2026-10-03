"use client";

import { useEffect, useRef } from "react";
import type { BlackHoleApi, BlackHoleStats } from "./engine/engine";
import { prepareBlackHole } from "./engine/prepare";
import type { BlackHoleSettings } from "./engine/settings";

// As soon as this module runs in the browser (not when the box first mounts), start the render worker and fetch the
// engine: the GPU context, the shaders and the light paths are then ready, or nearly, by the time the box mounts.
const loadEngine = () => import("./engine/engine");
if (typeof window !== "undefined") {
  prepareBlackHole();
  void loadEngine().catch(() => {});
}

type BlackHoleProps = {
  /** Overrides for the defaults in engine/settings.ts; later changes are applied live. */
  settings?: Partial<BlackHoleSettings>;
  /** Trade resolution for a steady frame rate on slower GPUs (default true). */
  adaptive?: boolean;
  /** Open with the intro: stars, then the disk lighting up from the inside out (default true). */
  intro?: boolean;
  /** Swing the camera a little toward a mouse or pen pointer (default true; never on touch). */
  parallax?: boolean;
  /** Earliest first frame in ms after the page started loading, e.g. once the words have come in. */
  startAfter?: number;
  className?: string;
  /** The running engine, for panels that tune it. */
  onReady?: (api: BlackHoleApi) => void;
  onStats?: (stats: BlackHoleStats) => void;
};

/**
 * A live, ray-traced black hole: light bends round it, the disk turns (inner gas faster than outer), gold dust
 * orbits it and the stars behind are lensed. three.js loads after the page has painted; without WebGL 2 the box
 * simply stays black. Rendering pauses while the box is off screen or the tab is hidden. With
 * prefers-reduced-motion it draws one still frame: no intro, no swing.
 */
export function BlackHole({
  settings,
  adaptive = true,
  intro = true,
  parallax = true,
  startAfter = 0,
  className,
  onReady,
  onStats,
}: BlackHoleProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<BlackHoleApi | null>(null);
  const settingsRef = useRef(settings);
  const optionsRef = useRef({ adaptive, intro, parallax, startAfter });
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
    const { adaptive, intro, parallax, startAfter } = optionsRef.current;
    let disposed = false;
    let onScreen = true;
    const sync = () => apiRef.current?.setActive(onScreen && !document.hidden);

    loadEngine()
      .then(({ createBlackHole }) => {
        if (disposed) return;
        try {
          const api = createBlackHole(box, {
            settings: settingsRef.current,
            adaptive,
            intro,
            startAfter,
            reduced,
            onStats: (s) => onStatsRef.current?.(s),
            // no WebGL 2: keep the box empty (whatever is behind it shows)
            onError: (message) => console.warn("Black hole: WebGL 2 is not available, showing the fallback.", message),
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

    // the camera leans toward the pointer while it is over the box, and settles back when it leaves
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const swing = parallax && fine && !reduced;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = box.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      if (!inside) {
        apiRef.current?.setPointer(0, 0);
        return;
      }
      apiRef.current?.setPointer(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    };
    const onLeave = () => apiRef.current?.setPointer(0, 0);
    if (swing) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }

    return () => {
      disposed = true;
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      if (swing) {
        window.removeEventListener("pointermove", onMove);
        document.documentElement.removeEventListener("pointerleave", onLeave);
      }
      apiRef.current?.dispose();
      apiRef.current = null;
    };
  }, []);

  // the box is sized and positioned by className (e.g. "absolute inset-0"); the canvas fills it. Until it has drawn,
  // whatever is behind the box shows (the hero's own background)
  return <div ref={boxRef} className={className} style={{ overflow: "hidden" }} aria-hidden />;
}
