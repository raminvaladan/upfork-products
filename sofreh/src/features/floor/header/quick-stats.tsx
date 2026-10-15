"use client";

/** The header's quick stats, all computed live: occupancy, free tables by size, average dining time, next booking. */
import { CalendarClock, Hourglass } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Ring } from "@/components/charts/sparkline";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { MIN } from "@/lib/time";
import { useNow } from "@/store/hooks";
import type { QuickStats as Stats } from "../selectors";

function Stat({ label, children, hint, className }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  const body = (
    <div className={cn("flex min-w-0 flex-col justify-center gap-0.5 px-3.5 first:ps-0 sm:px-4", className)}>
      <span className="truncate text-[11px] font-medium text-muted-foreground">{label}</span>
      <span className="flex items-center gap-1.5 text-sm font-semibold whitespace-nowrap tabular-nums">{children}</span>
    </div>
  );
  if (!hint) return body;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{body}</TooltipTrigger>
      <TooltipContent>{hint}</TooltipContent>
    </Tooltip>
  );
}

export function QuickStats({ stats, className }: { stats: Stats; className?: string }) {
  const t = useTranslations("floor.stats");
  const fmt = useFormat();
  const l = useL();
  const now = useNow(15_000);
  const next = stats.next;
  const inMin = next && now ? Math.max(0, Math.round((new Date(next.startAt).getTime() - now) / MIN)) : 0;
  const tone = stats.occupancy >= 0.85 ? "var(--destructive)" : stats.occupancy >= 0.6 ? "var(--warning)" : "var(--success)";
  return (
    <div className={cn("flex items-stretch divide-x divide-border rtl:divide-x-reverse", className)} aria-live="polite">
      <Stat label={t("occupancy")} hint={t("occupancyHint", { busy: fmt.integer(stats.occupiedTables), total: fmt.integer(stats.usableTables), covers: fmt.integer(stats.covers), seats: fmt.integer(stats.seats) })}>
        <Ring value={stats.occupancy} size={18} stroke={3} color={tone} />
        {fmt.percent(stats.occupancy)}
      </Stat>
      <Stat label={t("free")} hint={t("freeHint", { bar: fmt.integer(stats.free.bar) })}>
        {(["two", "four", "six"] as const).map((k) => (
          <span key={k} className="flex items-baseline gap-1">
            <span className="text-[11px] font-medium text-muted-foreground">{t(`size.${k}`)}</span>
            <span className={stats.free[k] ? "text-success-ink" : "text-muted-foreground"}>{fmt.integer(stats.free[k])}</span>
          </span>
        ))}
      </Stat>
      <Stat label={t("avgDining")} className="hidden md:flex">
        <Hourglass className="size-3.5 text-muted-foreground" />
        {stats.avgDiningMin === null ? "—" : fmt.duration(stats.avgDiningMin)}
      </Stat>
      <Stat label={t("next")} hint={next ? t("nextHint", { name: l.fa ? next.guestNameFa ?? next.guestName : next.guestName, n: next.partySize }) : undefined}>
        <CalendarClock className="size-3.5 text-info-ink" />
        {next ? (
          <>
            {fmt.time(next.startAt)}
            <span className="font-normal text-muted-foreground">{t("inTime", { time: fmt.duration(inMin) })}</span>
          </>
        ) : (
          <span className="font-normal text-muted-foreground">{t("none")}</span>
        )}
      </Stat>
    </div>
  );
}
