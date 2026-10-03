"use client";

import { useEffect, useId, useState, type CSSProperties, type RefObject } from "react";

type BeamSvgProps = {
  surface: "dark" | "light" | "auto";
  /** The button the beam runs around. Its border box is measured, so the beam follows the real border. */
  targetRef: RefObject<HTMLElement | null>;
  /** A rect the button flashes on press (Web Animations API). */
  flashRef: RefObject<SVGRectElement | null>;
  dualBeam: boolean;
};

/*
 * Every dash pattern sums to 100, the rect's pathLength, and starts with a zero-length dash and a gap of
 * 50 - length. The visible dash therefore always ends 50 units after the pattern's start: head, body and
 * tail share one leading edge, and a dash can grow or shrink (hover, loading) without its head moving.
 * Animating stroke-dashoffset from 0 to -100 moves that edge once around the real perimeter at constant
 * speed, unlike a rotating conic gradient, which races through the corners.
 */
const dash = {
  head:
    "[stroke-dasharray:0_47_3_50] group-data-[hover]/bb:group-data-[state=idle]/bb:[stroke-dasharray:0_46_4_50] " +
    "group-data-[state=loading]/bb:[stroke-dasharray:0_46_4_50]",
  body:
    "[stroke-dasharray:0_40_10_50] group-data-[hover]/bb:group-data-[state=idle]/bb:[stroke-dasharray:0_34_16_50] " +
    "group-data-[state=loading]/bb:[stroke-dasharray:0_28_22_50]",
  tail:
    "[stroke-dasharray:0_26_24_50] group-data-[hover]/bb:group-data-[state=idle]/bb:[stroke-dasharray:0_14_36_50] " +
    "group-data-[state=loading]/bb:[stroke-dasharray:0_8_42_50]",
};

const moving =
  "animate-bb-beam [animation-duration:var(--bb-duration)] [animation-delay:var(--bb-delay,0s)] " +
  "group-data-[offscreen]/bb:[animation-play-state:paused] transition-[stroke-dasharray] duration-500 ease-out";

/** The measured SVG layer that draws the beam, the focus ring and the state flashes on the border. */
/* The success and error flash, readable on each surface. */
const stateRing = {
  dark: "stroke-emerald-400 group-data-[state=error]/bb:stroke-red-400",
  light: "stroke-emerald-600 group-data-[state=error]/bb:stroke-red-600",
  auto:
    "stroke-emerald-600 group-data-[state=error]/bb:stroke-red-600 " +
    "dark:stroke-emerald-400 dark:group-data-[state=error]/bb:stroke-red-400",
};

export function BeamSvg({ targetRef, flashRef, dualBeam, surface }: BeamSvgProps) {
  const uid = useId().replace(/[^\w-]/g, "");
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    const el = targetRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const box = entry.borderBoxSize?.[0];
      const width = Math.round(box ? box.inlineSize : el.offsetWidth);
      const height = Math.round(box ? box.blockSize : el.offsetHeight);
      setSize((prev) => (prev?.width === width && prev.height === height ? prev : { width, height }));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [targetRef]);

  // Before the first measurement (and on the server) the button shows its plain CSS border.
  if (!size) return null;

  const { width, height } = size;
  const gradient = `bb-gradient-${uid}`;
  const glow = `bb-glow-${uid}`;
  // The SVG covers the border box; the rect runs along the middle of the 1px border.
  const rect = { x: 0.5, y: 0.5, width: width - 1, height: height - 1, rx: (height - 1) / 2, pathLength: 100 };

  return (
    <svg
      data-beam-svg=""
      aria-hidden
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      overflow="visible"
      fill="none"
      className="pointer-events-none absolute -inset-px animate-bb-fade-in"
    >
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2={width} y2={height} gradientUnits="userSpaceOnUse">
          <stop offset="0" style={{ stopColor: "var(--bb-from)" }} />
          <stop offset="1" style={{ stopColor: "var(--bb-to)" }} />
        </linearGradient>
        {/* A filter region well beyond the rect, so the blurred glow is never clipped into a box. */}
        <filter
          id={glow}
          x={-24}
          y={-24}
          width={width + 48}
          height={height + 48}
          filterUnits="userSpaceOnUse"
          colorInterpolationFilters="sRGB"
        >
          <feGaussianBlur stdDeviation="3.5" />
        </filter>
      </defs>

      {/* Reduced motion: a still gradient border instead of the moving beam. Disabled: a faint one. */}
      <rect
        {...rect}
        stroke={`url(#${gradient})`}
        strokeWidth={1}
        className="opacity-0 motion-reduce:opacity-70 group-data-[disabled]/bb:opacity-30"
      />

      {(dualBeam ? [0, 1] : [0]).map((beam) => (
        <g
          key={beam}
          data-beam=""
          className="motion-reduce:hidden group-data-[disabled]/bb:hidden"
          style={beam ? ({ "--bb-delay": "calc(var(--bb-duration) * -0.5)" } as CSSProperties) : undefined}
        >
          <rect
            {...rect}
            stroke={`url(#${gradient})`}
            strokeWidth={3}
            filter={`url(#${glow})`}
            opacity={0.55}
            className={`${moving} ${dash.tail}`}
          />
          <rect
            {...rect}
            stroke={`url(#${gradient})`}
            strokeWidth={1}
            opacity={0.25}
            className={`${moving} ${dash.tail}`}
          />
          <rect
            {...rect}
            stroke={`url(#${gradient})`}
            strokeWidth={1.5}
            opacity={0.8}
            className={`${moving} ${dash.body}`}
          />
          <rect {...rect} stroke="var(--bb-head)" strokeWidth={2} className={`${moving} ${dash.head}`} />
        </g>
      ))}

      {/* Keyboard focus: the beam fills the whole border. */}
      <rect
        {...rect}
        stroke={`url(#${gradient})`}
        strokeWidth={1.5}
        className="opacity-0 transition-opacity duration-200 group-focus-visible/bb:opacity-100"
      />
      {/* Press: the border flashes once in the accent. */}
      <rect ref={flashRef} {...rect} stroke={`url(#${gradient})`} strokeWidth={2} opacity={0} />
      {/* Success and error: the border flashes green or red. */}
      <rect
        {...rect}
        strokeWidth={1.5}
        className={`${stateRing[surface]} opacity-0 group-data-[state=success]/bb:animate-bb-flash group-data-[state=error]/bb:animate-bb-flash`}
      />
    </svg>
  );
}
