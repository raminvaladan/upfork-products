"use client";

import { animate, motion, useMotionValue, type MotionValue } from "motion/react";
import * as React from "react";

/**
 * The material, bottom to top: smoked glass (the only backdrop blur), grain against banding, a soft highlight that
 * follows the pointer, and a 1px gradient border drawn as an SVG stroke so it never thins round the corners.
 * The shadow lives outside the shell (see .vs-shadow) so nothing blurs or clips it.
 */
export function GlassLayers({ sheen }: { sheen: Sheen }) {
  const raw = React.useId();
  const id = `vs-border-${raw.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <>
      <div className="vs-glass" aria-hidden="true" />
      <div className="vs-grain" aria-hidden="true" />
      <div className="vs-sheen" aria-hidden="true">
        <motion.div className="vs-sheen__spot" style={{ x: sheen.x, y: sheen.y, opacity: sheen.opacity }} />
      </div>
      <svg className="vs-border" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0.55" y2="1">
            <stop offset="0" style={{ stopColor: "var(--vs-border-hi)" }} />
            <stop offset="0.3" style={{ stopColor: "var(--vs-border-mid)" }} />
            <stop offset="1" style={{ stopColor: "var(--vs-border-lo)" }} />
          </linearGradient>
        </defs>
        <rect className="vs-border__rect" stroke={`url(#${id})`} />
      </svg>
    </>
  );
}

export type Sheen = { x: MotionValue<number>; y: MotionValue<number>; opacity: MotionValue<number> };

/** Pointer sheen: eased toward the pointer in one rAF loop, driven by motion values (no React renders). */
export function useSheen(target: React.RefObject<HTMLElement | null>, enabled: boolean): Sheen {
  const x = useMotionValue(140);
  const y = useMotionValue(-200);
  const opacity = useMotionValue(0);

  React.useEffect(() => {
    const el = target.current;
    if (!el || !enabled) return;
    let raf = 0;
    let tx = x.get();
    let ty = y.get();
    let fade: { stop(): void } | undefined;
    let first = true;

    const tick = () => {
      const cx = x.get();
      const cy = y.get();
      const nx = cx + (tx - cx) * 0.12;
      const ny = cy + (ty - cy) * 0.12;
      x.set(nx);
      y.set(ny);
      raf = Math.abs(tx - nx) + Math.abs(ty - ny) > 0.3 ? requestAnimationFrame(tick) : 0;
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      const r = el.getBoundingClientRect();
      tx = e.clientX - r.left;
      ty = e.clientY - r.top;
      if (first) {
        // Enter where the pointer is, then follow: no glide in from the last place it left.
        x.set(tx);
        y.set(ty);
        first = false;
        fade?.stop();
        fade = animate(opacity, 1, { duration: 0.3, ease: "easeOut" });
      }
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const onLeave = () => {
      first = true;
      fade?.stop();
      fade = animate(opacity, 0, { duration: 0.3, ease: "easeOut" });
    };
    el.addEventListener("pointermove", onMove, { passive: true });
    el.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      fade?.stop();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
    };
  }, [target, enabled, x, y, opacity]);

  return { x, y, opacity };
}

/** The 1px divider that is brightest in its middle and fades to nothing at both ends. */
export function GlowDivider({ className }: { className?: string }) {
  return <div className={className ? `vs-divider ${className}` : "vs-divider"} aria-hidden="true" />;
}
