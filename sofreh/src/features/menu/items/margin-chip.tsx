"use client";

import { useTranslations } from "next-intl";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { MarginBand } from "../lib/costing";
import type { ItemRow } from "../selectors";

export const bandTone: Record<MarginBand, string> = {
  high: "bg-chip-success text-chip-success-foreground",
  target: "bg-chip-info text-chip-info-foreground",
  thin: "bg-chip-danger text-chip-danger-foreground",
};

/** Margin % as a small chip coloured by its food-cost band, with the cost in the tooltip. */
export function MarginChip({ row, className }: { row: ItemRow; className?: string }) {
  const t = useTranslations("menu.items");
  const fmt = useFormat();
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className={cn("inline-flex h-5 items-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums", bandTone[row.band], className)}>{fmt.percent(row.margin.marginPct)}</span>
      </TooltipTrigger>
      <TooltipContent>
        {t("marginTip", { cost: fmt.money(row.cost), foodCost: fmt.percent(row.margin.foodCostPct), band: t(`band.${row.band}`) })}
      </TooltipContent>
    </Tooltip>
  );
}
