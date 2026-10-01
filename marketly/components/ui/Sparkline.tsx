import { useId } from "react";
import { cn } from "@/lib/cn";

type Props = {
  points: number[];
  /** `line` is the blue 1px line with a gradient fill; `outline` the thin gray trace shown while data loads. */
  variant?: "line" | "outline";
  className?: string;
  /** The design's 7 x-axis labels under the big chart; strings show as small chips, `null` as gray placeholders. */
  axis?: (string | null)[];
  tone?: "up" | "down" | "link";
};

/**
 * A lightweight SVG area chart. Scales to its box; the stroke stays 1px at any size.
 */
export function Sparkline({ points, variant = "line", className, axis, tone = "link" }: Props) {
  const id = useId();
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

  return (
    <div className={cn("flex h-full w-full flex-col", className)}>
      <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-full w-full flex-1" aria-hidden>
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
        <path d={path} fill="none" stroke={stroke} strokeWidth={variant === "outline" ? 1 : 1.25} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
      {axis && (
        <div className="mt-3 flex justify-between px-2" aria-hidden>
          {axis.map((label, i) =>
            label ? (
              <span key={i} className="rounded-xs bg-chip px-1.5 text-legal text-fg-secondary tnum">{label}</span>
            ) : (
              <span key={i} className="h-4 w-9 rounded-xs bg-skeleton" />
            ),
          )}
        </div>
      )}
    </div>
  );
}
