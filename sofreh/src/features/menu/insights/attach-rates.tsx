"use client";

import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Icon } from "@/components/icons/icon";
import { useFormat, useL } from "@/hooks/use-format";
import { useDb } from "@/store/hooks";
import { ItemThumb } from "../components/item-thumb";
import type { AttachPair } from "../lib/engineering";

/** "What sells with what", ranked: of the orders with a category, the share that also had a dish. */
export function AttachRates({ pairs }: { pairs: AttachPair[] }) {
  const t = useTranslations("menu.insights.attach");
  const fmt = useFormat();
  const l = useL();
  const items = useDb((d) => d.items);
  const categories = useDb((d) => d.categories);
  if (!pairs.length) return <p className="py-6 text-center text-sm text-muted-foreground">{t("none")}</p>;
  return (
    <ol className="space-y-3">
      {pairs.map((p, i) => {
        const cat = categories[p.anchorCategoryId];
        const item = items[p.itemId];
        return (
          <li key={`${p.anchorCategoryId}-${p.itemId}`} className="grid grid-cols-[1.25rem_minmax(0,1fr)_3.5rem] items-center gap-3">
            <span className="text-xs text-muted-foreground tabular-nums">{fmt.integer(i + 1)}</span>
            <div className="min-w-0">
              <p className="flex items-center gap-1.5 text-sm">
                <span className="inline-flex items-center gap-1 font-medium">
                  {cat ? <Icon name={cat.icon} className="size-3.5 text-muted-foreground" /> : null}
                  {l.t(cat?.name)}
                </span>
                <ArrowRight className="size-3.5 shrink-0 text-muted-foreground rtl:-scale-x-100" />
                <span className="inline-flex min-w-0 items-center gap-1">
                  <ItemThumb itemId={p.itemId} size={20} plate={false} />
                  <span className="truncate">{l.t(item?.name)}</span>
                </span>
              </p>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-muted" title={t("of", { together: fmt.integer(p.together), total: fmt.integer(p.anchorOrders) })}>
                <div className="h-full rounded-full bg-[var(--chart-2)]" style={{ width: `${Math.round(p.rate * 100)}%` }} />
              </div>
            </div>
            <span className="text-end text-sm font-semibold tabular-nums">{fmt.percent(p.rate)}</span>
          </li>
        );
      })}
    </ol>
  );
}
