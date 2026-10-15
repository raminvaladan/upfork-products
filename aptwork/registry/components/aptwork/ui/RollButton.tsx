"use client";

import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from "react";
import { cn } from "@/lib/aptwork/cn";
import { useReducedMotion } from "@/lib/aptwork/hooks";

type Variant = "fire" | "light" | "glass";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, { background: string; text: string; hoverText: string; dot: string; border?: string }> = {
  fire: {
    background: "linear-gradient(30deg, var(--color-fire-400), #ff0c00)",
    text: "#ffffff",
    hoverText: "#120a06",
    dot: "#ffffff",
  },
  light: { background: "#ffffff", text: "#111111", hoverText: "#ffffff", dot: "#0a080f" },
  glass: {
    background: "rgba(255,255,255,0.08)",
    text: "#ffffff",
    hoverText: "#120a06",
    dot: "#ffffff",
    border: "1px solid rgba(255,255,255,0.22)",
  },
};

const SIZES: Record<Size, string> = {
  sm: "h-9 gap-2 px-4 text-[14px]",
  md: "h-11 gap-2.5 px-5 text-[15px]",
  lg: "h-[52px] gap-3 px-7 text-[16px] max-md:h-12 max-md:px-6",
};
const DOT: Record<Size, string> = { sm: "size-[5px]", md: "size-1.5", lg: "size-[7px]" };

type Props = {
  children: string;
  href?: string;
  onClick?: (e: MouseEvent<HTMLElement>) => void;
  variant?: Variant;
  size?: Size;
  className?: string;
  type?: "button" | "submit";
  disabled?: boolean;
};

/**
 * Pill button: on hover a small dot floods the whole pill with its color and the label rolls up,
 * its twin rolling in from below in the contrasting color. Touch screens get a one-second flash.
 */
export function RollButton({ children, href, onClick, variant = "fire", size = "md", className, type = "button", disabled }: Props) {
  const [hovered, setHovered] = useState(false);
  const [coarse, setCoarse] = useState(false);
  const reduced = useReducedMotion();
  const timer = useRef<number | null>(null);
  const v = VARIANTS[variant];

  useEffect(() => {
    const mq = window.matchMedia("(hover: none)");
    const sync = () => setCoarse(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => {
      mq.removeEventListener("change", sync);
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, []);

  const transition = reduced ? "none" : "transform 0.6s var(--ease-roll), color 0.6s var(--ease-roll)";
  const letter = (ch: string): CSSProperties => ({
    display: "inline-block",
    whiteSpace: ch === " " ? "pre" : undefined,
    textShadow: "0 1.3em currentColor",
    transform: hovered ? "translateY(-1.3em) rotate(0.001deg)" : "translateY(0) rotate(0.001deg)",
    transition,
    willChange: "transform",
  });

  const handlers = {
    onMouseEnter: () => !coarse && setHovered(true),
    onMouseLeave: () => !coarse && setHovered(false),
    onFocus: () => setHovered(true),
    onBlur: () => setHovered(false),
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (coarse && e.pointerType !== "mouse") {
        if (timer.current) window.clearTimeout(timer.current);
        setHovered(true);
        timer.current = window.setTimeout(() => setHovered(false), 1000);
      }
    },
  };

  const inner = (
    <>
      <span aria-hidden className={cn("relative z-10 flex shrink-0 items-center justify-center", DOT[size])}>
        <span
          className="absolute inset-0 rounded-full"
          style={{
            background: v.dot,
            transform: hovered ? "scale(150)" : "scale(1)",
            transition: reduced ? "none" : "transform 0.5s var(--ease-flood)",
          }}
        />
      </span>
      <span aria-hidden className="invisible block h-[1.3em] leading-[1.3]">
        {children}
      </span>
      <span
        aria-hidden
        className="absolute top-1/2 left-1/2 z-20 block h-[1.3em] -translate-x-1/2 -translate-y-1/2 overflow-hidden"
      >
        <span className="block leading-[1.3]">
          {[...children].map((ch, i) => (
            <span key={i} style={letter(ch)}>
              {ch}
            </span>
          ))}
        </span>
      </span>
      <span aria-hidden className={cn("block shrink-0", DOT[size])} />
    </>
  );

  const shared = {
    "aria-label": children,
    className: cn(
      "group relative isolate inline-flex w-fit items-center justify-center overflow-hidden rounded-full font-medium whitespace-nowrap select-none",
      "shadow-[inset_0_1px_1px_#ffffff40]",
      SIZES[size],
      disabled && "pointer-events-none opacity-60",
      className,
    ),
    style: { background: v.background, color: hovered ? v.hoverText : v.text, border: v.border, transition: reduced ? undefined : "color .6s var(--ease-roll)" } as CSSProperties,
    ...handlers,
  };

  if (href) {
    return (
      <a href={href} onClick={onClick} {...shared}>
        {inner}
      </a>
    );
  }
  return (
    <button type={type} onClick={onClick} disabled={disabled} {...shared}>
      {inner}
    </button>
  );
}
