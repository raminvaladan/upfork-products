import { cn } from "@/lib/utils";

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

/** A stacked horizontal bar (the Bitcoin dominance split): rounded ends, a sliver of the surface between segments. */
export function StackedBar({ segments, className }: { segments: { pct: number; className: string; label: string }[]; className?: string }) {
  return (
    <div className={cn("flex h-3 w-full gap-0.5 overflow-hidden rounded-pill", className)} role="img" aria-label={segments.map((s) => `${s.label} ${s.pct}%`).join(", ")}>
      {segments.map((s) => (
        <div key={s.label} className={cn("h-full rounded-[2px]", s.className)} style={{ width: `${s.pct}%` }} />
      ))}
    </div>
  );
}

type AxisBarsProps = {
  values: number[];
  /** The value at the top gridline; a bar above it rises past the line. */
  max: number;
  /** Gridline labels, top to bottom ("4%", "2%", "0%"). */
  yTicks: string[];
  /** Labels under the bars, by bar index. */
  xTicks: { at: number; label: string; strong?: boolean }[];
  loading?: boolean;
  className?: string;
};

/**
 * A small bar chart with its scale: hairline gridlines, their values on the end side and a few labels under the bars
 * (the monthly inflation chart). Gray bars and placeholders while loading.
 */
export function AxisBars({ values, max, yTicks, xTicks, loading = false, className }: AxisBarsProps) {
  const lines = Math.max(yTicks.length - 1, 1);
  return (
    <div className={cn("flex gap-3 pt-2", className)} aria-hidden>
      <div className="min-w-0 flex-1">
        <div className="relative h-[100px]">
          {yTicks.map((tick, i) => (
            <span key={tick} className="absolute inset-x-0 border-t border-border-divider" style={{ top: `${(i / lines) * 100}%` }} />
          ))}
          <div className="absolute inset-0 flex items-end gap-[3px] border-b border-border-hover px-1">
            {values.map((v, i) => (
              <div key={i} className={cn("flex-1 rounded-t-[2px]", loading ? "bg-skeleton" : "bg-brand-400")} style={{ height: `${Math.max((v / max) * 100, 2)}%` }} />
            ))}
          </div>
        </div>
        <div className="relative mt-2 h-4 px-1 text-legal text-fg-primary tnum">
          {!loading &&
            xTicks.map((tick) => (
              <span key={tick.label} className={cn("absolute top-0 -translate-x-1/2", tick.strong && "font-semibold")} style={{ left: `${((tick.at + 0.5) / values.length) * 100}%` }}>
                {tick.label}
              </span>
            ))}
        </div>
      </div>
      <div className="relative h-[100px] w-6 shrink-0 text-legal text-fg-primary tnum">
        {yTicks.map((tick, i) =>
          loading ? (
            <span key={tick} className="absolute start-0 h-2.5 w-6 -translate-y-1/2 rounded-badge bg-skeleton" style={{ top: `${(i / lines) * 100}%` }} />
          ) : (
            <span key={tick} className="absolute start-0 -translate-y-1/2" style={{ top: `${(i / lines) * 100}%` }}>
              {tick}
            </span>
          ),
        )}
      </div>
    </div>
  );
}
