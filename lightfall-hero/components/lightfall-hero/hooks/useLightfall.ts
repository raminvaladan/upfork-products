"use client";

import { useMemo, useRef } from "react";
import type { LightfallHandle } from "../types";

/**
 * Imperative control without juggling refs:
 *
 *   const lf = useLightfall();
 *   socket.onmessage = (trade) => lf.pulse(Math.min(1, trade.size / 10));
 *   return <LightfallHero ref={lf.ref} … />;
 *
 * Every method is safe to call before the hero has mounted (it does nothing then).
 */
export function useLightfall() {
  const ref = useRef<LightfallHandle>(null);
  return useMemo(
    () => ({
      ref,
      pulse: (strength?: number, x?: number) => ref.current?.pulse(strength, x),
      setPalette: (id: string, options?: { duration?: number }) => ref.current?.setPalette(id, options),
      block: () => ref.current?.block(),
      pause: () => ref.current?.pause(),
      resume: () => ref.current?.resume(),
      getFPS: () => ref.current?.getFPS() ?? 0,
      getRenderScale: () => ref.current?.getRenderScale() ?? 0,
    }),
    [],
  );
}
