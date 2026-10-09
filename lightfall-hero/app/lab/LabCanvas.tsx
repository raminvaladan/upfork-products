"use client";

import { useEffect, useRef, useState } from "react";
import type { EngineHandle } from "@/components/lightfall-hero/gl/proxy";
import { LightfallCanvas } from "@/components/lightfall-hero/LightfallCanvas";
import type { LightfallHandle, LightfallQuality, LightfallTheme } from "@/components/lightfall-hero/types";

type LabWindow = Window & { lightfall?: { current: LightfallHandle | null }; lightfallEngine?: EngineHandle; lightfallReady?: boolean };

/**
 * The shader alone, full screen: for tuning, profiling, the posters (scripts/render-poster.ts) and the visual tests.
 * Query: ?palette=ledger&theme=light&center=0.62&interval=4&density=0.6&intensity=0.7&quality=medium&still=40&main
 * `still` pins every clock at that many seconds, so the frame is the same every time; `main` renders on the main
 * thread instead of a worker (profiling reaches the uniforms then). window.lightfall is the handle,
 * window.lightfallEngine the engine, window.lightfallReady turns true on the first frame.
 */
export function LabCanvas() {
  const handle = useRef<LightfallHandle>(null);
  const [q, setQ] = useState<URLSearchParams | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the query is only readable after mount
    setQ(new URLSearchParams(location.search));
    (window as LabWindow).lightfall = handle;
  }, []);
  if (!q) return null;
  const num = (k: string, d: number) => (q.has(k) ? Number(q.get(k)) : d);
  const still = q.has("still") ? num("still", 40) : null;
  const theme = (q.get("theme") as LightfallTheme) ?? "dark";
  return (
    <main className="fixed inset-0" data-lf-theme={theme}>
      <LightfallCanvas
        ref={handle}
        palette={q.get("palette") ?? "tidewater"}
        theme={theme}
        center={num("center", 0.5)}
        intensity={num("intensity", 0.7)}
        density={num("density", 0.6)}
        speed={num("speed", 1)}
        horizon={num("horizon", 0.57)}
        columnWidth={num("column", 0.34)}
        blockInterval={still === null ? num("interval", 12) : 0}
        interact={still === null}
        quality={(q.get("quality") as LightfallQuality) ?? (still === null ? "auto" : "high")}
        offscreen={!q.has("main")}
        onEngine={(e) => {
          (window as LabWindow).lightfallEngine = e;
          if (still !== null) e.freeze(still);
        }}
        onStatus={(s) => ((window as LabWindow).lightfallReady = s === "ready")}
      />
    </main>
  );
}
