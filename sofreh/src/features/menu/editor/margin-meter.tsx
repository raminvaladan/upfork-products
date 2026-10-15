"use client";

import { useTranslations } from "next-intl";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { marginBand, TARGET_BAND } from "../lib/costing";

const SCALE = 0.6;

/**
 * Food cost as a share of the price on a 0–60 % track, with the 25–32 % target band in basil and a marker
 * for this dish. Under the band is a fat margin; over it, a thin one.
 */
export function MarginMeter({ foodCostPct, className }: { foodCostPct: number; className?: string }) {
  const t = useTranslations("menu.editor.pricing.meter");
  const fmt = useFormat();
  const pos = Math.min(1, Math.max(0, foodCostPct / SCALE));
  const band = marginBand(foodCostPct);
  const tone = band === "target" ? "bg-success" : band === "high" ? "bg-info" : "bg-destructive";
  const ticks = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6];
  return (
    <div className={cn("space-y-2", className)}>
      <div className="relative h-3 rounded-full bg-muted" role="meter" aria-valuemin={0} aria-valuemax={SCALE * 100} aria-valuenow={Math.round(foodCostPct * 100)} aria-label={t("label")}>
        <div className="absolute inset-y-0 rounded-full bg-success/25 ring-1 ring-success/50 ring-inset" style={{ insetInlineStart: `${(TARGET_BAND[0] / SCALE) * 100}%`, width: `${((TARGET_BAND[1] - TARGET_BAND[0]) / SCALE) * 100}%` }} />
        <div className={cn("absolute inset-y-0 start-0 rounded-full opacity-35 transition-[width] duration-500 ease-[var(--ease-soft)]", tone)} style={{ width: `${pos * 100}%` }} />
        <div className="absolute top-1/2 size-5 -translate-y-1/2 rounded-full border-[3px] border-card shadow-sm transition-[inset-inline-start] duration-500 ease-[var(--ease-soft)] ltr:-translate-x-1/2 rtl:translate-x-1/2" style={{ insetInlineStart: `${pos * 100}%` }}>
          <span className={cn("block size-full rounded-full", tone)} />
        </div>
      </div>
      <div className="relative h-4 text-[10px] text-muted-foreground tabular-nums">
        {ticks.map((x) => (
          <span key={x} className="absolute ltr:-translate-x-1/2 rtl:translate-x-1/2" style={{ insetInlineStart: `${(x / SCALE) * 100}%` }}>
            {fmt.percent(x)}
          </span>
        ))}
      </div>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-4 rounded-full bg-success/30 ring-1 ring-success/50" />
          {t("target", { from: fmt.percent(TARGET_BAND[0]), to: fmt.percent(TARGET_BAND[1]) })}
        </span>
        <span className={cn("font-medium", band === "target" ? "text-success-ink" : band === "high" ? "text-info-ink" : "text-destructive-ink")}>{t(`verdict.${band}`)}</span>
      </p>
    </div>
  );
}
