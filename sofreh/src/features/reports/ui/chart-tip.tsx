"use client";

import type { ReactNode } from "react";
import type { TooltipContentProps } from "recharts";
import { cn } from "@/lib/utils";

export type TipRow = { key: string; name: ReactNode; value: ReactNode; color?: string; dashed?: boolean };

/**
 * The tooltip every chart in the dashboard and the reports uses: a title and one row per series, with
 * values formatted by the caller (money, Persian digits…). Pass it as `content={(p) => <ChartTip … />}`.
 */
export function ChartTip({
  active,
  payload,
  label,
  title,
  rows,
  className,
}: Partial<Pick<TooltipContentProps, "active" | "payload" | "label">> & {
  title?: (label: string | number | undefined, payload: TooltipContentProps["payload"]) => ReactNode;
  rows: (payload: TooltipContentProps["payload"]) => TipRow[];
  className?: string;
}) {
  if (!active || !payload?.length) return null;
  const list = rows(payload);
  if (!list.length) return null;
  return (
    <div className={cn("min-w-40 rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg", className)}>
      {title ? <div className="mb-1.5 font-medium">{title(label, payload)}</div> : null}
      <div className="grid gap-1">
        {list.map((r) => (
          <div key={r.key} className="flex items-center gap-2">
            {r.color ? (
              <span
                className={cn("h-2.5 w-2.5 shrink-0 rounded-[3px]", r.dashed && "h-0 w-3 rounded-none border-t-2 border-dashed bg-transparent")}
                style={r.dashed ? { borderColor: r.color } : { background: r.color }}
              />
            ) : null}
            <span className="text-muted-foreground">{r.name}</span>
            <span className="ms-auto ps-3 font-medium tabular-nums">{r.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Recharts axis props that mirror a time axis in RTL (the value axis moves to the other side too). */
export const rtlAxis = (rtl: boolean) => ({ x: { reversed: rtl }, y: { orientation: rtl ? ("right" as const) : ("left" as const) } });

export const axisTick = { fontSize: 11, fill: "var(--muted-foreground)" } as const;
