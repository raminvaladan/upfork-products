"use client";

import { useRef, type ReactNode } from "react";
import { gsap, SplitText, useGSAP } from "@/lib/aptwork/gsap";
import { cn } from "@/lib/aptwork/cn";

type Props = {
  children: ReactNode;
  className?: string;
  /** Split into characters (headlines) or lines (paragraphs). */
  by?: "chars" | "lines";
  stagger?: number;
  duration?: number;
  delay?: number;
  /** While false nothing happens; flip it to true to play (used by the hero intro). */
  start?: boolean;
  /** Play when scrolled into view; false plays as soon as `start` is true. */
  onScroll?: boolean;
  scrollStart?: string;
  /** Tie the reveal to the scrollbar instead of playing it once. */
  scrub?: boolean;
  as?: "div" | "span";
};

/**
 * Splits its children with GSAP SplitText and lets each character (or line) rise out of a mask.
 * Fonts are awaited first so the lines are measured with the real typeface; the split re-runs on resize.
 */
export function TextReveal({
  children,
  className,
  by = "chars",
  stagger,
  duration = 0.6,
  delay = 0,
  start = true,
  onScroll = true,
  scrollStart = "top 85%",
  scrub = false,
  as = "div",
}: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const wrapper = ref.current;
      if (!wrapper || !start) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const targets = Array.from(wrapper.children) as HTMLElement[];
      if (!targets.length) return;

      let split: SplitText | null = null;
      let cancelled = false;

      const run = () => {
        if (cancelled || split) return;
        split = SplitText.create(targets, {
          type: by === "chars" ? "lines,words,chars" : "lines",
          mask: by === "chars" ? "chars" : "lines",
          charsClass: "tr-char",
          wordsClass: "tr-word",
          linesClass: "tr-line",
          reduceWhiteSpace: false,
          autoSplit: true,
          onSplit(self) {
            self.masks.forEach((m) => (m as HTMLElement).classList.add("tr-mask"));
            const parts = by === "chars" ? self.chars : self.lines;
            gsap.set(wrapper, { opacity: 1 });
            if (reduced) {
              gsap.set(parts, { yPercent: 0 });
              return gsap.fromTo(
                wrapper,
                { opacity: 0, y: 24 },
                {
                  opacity: 1,
                  y: 0,
                  duration: 0.8,
                  ease: "power2.out",
                  scrollTrigger: onScroll ? { trigger: wrapper, start: scrollStart, once: true } : undefined,
                },
              );
            }
            return gsap.fromTo(
              parts,
              { yPercent: 110 },
              {
                yPercent: 0,
                duration,
                delay,
                stagger: stagger ?? (by === "chars" ? 0.018 : 0.1),
                ease: "power3.out",
                scrollTrigger: onScroll
                  ? { trigger: wrapper, start: scrollStart, end: "bottom 60%", scrub: scrub ? 0.6 : false }
                  : undefined,
              },
            );
          },
        });
      };

      const timer = window.setTimeout(run, 400);
      document.fonts?.ready.then(() => {
        window.clearTimeout(timer);
        run();
      });

      return () => {
        cancelled = true;
        window.clearTimeout(timer);
        split?.revert();
      };
    },
    { scope: ref, dependencies: [start, by] },
  );

  const Tag = as;
  return (
    <Tag ref={ref} className={cn("js-reveal", className)}>
      {children}
    </Tag>
  );
}
