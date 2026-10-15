"use client";

import { useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type Axis = { key: string | number; label: ReactNode; short?: ReactNode };

/**
 * A heatmap on the saffron scale, built as a real table (screen readers read every value). Hovering a cell
 * shows a tooltip; columns run from the start edge, so time reads right-to-left in Persian.
 */
export function Heatmap({
  rows,
  cols,
  value,
  max,
  tip,
  srValue,
  labelEvery = 1,
  color = "var(--chart-1)",
  className,
  cellClassName = "h-6",
  caption,
}: {
  rows: Axis[];
  cols: Axis[];
  value: (row: number, col: number) => number;
  max: number;
  tip: (row: number, col: number) => ReactNode;
  srValue: (row: number, col: number) => string;
  labelEvery?: number;
  color?: string;
  className?: string;
  cellClassName?: string;
  caption?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<{ r: number; c: number; x: number; y: number } | null>(null);
  const show = (r: number, c: number, el: HTMLElement) => {
    const b = box.current?.getBoundingClientRect();
    const e = el.getBoundingClientRect();
    if (b) setHover({ r, c, x: e.left - b.left + e.width / 2, y: e.top - b.top });
  };
  const fill = (v: number) => {
    if (!max || v <= 0) return "color-mix(in oklch, var(--muted) 80%, transparent)";
    const p = Math.round(10 + 90 * Math.pow(Math.min(1, v / max), 0.85));
    return `color-mix(in oklch, ${color} ${p}%, var(--muted))`;
  };
  return (
    <div ref={box} className={cn("relative", className)} onMouseLeave={() => setHover(null)}>
      <table className="w-full table-fixed border-separate border-spacing-[3px]">
        {caption ? <caption className="sr-only">{caption}</caption> : null}
        <thead>
          <tr>
            <th className="w-10" aria-hidden />
            {cols.map((c, i) => (
              <th key={c.key} scope="col" className="p-0 text-center text-[10px] font-normal text-muted-foreground tabular-nums">
                <span className={cn(i % labelEvery !== 0 && "sr-only")}>{c.short ?? c.label}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, ri) => (
            <tr key={r.key}>
              <th scope="row" className="pe-1.5 text-start text-[11px] font-medium whitespace-nowrap text-muted-foreground">
                {r.short ?? r.label}
              </th>
              {cols.map((c, ci) => {
                const v = value(ri, ci);
                const active = hover?.r === ri && hover.c === ci;
                return (
                  <td
                    key={c.key}
                    className={cn("rounded-[5px] p-0 transition-[box-shadow] duration-150", cellClassName, active && "ring-2 ring-foreground/70 ring-offset-1 ring-offset-card")}
                    style={{ background: fill(v) }}
                    onMouseEnter={(e) => show(ri, ci, e.currentTarget)}
                  >
                    <span className="sr-only">{srValue(ri, ci)}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {hover ? (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border bg-popover px-3 py-2 text-xs whitespace-nowrap text-popover-foreground shadow-lg"
          style={{ left: hover.x, top: hover.y - 6 }}
          role="status"
        >
          {tip(hover.r, hover.c)}
        </div>
      ) : null}
    </div>
  );
}

/** The saffron legend under a heatmap: "Quiet ▢▢▢▢▢ Busy". */
export function HeatLegend({ low, high, color = "var(--chart-1)" }: { low: ReactNode; high: ReactNode; color?: string }) {
  return (
    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
      <span>{low}</span>
      {[10, 32, 55, 78, 100].map((p) => (
        <span key={p} className="size-2.5 rounded-[3px]" style={{ background: `color-mix(in oklch, ${color} ${p}%, var(--muted))` }} />
      ))}
      <span>{high}</span>
    </div>
  );
}
