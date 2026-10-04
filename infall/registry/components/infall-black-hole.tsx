"use client";

import { useEffect, useRef, useState } from "react";
import type { BlackHoleApi, BlackHoleStats } from "@/components/infall-engine";
import { prepareBlackHole } from "@/components/infall-prepare";
import type { BlackHoleSettings } from "@/components/infall-settings";
import { BlackHoleStandIn } from "@/components/infall-stand-in";

/** How often a black hole starts again after the GPU took its context away, before it keeps the drawing. */
const MAX_RESTARTS = 3;

// As soon as this module runs in the browser (not when the box first mounts), start the render worker and fetch the
// engine: the GPU context, the shaders and the light paths are then ready, or nearly, by the time the box mounts.
const loadEngine = () => import("@/components/infall-engine");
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
 * orbits it and the stars behind are lensed. three.js loads after the page has painted. Without WebGL 2 the box
 * shows a drawing of it instead, framed the same way; if the GPU takes the context away (a driver reset, the laptop
 * waking), the drawing stands in while it starts again. Rendering pauses while the box is off screen or the tab is
 * hidden. With prefers-reduced-motion it draws one still frame: no intro, no swing.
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
  // the drawing shows until the first frame, and whenever there's no live picture to show
  const [standIn, setStandIn] = useState(false);
  // bumped to start a new black hole after the GPU took the context away
  const [generation, setGeneration] = useState(0);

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
    let restart = 0;
    const sync = () => apiRef.current?.setActive(onScreen && !document.hidden);
    const failed = (message: unknown) => {
      if (disposed) return;
      console.warn("Black hole: WebGL 2 isn't available here; showing a drawing of it instead.", message);
      setStandIn(true);
    };

    loadEngine()
      .then(({ createBlackHole }) => {
        if (disposed) return;
        try {
          const api = createBlackHole(box, {
            settings: settingsRef.current,
            adaptive,
            // after a lost context it comes straight back, fully lit
            intro: intro && generation === 0,
            startAfter: generation === 0 ? startAfter : 0,
            reduced,
            onStats: (s) => onStatsRef.current?.(s),
            onFirstFrame: () => !disposed && setStandIn(false),
            onError: failed,
            onLost: () => {
              if (disposed) return;
              setStandIn(true);
              if (generation < MAX_RESTARTS) restart = window.setTimeout(() => setGeneration(generation + 1), 1500);
            },
          });
          apiRef.current = api;
          sync();
          onReadyRef.current?.(api);
        } catch (err) {
          failed(err);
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
      window.clearTimeout(restart);
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      if (swing) {
        window.removeEventListener("pointermove", onMove);
        document.documentElement.removeEventListener("pointerleave", onLeave);
      }
      apiRef.current?.dispose();
      apiRef.current = null;
    };
  }, [generation]);

  // The box is sized and positioned by className (e.g. "absolute inset-0"); the canvas fills it. Until the first
  // frame, whatever is behind the box shows (the hero's own background), or the drawing when it stands in.
  return (
    <div ref={boxRef} className={className} style={{ overflow: "hidden" }} aria-hidden>
      {standIn && <BlackHoleStandIn settings={settings} />}
    </div>
  );
}
