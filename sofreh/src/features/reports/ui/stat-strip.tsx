"use client";

import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";

export type Stat = { key: string; label: string; value: ReactNode; delta?: number; invert?: boolean; hint?: ReactNode };

/** A row of headline figures for a report, each with its change against the comparison. */
export function StatStrip({ stats, vs, loading, className }: { stats: Stat[]; vs?: string; loading?: boolean; className?: string }) {
  const fmt = useFormat();
  return (
    <div className={cn("grid grid-cols-2 gap-3 md:gap-4", stats.length >= 4 ? "lg:grid-cols-4" : "lg:grid-cols-3", className)}>
      {stats.map((s) => {
        const flat = s.delta !== undefined && Math.abs(s.delta) < 0.005;
        const good = s.delta === undefined ? null : s.invert ? s.delta < 0 : s.delta > 0;
        return (
          <div key={s.key} className="rounded-lg border bg-card p-4 shadow-xs">
            <p className="truncate text-[0.8125rem] font-medium text-muted-foreground">{s.label}</p>
            {loading ? <Skeleton className="mt-2 h-7 w-24" /> : <p className="mt-1 truncate font-display text-2xl leading-tight font-semibold tabular-nums">{s.value}</p>}
            <p className="mt-1.5 flex min-h-5 items-center gap-1.5 text-xs">
              {s.delta !== undefined && !loading ? (
                <span className={cn("inline-flex items-center gap-0.5 font-semibold tabular-nums", flat ? "text-muted-foreground" : good ? "text-success-ink dark:text-success" : "text-destructive-ink")}>
                  {flat ? <Minus className="size-3.5" /> : s.delta > 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
                  {fmt.signedPercent(s.delta, Math.abs(s.delta) < 0.1 ? 1 : 0)}
                </span>
              ) : null}
              <span className="truncate text-muted-foreground">{s.hint ?? (s.delta !== undefined ? vs : null)}</span>
            </p>
          </div>
        );
      })}
    </div>
  );
}
