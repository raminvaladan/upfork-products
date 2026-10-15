"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { EmptyState } from "@/components/domain/empty-state";
import { ElapsedTimer } from "@/components/domain/elapsed";
import { OrderStatusChip } from "@/components/domain/status-chip";
import { DishImage } from "@/components/media/dish-image";
import { channelMeta } from "@/features/reports/ui/meta";
import { useFigures } from "@/features/reports/ui/use-figures";
import { useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import type { Order } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { ACTIVE } from "@/store/selectors";
import { WidgetCard } from "../widget-card";

const MAX = 8;

/** Row E: the orders in service now, newest first, sliding in as they arrive. */
export function LiveOrders() {
  const t = useTranslations("dashboard.live");
  const tc = useTranslations("data.channel");
  const f = useFigures();
  const l = useL();
  const reduce = useReducedMotion();
  const orders = useDb((d) => d.orders);
  const tables = useDb((d) => d.tables);
  const customers = useDb((d) => d.customers);
  const list = useMemo(() => {
    const out: Order[] = [];
    for (const id in orders) if (ACTIVE.includes(orders[id].status)) out.push(orders[id]);
    return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [orders]);

  const who = (o: Order) => {
    const table = o.tableIds?.map((id) => tables[id]?.code).filter(Boolean).join(" + ");
    const guest = o.customerId ? l.name(customers[o.customerId]) : o.guestName;
    return table ? f.fmt.digits(table) : (guest ?? tc(o.channel));
  };

  return (
    <WidgetCard
      title={
        <span className="flex items-center gap-2">
          {t("title")}
          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-semibold text-accent-foreground tabular-nums" aria-live="polite">
            {f.count(list.length)}
          </span>
        </span>
      }
      description={t("description")}
      footer={t("viewAll")}
      footerHref="/orders"
      csv={() => [[t("csv.number"), t("csv.channel"), t("csv.who"), t("csv.status"), t("csv.total")], ...list.map((o) => [o.number, tc(o.channel), who(o), o.status, f.csvMoney(o.totals.total)])]}
      csvName="live-orders"
      flush
    >
      {list.length === 0 ? (
        <EmptyState size="sm" illustration="sleeping-bell" title={t("empty")} description={t("emptyHint")} className="flex-1" />
      ) : (
        <ul className="@container/live flex flex-col px-2 pb-2" aria-label={t("title")}>
          <AnimatePresence initial={false}>
            {list.slice(0, MAX).map((o) => {
              const ch = channelMeta[o.channel];
              const dishes = o.lines.filter((x) => !x.voided).flatMap((x) => (x.comboChoices?.length ? x.comboChoices.map((c) => c.itemId) : x.itemId ? [x.itemId] : []));
              const thumbs = [...new Set(dishes)].slice(0, 3);
              return (
                <motion.li
                  key={o.id}
                  layout={!reduce}
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: -8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.16 } }}
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                >
                  <Link href={`/orders/${o.id}`} className="flex h-[52px] items-center gap-3 rounded-md px-3 outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-primary/40">
                    <span className="grid size-8 shrink-0 place-items-center rounded-md" style={{ background: `color-mix(in oklch, ${ch.color} 15%, transparent)`, color: ch.color }} title={tc(o.channel)}>
                      <ch.icon className="size-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span className="font-mono text-sm font-semibold" dir="ltr">
                          {f.fmt.digits(`#${o.number}`)}
                        </span>
                        <span className="truncate text-[0.8125rem] text-muted-foreground">{who(o)}</span>
                      </span>
                      <span className="mt-0.5 flex items-center -space-x-1.5 rtl:space-x-reverse">
                        {thumbs.map((id) => (
                          <DishImage key={id} itemId={id} size={20} className="rounded-full bg-card ring-2 ring-card" />
                        ))}
                        {dishes.length > thumbs.length ? <span className="ps-2.5 text-[11px] text-muted-foreground tabular-nums">+{f.count(dishes.length - thumbs.length)}</span> : null}
                      </span>
                    </span>
                    <span className="hidden shrink-0 @min-[22rem]/live:inline-flex">
                      <OrderStatusChip status={o.status} size="sm" />
                    </span>
                    <ElapsedTimer since={o.createdAt} warn={20} late={45} format="minutes" className="w-14 shrink-0 text-end text-xs font-medium" />
                  </Link>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </WidgetCard>
  );
}
