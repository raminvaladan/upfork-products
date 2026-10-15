"use client";

import { MousePointerClick } from "lucide-react";
import { useRef } from "react";
import { gsap } from "@/lib/aptwork/gsap";

/** A full-size link with a tooltip that follows the cursor and a click glyph in the corner. */
export function HintArea({ href, text, label }: { href: string; text: string; label: string }) {
  const rootRef = useRef<HTMLAnchorElement>(null);
  const tipRef = useRef<HTMLSpanElement>(null);

  return (
    <a
      ref={rootRef}
      href={href}
      aria-label={label}
      className="absolute inset-0 z-30 block"
      onMouseMove={(e) => {
        const rect = rootRef.current!.getBoundingClientRect();
        gsap.to(tipRef.current, { left: 15 + (e.clientX - rect.left), top: 15 + (e.clientY - rect.top), duration: 0.1 });
      }}
      onMouseEnter={(e) => {
        const rect = rootRef.current!.getBoundingClientRect();
        gsap.set(tipRef.current, { left: 15 + (e.clientX - rect.left), top: 15 + (e.clientY - rect.top) });
        gsap.to(tipRef.current, { delay: 0.1, autoAlpha: 1, duration: 0.2 });
      }}
      onMouseLeave={() => gsap.to(tipRef.current, { autoAlpha: 0, duration: 0.2 })}
    >
      <span
        ref={tipRef}
        aria-hidden
        className="pointer-events-none invisible absolute flex w-[190px] rounded-lg bg-[#464646] p-3.5 text-ap-xs leading-snug text-white opacity-0 shadow-xl [@media(hover:none)]:hidden"
      >
        {text}
      </span>
      <span aria-hidden className="absolute right-4 bottom-4 flex size-7 items-center justify-center rounded-full bg-white/20 backdrop-blur">
        <MousePointerClick size={15} className="text-white" />
      </span>
    </a>
  );
}
