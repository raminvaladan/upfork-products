"use client";

import { useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/marketly/format";

/** A label under the chart, placed where its moment falls: `at` runs from 0 (first point) to 1 (last point). */
export type SparkTick = { label: string; at: number };

type Props = {
  points: number[];
  /** `line` is the line with a gradient fill; `outline` the thin gray trace shown while data loads. */
  variant?: "line" | "outline";
  className?: string;
  /** Labels under the chart's x-axis, each at its own position. */
  ticks?: SparkTick[];
  /** While loading: how many gray placeholders stand in for the axis labels. */
  tickPlaceholders?: number;
  tone?: "up" | "down" | "link";
  /** A label per point (a time, a date) for the hover tooltip; with it the chart becomes interactive. */
  labels?: string[];
  /** Fraction digits for the tooltip's value. */
  digits?: number;
  /** Marks the last point with a dot inside a slow pulse: the quote is live. */
  live?: boolean;
  /** Line thickness in px. */
  weight?: number;
};

/**
 * A lightweight SVG area chart. It fills whatever box it is given (the drawing never sets the height), the stroke
 * keeps its thickness at any size, and it stays crisp with hundreds of points. With `labels` it shows a tooltip and a
 * marker for the point under the pointer.
 */
export function Sparkline({ points, variant = "line", className, ticks, tickPlaceholders, tone = "link", labels, digits = 2, live = false, weight = 1.75 }: Props) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const w = 100;
  const h = 100;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const step = w / Math.max(points.length - 1, 1);
  const coords = points.map((p, i) => [i * step, h - ((p - min) / span) * (h - 10) - 5] as const);
  const path = coords.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`).join(" ");
  const area = `${path} L${w} ${h} L0 ${h} Z`;
  const stroke = variant === "outline" ? "var(--border-subtle)" : tone === "up" ? "var(--color-minty-green-500)" : tone === "down" ? "var(--color-ripe-red-500)" : "var(--link)";
  const interactive = Boolean(labels) && variant === "line";
  const last = coords[coords.length - 1];

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!interactive || !box.current) return;
    const rect = box.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * w;
    setHover(Math.max(0, Math.min(points.length - 1, Math.round(x / step))));
  }

  const marker = hover !== null ? coords[hover] : null;

  return (
    // The end inset leaves room for the last point's dot and keeps the axis under the same span as the line.
    <div className={cn("flex h-full w-full flex-col", live && "pe-3", className)}>
      <div ref={box} className="relative min-h-0 flex-1" onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          {variant === "line" && (
            <>
              <defs>
                <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor={stroke} stopOpacity="0.28" />
                  <stop offset="100%" stopColor={stroke} stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={area} fill={`url(#${id})`} />
            </>
          )}
          <path d={path} fill="none" stroke={stroke} strokeWidth={variant === "outline" ? 1 : weight} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
          {marker && <line x1={marker[0]} x2={marker[0]} y1="0" y2={h} stroke="var(--border-hover)" strokeWidth={1} vectorEffect="non-scaling-stroke" strokeDasharray="3 3" />}
        </svg>
        {/* Dots are drawn in HTML so they stay round whatever the box's aspect ratio. */}
        {variant === "line" && last && (
          <span className="pointer-events-none absolute size-0" style={{ left: `${last[0]}%`, top: `${last[1]}%` }} aria-hidden>
            {live && <span className="absolute -start-2.5 -top-2.5 size-5 rounded-full opacity-30 motion-safe:animate-ping" style={{ background: stroke, animationDuration: "2.4s" }} />}
            {live && <span className="absolute -start-2.5 -top-2.5 size-5 rounded-full opacity-15" style={{ background: stroke }} />}
            <span className={cn("absolute rounded-full", live ? "-start-1 -top-1 size-2" : "-start-[3px] -top-[3px] size-1.5")} style={{ background: stroke }} />
          </span>
        )}
        {marker && labels && hover !== null && (
          <>
            <span className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-elevated" style={{ left: `${marker[0]}%`, top: `${marker[1]}%`, background: stroke }} aria-hidden />
            <div
              role="tooltip"
              className="pointer-events-none absolute z-10 w-max rounded-chip bg-cold-gray-800 px-3 py-2 text-center text-white shadow-dropdown"
              style={{ left: `clamp(60px, ${marker[0]}%, calc(100% - 60px))`, top: `max(calc(${marker[1]}% - 14px), 58px)`, transform: "translate(-50%, -100%)" }}
            >
              <div className="text-meta font-semibold tnum">{formatPrice(points[hover], digits)}</div>
              <div className="text-legal text-cold-gray-300">{labels[hover]}</div>
            </div>
          </>
        )}
      </div>
      {ticks && (
        <div className="relative mt-2 h-4 text-legal text-fg-primary tnum" aria-hidden>
          {ticks.map((tick, i) => (
            <span
              key={tick.label}
              // On a phone every other label makes room for its neighbours, counted back from the last one.
              className={cn("absolute top-0", tick.at < 0.03 ? "" : tick.at > 0.97 ? "-translate-x-full" : "-translate-x-1/2", ticks.length > 5 && (ticks.length - 1 - i) % 2 === 1 && "max-sm:hidden")}
              style={{ left: `${tick.at * 100}%` }}
            >
              {tick.label}
            </span>
          ))}
        </div>
      )}
      {!ticks && tickPlaceholders && (
        <div className="mt-2 flex h-4 justify-between" aria-hidden>
          {Array.from({ length: tickPlaceholders }, (_, i) => (
            <span key={i} className="h-3 w-9 rounded-badge bg-skeleton" />
          ))}
        </div>
      )}
    </div>
  );
}
