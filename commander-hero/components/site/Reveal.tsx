"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";

/**
 * Marks its element with data-inview the first time a quarter of it is on screen; CSS takes it from there (lines
 * that draw, steps that light up in turn). Without JavaScript, or under reduced motion, everything simply shows.
 */
export function Reveal({
  as: Tag = "div",
  className,
  threshold = 0.25,
  children,
}: {
  as?: ElementType;
  className?: string;
  threshold?: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Already on screen, or reduced motion: show it as it is, with no entrance.
    const r = el.getBoundingClientRect();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || (r.top < window.innerHeight && r.bottom > 0)) return;
    el.setAttribute("data-reveal", "");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        el.setAttribute("data-inview", "");
        io.disconnect();
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return (
    <Tag ref={ref} className={className}>
      {children}
    </Tag>
  );
}
