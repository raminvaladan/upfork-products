"use client";

import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { EmptyState } from "@/components/domain/empty-state";
import { byMethod } from "@/features/analytics/payments";
import { methodMeta } from "@/features/reports/ui/meta";
import { useFigures } from "@/features/reports/ui/use-figures";
import { useDb } from "@/store/hooks";
import { useDashboard } from "../dashboard-data";
import { CardSkeleton, WidgetCard } from "../widget-card";

/** Row D: how guests paid — method, share bar and amount (refunds taken off). */
export function PaymentMix() {
  const t = useTranslations("dashboard.payments");
  const tm = useTranslations("data.paymentMethod");
  const f = useFigures();
  const payments = useDb((d) => d.payments);
  const { rs, rangeReady } = useDashboard();
  const rows = useMemo(() => byMethod(payments, rs.range).filter((m) => m.count > 0), [payments, rs.range]);
  const total = rows.reduce((a, r) => a + r.net, 0);

  return (
    <WidgetCard
      title={t("title")}
      description={t("description", { total: f.short(total) })}
      report="payments"
      loading={!rangeReady}
      skeleton={<CardSkeleton rows={4} />}
      csv={() => [[t("csv.method"), t("csv.payments"), t("csv.amount"), t("csv.share")], ...rows.map((r) => [tm(r.method), r.count, f.csvMoney(r.net), (r.share * 100).toFixed(1)])]}
      csvName="payment-mix"
    >
      {rows.length === 0 ? (
        <EmptyState size="sm" illustration="receipt-heart" title={t("empty")} className="flex-1" />
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.slice(0, 5).map((r) => {
            const m = methodMeta[r.method];
            return (
              <li key={r.method} className="text-sm">
                <div className="flex items-center gap-2">
                  <m.icon className="size-4 shrink-0" style={{ color: m.color }} aria-hidden />
                  <span className="min-w-0 flex-1 truncate font-medium">{tm(r.method)}</span>
                  <span className="font-semibold tabular-nums">{f.short(r.net)}</span>
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                    <span className="block h-full rounded-full transition-[width] duration-500 ease-[var(--ease-soft)]" style={{ width: `${Math.max(2, r.share * 100)}%`, background: m.color }} />
                  </span>
                  <span className="w-9 text-end text-[11px] text-muted-foreground tabular-nums">{f.pct(r.share)}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </WidgetCard>
  );
}
