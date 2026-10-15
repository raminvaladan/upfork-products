"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/aptwork/gsap";
import { useMediaQuery } from "@/lib/aptwork/hooks";
import { cn } from "@/lib/aptwork/cn";

type Logo = { src: string; alt: string };

/**
 * "Trusted by" logos as a row of slot-machine windows: each column rolls to its next logo, holds,
 * and the columns follow each other a beat apart. Plays only while on screen.
 */
export function LogoSlots({ logos, className }: { logos: Logo[]; className?: string }) {
  const wide = useMediaQuery("(min-width: 640px)");
  const count = wide ? 4 : 3;
  const perColumn = Math.max(2, Math.ceil(logos.length / count));
  const columns = Array.from({ length: count }, (_, i) => logos.slice(i * perColumn, i * perColumn + perColumn)).filter(
    (c) => c.length,
  );
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cols = Array.from(root.querySelectorAll<HTMLElement>("[data-slot-column]"));
    const timelines = cols.map((col, a) => {
      const items = col.children.length;
      const tl = gsap.timeline({ repeat: -1, yoyo: true, delay: 0.3 * a, paused: true, defaults: { ease: "power1.inOut", duration: 0.85 } });
      for (let t = 0; t < items; t++) {
        tl.to(col, { yPercent: (-100 / items) * t });
        tl.add(() => {}, `+=${0.85 * cols.length + 1.5}`);
      }
      return tl;
    });
    const io = new IntersectionObserver(([entry]) => {
      timelines.forEach((tl) => (entry.isIntersecting ? tl.play() : tl.pause()));
    });
    io.observe(root);
    return () => {
      io.disconnect();
      timelines.forEach((tl) => tl.kill());
      cols.forEach((c) => gsap.set(c, { clearProps: "transform" }));
    };
  }, [count]);

  return (
    <div ref={rootRef} className={cn("flex w-full items-center justify-between gap-4", className)}>
      {columns.map((col, i) => (
        <div key={i} className="flex h-12 w-28 flex-col overflow-hidden lg:w-32">
          <div data-slot-column className="flex flex-col">
            {col.map((logo) => (
              <div key={logo.src} className="flex h-12 w-full flex-none items-center justify-center">
                <img src={logo.src} alt={logo.alt} className="h-auto max-h-6 w-auto max-w-full object-contain opacity-60" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
