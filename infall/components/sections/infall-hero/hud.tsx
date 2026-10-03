"use client";

import { useEffect, useRef } from "react";
import type { BlackHoleApi } from "@/components/black-hole/engine/engine";

/**
 * The readouts in the bottom corners. The left one is live: the camera's inclination follows the pointer swing,
 * and the disk's rotation rises while the main button is hovered. It writes straight into the DOM a few times a
 * second, so React never re-renders for it.
 */
export function Hud({ label, scrollCue, api }: { label?: string; scrollCue?: string; api: BlackHoleApi | null }) {
  const valueRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!api) return;
    let raf = 0;
    let last = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (now - last < 120 || !valueRef.current) return;
      last = now;
      const v = api.getView();
      valueRef.current.textContent = `Inclination ${v.inclination.toFixed(1)}° · Rotation ×${(1 + 1.4 * v.boost).toFixed(2)}`;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [api]);

  return (
    <>
      <p className="ifh-hud ifh-hud-left" aria-hidden>
        {label && <span>{label}</span>}
        <span ref={valueRef}>Inclination 84.5° · Rotation ×1.00</span>
      </p>
      {scrollCue && (
        <p className="ifh-hud ifh-hud-right" aria-hidden>
          {scrollCue}
          <i />
        </p>
      )}
    </>
  );
}
