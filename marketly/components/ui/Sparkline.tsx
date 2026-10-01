"use client";

import { useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format";

type Props = {
  points: number[];
  /** `line` is the 1px line with a gradient fill; `outline` the thin gray trace shown while data loads. */
  variant?: "line" | "outline";
  className?: string;
  /** The design's 7 x-axis labels under the big chart; strings show as small chips, `null` as gray placeholders. */
  axis?: (string | null)[];
  tone?: "up" | "down" | "link";
  /** A label per point (a date) for the hover tooltip; with it the chart becomes interactive. */
  labels?: string[];
  /** Fraction digits for the tooltip's value. */
  digits?: number;
};

/**
 * A lightweight SVG area chart. Scales to its box; the stroke stays 1px at any size. With `labels` it shows a
 * tooltip and a marker for the point under the pointer, and marks the first and last points.
 */
export function Sparkline({ points, variant = "line", className, axis, tone = "link", labels, digits = 2 }: Props) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const w = 100;
  const h = 100;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const span = max - min || 1;
  const step = w / Math.max(points.length - 1, 1);
  const coords = points.map((p, i) => [i * step, h - ((p - min) / span) * (h - 8) - 4] as const);
  const path = coords.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(2)} ${y.toFixed(2)}`).join(" ");
  const area = `${path} L${w} ${h} L0 ${h} Z`;
  const stroke = variant === "outline" ? "var(--border-subtle)" : tone === "up" ? "var(--color-minty-green-500)" : tone === "down" ? "var(--color-ripe-red-500)" : "var(--link)";
  const interactive = Boolean(labels) && variant === "line";

  function onMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!interactive || !box.current) return;
    const rect = box.current.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * w;
    setHover(Math.max(0, Math.min(points.length - 1, Math.round(x / step))));
  }

  const marker = hover !== null ? coords[hover] : null;

  return (
    <div className={cn("flex h-full w-full flex-col", className)}>
      <div ref={box} className="relative min-h-0 flex-1" onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
        <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-full w-full" aria-hidden>
          {variant === "line" && (
            <>
              <defs>
                <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
                  <stop offset="100%" stopColor={stroke} stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={area} fill={`url(#${id})`} />
            </>
          )}
          <path d={path} fill="none" stroke={stroke} strokeWidth={variant === "outline" ? 1 : 1.5} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
          {marker && <line x1={marker[0]} x2={marker[0]} y1="0" y2={h} stroke="var(--border-hover)" strokeWidth={1} vectorEffect="non-scaling-stroke" strokeDasharray="3 3" />}
        </svg>
        {/* Dots are drawn in HTML so they stay round whatever the box's aspect ratio. */}
        {interactive &&
          [coords[0], coords[coords.length - 1]].map(([x, y], i) => (
            <span key={i} className="pointer-events-none absolute size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-elevated" style={{ left: `${x}%`, top: `${y}%`, background: stroke }} aria-hidden />
          ))}
        {marker && labels && hover !== null && (
          <>
            <span className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-elevated" style={{ left: `${marker[0]}%`, top: `${marker[1]}%`, background: stroke }} aria-hidden />
            <div
              role="tooltip"
              className="pointer-events-none absolute z-10 w-max -translate-y-full rounded-chip bg-cold-gray-800 px-3 py-2 text-center text-white shadow-dropdown"
              style={{ left: `clamp(60px, ${marker[0]}%, calc(100% - 60px))`, top: `calc(${marker[1]}% - 14px)`, transform: "translate(-50%, -100%)" }}
            >
              <div className="text-meta font-semibold tnum">{formatPrice(points[hover], digits)}</div>
              <div className="text-legal text-cold-gray-300">{labels[hover]}</div>
            </div>
          </>
        )}
      </div>
      {axis && (
        <div className="mt-3 flex justify-between px-2" aria-hidden>
          {axis.map((label, i) =>
            label ? (
              <span key={i} className="rounded-xs bg-chip px-1.5 text-legal text-fg-on-chip tnum">{label}</span>
            ) : (
              <span key={i} className="h-4 w-9 rounded-xs bg-skeleton" />
            ),
          )}
        </div>
      )}
    </div>
  );
}
