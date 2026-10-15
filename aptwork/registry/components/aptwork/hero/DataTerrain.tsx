"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/aptwork/cn";
import { ScrollTrigger } from "@/lib/aptwork/gsap";
import { PALETTES, type PaletteName } from "./terrain/palettes";
import type { TerrainApi, TerrainGlow } from "./terrain/scene";

/**
 * The hero's 3D scene: a landscape of light made of rows of dots that flows toward the viewer, a
 * glowing peak, data pins that shoot up from the surface like runs firing, and sparks rising off
 * the ridge. The field bulges under the pointer. three.js is loaded after the page has painted;
 * without WebGL only the soft light behind the peak remains.
 */
export function DataTerrain({ play, palette = "ember", className }: { play: boolean; palette?: PaletteName; className?: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<TerrainApi | null>(null);
  const playRef = useRef(play);
  const colors = PALETTES[palette];

  useEffect(() => {
    playRef.current = play;
    apiRef.current?.setPlay(play);
  }, [play]);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let disposed = false;

    const placeGlow = (g: TerrainGlow) => {
      const el = glowRef.current;
      if (!el) return;
      el.style.left = `${(g.x * 100).toFixed(2)}%`;
      el.style.top = `${(g.y * 100).toFixed(2)}%`;
      el.style.width = `${(g.size * 100).toFixed(2)}%`;
      el.style.opacity = "1";
    };

    import("./terrain/scene")
      .then(({ createTerrain }) => {
        if (disposed) return;
        try {
          const api = createTerrain(box, { palette: PALETTES[palette], reduced, onGlow: placeGlow });
          apiRef.current = api;
          api.setPlay(playRef.current);
        } catch {
          // no WebGL: keep the CSS light so the hero still has its glow
          placeGlow({ x: 0.68, y: 0.5, size: 0.62 });
        }
      })
      .catch(() => placeGlow({ x: 0.68, y: 0.5, size: 0.62 }));

    // pointer (the box itself lets clicks through to the text)
    const onMove = (e: PointerEvent) => {
      const r = box.getBoundingClientRect();
      const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      apiRef.current?.setPointer(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1), inside);
    };
    const onLeave = () => apiRef.current?.setPointer(0, 0, false);
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (fine && !reduced) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }

    // render only while the hero is on screen and the tab is visible
    let onScreen = true;
    const sync = () => apiRef.current?.setActive(onScreen && !document.hidden);
    const io = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    io.observe(box);
    document.addEventListener("visibilitychange", sync);

    // the camera glides in while the hero card shrinks
    const section = box.closest("section");
    const st = section
      ? ScrollTrigger.create({
          trigger: section,
          start: "top top",
          end: "bottom bottom",
          onUpdate: (self) => apiRef.current?.setScroll(self.progress),
        })
      : null;

    return () => {
      disposed = true;
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", sync);
      io.disconnect();
      st?.kill();
      apiRef.current?.dispose();
      apiRef.current = null;
    };
  }, [palette]);

  return (
    <div ref={boxRef} className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)} aria-hidden>
      <div
        ref={glowRef}
        className="absolute aspect-[1.25] -translate-x-1/2 -translate-y-1/2 opacity-0 transition-opacity duration-1000"
        style={{
          left: "68%",
          top: "50%",
          width: "62%",
          background: `radial-gradient(closest-side, ${colors.glow[0]}, ${colors.glow[1]} 48%, rgba(0,0,0,0) 100%)`,
        }}
      />
    </div>
  );
}
