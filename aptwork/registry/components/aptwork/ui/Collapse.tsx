"use client";

import { useRef, useState, type ReactNode } from "react";
import { gsap, useGSAP } from "@/lib/aptwork/gsap";
import { cn } from "@/lib/aptwork/cn";

/** Animates its height between 0 and its content's height whenever `open` changes. */
export function Collapse({
  open,
  children,
  className,
  duration = 0.5,
  ease = "power2.inOut",
  id,
}: {
  open: boolean;
  children: ReactNode;
  className?: string;
  duration?: number;
  ease?: string;
  id?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const first = useRef(true);
  const [initiallyOpen] = useState(open);

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (first.current) {
        first.current = false;
        gsap.set(el, { height: open ? "auto" : 0, overflow: "hidden" });
        return;
      }
      gsap.killTweensOf(el);
      if (open) {
        gsap.fromTo(
          el,
          { height: el.offsetHeight, overflow: "hidden" },
          { height: "auto", duration: reduced ? 0 : duration, ease, clearProps: "overflow" },
        );
      } else {
        gsap.to(el, { height: 0, overflow: "hidden", duration: reduced ? 0 : duration, ease });
      }
    },
    { dependencies: [open] },
  );

  return (
    <div
      ref={ref}
      id={id}
      className={cn("overflow-hidden", className)}
      style={initiallyOpen ? undefined : { height: 0 }}
      inert={!open}
    >
      {children}
    </div>
  );
}
