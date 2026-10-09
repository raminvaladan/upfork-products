"use client";

import { useEffect, useState, type RefObject } from "react";
import type { LightfallHandle } from "../types";

/**
 * What adaptive quality is doing right now, read every `intervalMs` (for a stats readout or a tuning panel). The
 * governor itself runs inside the render loop (gl/engine.ts): a 60-frame average over 18.5 ms steps the scene's
 * resolution down (1.0 → 0.85 → 0.7 → 0.55 of CSS pixels, bloom 5 → 3 mips); 3 s of on-time frames steps it back up,
 * and a step up that fails is not tried again for 30 s.
 */
export function useAdaptiveQuality(ref: RefObject<LightfallHandle | null>, intervalMs = 500) {
  const [reading, setReading] = useState({ fps: 0, scale: 0, gpuMs: 0 });
  useEffect(() => {
    const id = window.setInterval(() => {
      const h = ref.current;
      if (h) setReading({ fps: h.getFPS(), scale: h.getRenderScale(), gpuMs: h.getGpuMs() });
    }, intervalMs);
    return () => clearInterval(id);
  }, [ref, intervalMs]);
  return reading;
}
