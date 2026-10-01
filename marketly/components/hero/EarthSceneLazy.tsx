"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

/*
 * The Earth is the heaviest thing on the page (three.js, four textures, shader compiles). It loads in a chunk of
 * its own and mounts once the browser has had an idle moment after the first paint, so the headline, the header
 * and the rest of the page are interactive first. Until then the stage is simply black, which is its background
 * anyway.
 */
const EarthScene = dynamic(() => import("./EarthScene").then((m) => m.EarthScene), { ssr: false, loading: () => null });

type Props = { active?: boolean; className?: string };

export function EarthSceneLazy(props: Props) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const start = () => {
      if (!cancelled) setReady(true);
    };
    const w = window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback) {
      const id = w.requestIdleCallback(start, { timeout: 1500 });
      return () => {
        cancelled = true;
        w.cancelIdleCallback?.(id);
      };
    }
    const id = window.setTimeout(start, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(id);
    };
  }, []);

  if (!ready) return <div className={props.className} aria-hidden />;
  return <EarthScene {...props} />;
}
