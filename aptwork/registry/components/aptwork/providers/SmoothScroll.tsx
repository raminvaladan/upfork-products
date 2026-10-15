"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { ReactLenis, type LenisRef } from "lenis/react";
import { gsap, ScrollTrigger } from "@/lib/aptwork/gsap";

/**
 * Lenis smooth scrolling driven by GSAP's ticker, so ScrollTrigger and the smoothed scroll position
 * always agree. Reduced-motion visitors get native scrolling.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const lenisRef = useRef<LenisRef>(null);

  useEffect(() => {
    document.documentElement.classList.add("js");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) lenisRef.current?.lenis?.destroy();

    const update = (time: number) => lenisRef.current?.lenis?.raf(time * 1000);
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);

    const lenis = lenisRef.current?.lenis;
    const onScroll = () => ScrollTrigger.update();
    lenis?.on("scroll", onScroll);

    // Images and fonts keep moving the layout for a moment after load: re-measure a few times.
    let runs = 0;
    const timer = window.setInterval(() => {
      ScrollTrigger.sort();
      ScrollTrigger.refresh();
      if (++runs >= 3) window.clearInterval(timer);
    }, 1500);

    return () => {
      gsap.ticker.remove(update);
      lenis?.off("scroll", onScroll);
      window.clearInterval(timer);
    };
  }, []);

  return (
    <ReactLenis root ref={lenisRef} options={{ autoRaf: false, lerp: 0.1, smoothWheel: true, anchors: true }}>
      {children}
    </ReactLenis>
  );
}
