"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/lib/aptwork/hooks";
import { pluck } from "@/lib/aptwork/pluck";

/**
 * A hairline you can pluck: moving the cursor vertically across it bends it into a curve, and
 * leaving lets it ring back with a damped wobble (and a note, after the visitor has clicked once).
 */
export function StringLine({ color = "rgba(255,255,255,0.35)", sound = true }: { color?: string; sound?: boolean }) {
  const wrap = useRef<HTMLDivElement>(null);
  const path = useRef<SVGPathElement>(null);
  const offset = useRef(0);
  const raf = useRef<number | null>(null);
  const phase = useRef(Math.PI / 2);
  const reduced = useReducedMotion();

  const draw = (o: number) => {
    const w = wrap.current?.offsetWidth;
    if (!path.current || !w) return;
    path.current.setAttribute("d", `M 0 50 Q ${w * 0.5} ${50 + o} ${w} 50`);
  };

  useEffect(() => {
    draw(reduced ? 0 : offset.current);
    const onResize = () => draw(reduced ? 0 : offset.current);
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (raf.current != null) cancelAnimationFrame(raf.current);
    };
  }, [reduced]);

  const springBack = () => {
    draw(offset.current * Math.sin(phase.current));
    offset.current *= 0.95;
    phase.current += 0.5;
    if (Math.abs(offset.current) > 0.1) raf.current = requestAnimationFrame(springBack);
    else {
      phase.current = Math.PI / 2;
      offset.current = 0;
      draw(0);
    }
  };

  return (
    <div ref={wrap} className="w-full">
      <div className="string-line">
        <span
          className="string-hit"
          onMouseEnter={
            reduced
              ? undefined
              : () => {
                  if (raf.current != null) {
                    cancelAnimationFrame(raf.current);
                    phase.current = Math.PI / 2;
                  }
                }
          }
          onMouseMove={
            reduced
              ? undefined
              : (e) => {
                  offset.current = Math.max(-70, Math.min(70, offset.current + e.movementY / 2));
                  draw(offset.current);
                }
          }
          onMouseLeave={
            reduced
              ? undefined
              : () => {
                  if (raf.current != null) cancelAnimationFrame(raf.current);
                  if (sound) pluck(offset.current);
                  springBack();
                }
          }
        />
        <svg width="100%" height={100} aria-hidden>
          <path ref={path} style={{ stroke: color }} />
        </svg>
      </div>
    </div>
  );
}
