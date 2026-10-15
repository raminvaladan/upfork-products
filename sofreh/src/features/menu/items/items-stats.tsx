"use client";

import { Ban, CircleCheck, EyeOff, Percent, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { TARGET_BAND } from "../lib/costing";
import type { ItemRow } from "../selectors";

/** One line of facts about the whole menu, all computed from the dishes. */
export function ItemsStats({ rows, showCosts }: { rows: ItemRow[]; showCosts: boolean }) {
  const t = useTranslations("menu.items.stats");
  const fmt = useFormat();
  const s = useMemo(() => {
    const onSale = rows.filter((r) => r.item.active && r.item.availability.status === "available").length;
    const out = rows.filter((r) => r.item.availability.status === "86").length;
    const off = rows.filter((r) => !r.item.active || r.item.availability.status === "hidden").length;
    const priced = rows.filter((r) => r.item.active && r.item.price.amount > 0);
    const revenue = priced.reduce((a, r) => a + r.item.price.amount, 0);
    const cost = priced.reduce((a, r) => a + r.cost, 0);
    return { total: rows.length, onSale, out, off, foodCost: revenue ? cost / revenue : 0 };
  }, [rows]);
  const healthy = s.foodCost <= TARGET_BAND[1];
  const stats: { icon: LucideIcon; label: string; value: string; tone?: string }[] = [
    { icon: UtensilsCrossed, label: t("dishes"), value: fmt.integer(s.total) },
    { icon: CircleCheck, label: t("onSale"), value: fmt.integer(s.onSale), tone: "text-success-ink" },
    { icon: Ban, label: t("eightySixed"), value: fmt.integer(s.out), tone: s.out ? "text-destructive-ink" : undefined },
    { icon: EyeOff, label: t("off"), value: fmt.integer(s.off) },
  ];
  if (showCosts) stats.push({ icon: Percent, label: t("foodCost"), value: fmt.percent(s.foodCost, 1), tone: healthy ? "text-success-ink" : "text-warning-ink" });
  return (
    <dl className={cn("mb-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border shadow-xs [&>*:last-child:nth-child(odd)]:col-span-2 md:[&>*:last-child:nth-child(odd)]:col-span-1", stats.length === 5 ? "md:grid-cols-5" : "md:grid-cols-4")}>
      {stats.map((x) => (
        <div key={x.label} className="flex items-center gap-3 bg-card px-3.5 py-2.5 sm:px-4 sm:py-3">
          <span className="hidden size-8 shrink-0 place-items-center rounded-md bg-muted text-muted-foreground sm:grid">
            <x.icon className="size-4" />
          </span>
          <div className="min-w-0">
            <dt className="truncate text-xs text-muted-foreground">{x.label}</dt>
            <dd className={cn("text-lg leading-tight font-semibold tabular-nums", x.tone)}>{x.value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
