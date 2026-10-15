"use client";

import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { useNow } from "@/store/hooks";

export type SlaLevel = "ok" | "warn" | "late";

export function slaLevel(minutes: number, warn: number, late: number): SlaLevel {
  return minutes >= late ? "late" : minutes >= warn ? "warn" : "ok";
}

export const slaText: Record<SlaLevel, string> = {
  ok: "text-success-ink dark:text-success",
  warn: "text-warning-ink dark:text-warning",
  late: "text-destructive-ink",
};

/** A live mm:ss timer since a moment, coloured by SLA (basil, saffron, pomegranate). Renders client-side only. */
export function ElapsedTimer({
  since,
  warn = 8,
  late = 15,
  className,
  plain,
  format = "clock",
}: {
  since: string | number | undefined;
  warn?: number;
  late?: number;
  className?: string;
  plain?: boolean;
  format?: "clock" | "minutes";
}) {
  const now = useNow(1000);
  const fmt = useFormat();
  if (!since || !now) return <span className={cn("tabular-nums opacity-0", className)}>00:00</span>;
  const secs = Math.max(0, (now - new Date(since).getTime()) / 1000);
  const level = slaLevel(secs / 60, warn, late);
  return (
    <span className={cn("tabular-nums", !plain && slaText[level], className)} data-sla={level}>
      {format === "clock" ? fmt.clock(secs) : fmt.duration(secs / 60)}
    </span>
  );
}
