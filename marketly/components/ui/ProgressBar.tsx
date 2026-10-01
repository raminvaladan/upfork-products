import { cn } from "@/lib/cn";

/**
 * A bar with zero in the middle: negatives fill leftwards in red, positives rightwards in green, the largest absolute
 * value in the list reaching the edge.
 */
export function CenteredBar({ value, max, className }: { value: number; max: number; className?: string }) {
  const pct = max > 0 ? Math.min(Math.abs(value) / max, 1) * 50 : 0;
  const positive = value > 0;
  return (
    <div className={cn("relative h-3 w-full overflow-hidden rounded-pill bg-chip", className)} aria-hidden>
      {value !== 0 && (
        <div
          className={cn("absolute inset-y-0 rounded-pill", positive ? "bg-up" : "bg-down")}
          style={positive ? { insetInlineStart: "50%", width: `${pct}%` } : { insetInlineEnd: "50%", width: `${pct}%` }}
        />
      )}
    </div>
  );
}

/** A stacked horizontal bar (the Bitcoin dominance split). */
export function StackedBar({ segments, className }: { segments: { pct: number; className: string; label: string }[]; className?: string }) {
  return (
    <div className={cn("flex h-3 w-full gap-px overflow-hidden rounded-pill bg-chip", className)} role="img" aria-label={segments.map((s) => `${s.label} ${s.pct}%`).join(", ")}>
      {segments.map((s) => (
        <div key={s.label} className={cn("h-full", s.className)} style={{ width: `${s.pct}%` }} />
      ))}
    </div>
  );
}

/** Small vertical bars (the inflation mini chart): 12 bars, blue with data, gray while loading. */
export function MiniBars({ values, loading = false, className }: { values: number[]; loading?: boolean; className?: string }) {
  const max = Math.max(...values, 0.0001);
  return (
    <div className={cn("flex h-24 items-end gap-[6px]", className)} aria-hidden>
      {values.map((v, i) => (
        <div key={i} className={cn("flex-1 rounded-xs", loading ? "bg-skeleton" : "bg-link")} style={{ height: `${Math.max((v / max) * 100, 6)}%` }} />
      ))}
    </div>
  );
}
