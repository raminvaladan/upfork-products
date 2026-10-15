"use client";

import { ArrowDownRight, ArrowUpRight, Info, Minus } from "lucide-react";
import type { ReactNode } from "react";
import { Sparkline } from "@/components/charts/sparkline";
import { Skeleton } from "@/components/ui/skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useFormat } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { AnimatedNumber } from "./animated-number";

/**
 * A KPI: label, a count-up value, the change against the comparison (basil up, pomegranate down — inverted
 * for "lower is better" metrics), a sparkline and an info tooltip. Clicking opens the related report.
 */
export function KpiTile({
  label,
  value,
  format,
  delta,
  invert,
  spark,
  info,
  href,
  hint,
  extra,
  loading,
  color = "var(--chart-1)",
  className,
}: {
  label: string;
  value: number;
  format: (n: number) => string;
  /** Change as a ratio (0.12 = +12 %); undefined hides it. */
  delta?: number;
  invert?: boolean;
  spark?: number[];
  info?: string;
  href?: string;
  hint?: ReactNode;
  extra?: ReactNode;
  loading?: boolean;
  color?: string;
  className?: string;
}) {
  const fmt = useFormat();
  const good = delta === undefined ? null : invert ? delta < 0 : delta > 0;
  const flat = delta !== undefined && Math.abs(delta) < 0.005;
  const body = (
    <div className={cn("group relative flex h-full flex-col rounded-lg border bg-card p-4 shadow-xs transition-shadow", href && "hover:shadow-sm", className)}>
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[0.8125rem] font-medium text-muted-foreground">{label}</p>
        {info ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span className="relative z-[1] -m-1 grid size-6 place-items-center rounded text-muted-foreground/70 hover:text-foreground" onClick={(e) => e.preventDefault()}>
                <Info className="size-3.5" />
              </span>
            </TooltipTrigger>
            <TooltipContent className="max-w-60">{info}</TooltipContent>
          </Tooltip>
        ) : null}
      </div>
      {loading ? (
        <Skeleton className="mt-2 h-8 w-28" />
      ) : (
        <div className="mt-1.5 flex items-end gap-2">
          <AnimatedNumber value={value} format={format} className="font-display text-[1.75rem] leading-none font-semibold tracking-tight tabular-nums" />
          {extra}
        </div>
      )}
      <div className="mt-2 flex min-h-5 items-center gap-2 text-xs">
        {delta !== undefined && !loading ? (
          <span className={cn("inline-flex items-center gap-0.5 font-semibold tabular-nums", flat ? "text-muted-foreground" : good ? "text-success-ink dark:text-success" : "text-destructive-ink")}>
            {flat ? <Minus className="size-3.5" /> : delta > 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
            {fmt.signedPercent(delta, Math.abs(delta) < 0.1 ? 1 : 0)}
          </span>
        ) : null}
        {hint ? <span className="truncate text-muted-foreground">{hint}</span> : null}
      </div>
      {spark && spark.length > 1 ? (
        <div className="mt-auto pt-3">
          <Sparkline values={spark} color={color} height={30} />
        </div>
      ) : null}
    </div>
  );
  return href ? (
    <Link href={href} className="block rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-primary/30">
      {body}
    </Link>
  ) : (
    body
  );
}
