"use client";

import { Check } from "lucide-react";
import { useTranslations } from "next-intl";
import { NumberStepper } from "@/components/domain/number-stepper";
import { Segmented } from "@/components/ui/segmented";
import { currencies } from "@/config/currency";
import { useFormat, useL } from "@/hooks/use-format";
import { lineTotal } from "@/lib/order-math";
import { cn } from "@/lib/utils";
import type { Order } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { toMinor } from "../lib/money-input";
import { PaymentsList } from "./payments-list";
import { SplitByItem } from "./split-by-item";
import { usePay, usePayerName, usePayers, type SplitMode } from "./use-payment";

/** The order at a glance, the split controls and the guests' shares. */
export function SplitPanel({ order }: { order: Order }) {
  const t = useTranslations("pos.payment");
  const tt = useTranslations("pos.totals");
  const l = useL();
  const fmt = useFormat();
  const splitAllowed = useDb((d) => d.settings.payments.splitBills);
  const s = usePay();
  const payerName = usePayerName();
  const { payers, seats } = usePayers(order);
  const lines = order.lines.filter((x) => !x.voided);
  const decimals = currencies[fmt.currency].decimals;

  const setMode = (mode: SplitMode) => s.set({ mode, base: Math.max(0, order.totals.balance), paid: [], current: 0, assign: {}, custom: [], ways: mode === "item" || mode === "custom" ? Math.max(2, Math.min(s.ways, 6)) : s.ways });

  return (
    <div className="space-y-5 p-4 md:p-5">
      <section aria-label={t("summary")} className="rounded-xl border bg-card">
        <ul className="max-h-56 divide-y overflow-y-auto lg:max-h-none">
          {lines.map((x) => (
            <li key={x.id} className="flex items-baseline gap-2 px-3 py-2 text-sm">
              <span className="w-7 shrink-0 font-semibold tabular-nums">{fmt.integer(x.qty)}×</span>
              <span className="min-w-0 flex-1 truncate">{l.t(x.nameSnapshot)}</span>
              {x.seat ? <span className="text-xs text-muted-foreground">{t("split.seat", { n: fmt.integer(x.seat) })}</span> : null}
              <span className="tabular-nums">{fmt.money(lineTotal(x))}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-1 border-t px-3 py-2.5 text-sm">
          {[
            [tt("subtotal"), order.totals.subtotal],
            ...(order.totals.lineDiscounts + order.totals.orderDiscounts ? [[tt("lineDiscounts"), -(order.totals.lineDiscounts + order.totals.orderDiscounts)] as const] : []),
            ...(order.totals.serviceCharge ? [[tt("service", { pct: fmt.percent(order.serviceChargePct / 100) }), order.totals.serviceCharge] as const] : []),
            [tt("tax"), order.totals.tax],
            ...(order.totals.tip ? [[tt("tip"), order.totals.tip] as const] : []),
          ].map(([k, v]) => (
            <div key={String(k)} className="flex justify-between text-muted-foreground">
              <dt>{k}</dt>
              <dd className="tabular-nums">{Number(v) < 0 ? `−${fmt.money(-Number(v))}` : fmt.money(Number(v))}</dd>
            </div>
          ))}
          <div className="flex justify-between pt-1 font-semibold">
            <dt>{tt("total")}</dt>
            <dd className="tabular-nums">{fmt.money(order.totals.total)}</dd>
          </div>
        </dl>
      </section>

      {splitAllowed ? (
        <section className="space-y-3">
          <h3 className="font-semibold">{t("split.title")}</h3>
          <div className="overflow-x-auto no-scrollbar">
            <Segmented<SplitMode>
              label={t("split.title")}
              size="lg"
              fill
              value={s.mode}
              onChange={setMode}
              className="min-w-max"
              options={(["full", "equal", "seat", "item", "custom"] as const).map((m) => ({ value: m, label: t(`split.mode.${m}`), disabled: m === "seat" && !seats.length }))}
            />
          </div>
          {s.mode === "equal" || s.mode === "item" || s.mode === "custom" ? (
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-medium">{s.mode === "equal" ? t("split.ways") : t("split.payers")}</span>
              <NumberStepper value={s.ways} onChange={(v) => s.set({ ways: v, paid: [], current: 0, custom: s.custom.slice(0, v - 1) })} min={2} max={s.mode === "equal" ? 10 : 6} size="lg" label={t("split.ways")} />
            </div>
          ) : null}
          {s.mode === "item" ? <SplitByItem order={order} payers={payers} /> : null}
          {s.mode === "custom" ? <p className="text-xs text-muted-foreground">{t("split.customHint")}</p> : null}
          {s.mode !== "full" && s.mode !== "item" ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {payers.map((p) => {
                const isLast = p.index === payers.length - 1;
                return (
                  <div
                    key={p.index}
                    className={cn("relative rounded-xl border bg-card p-3 transition-colors", p.paid ? "bg-chip-success/50" : s.current === p.index ? "border-transparent bg-accent ring-[1.5px] ring-primary-ink" : "hover:bg-muted/60")}
                  >
                    <button type="button" disabled={p.paid} onClick={() => s.set({ current: p.index })} className="absolute inset-0 rounded-xl" aria-label={`${payerName(p)} · ${fmt.money(p.amount)}`} />
                    <p className="text-xs font-medium text-muted-foreground">{payerName(p)}</p>
                    {s.mode === "custom" && !isLast && !p.paid ? (
                      <input
                        inputMode="decimal"
                        dir="ltr"
                        defaultValue={s.custom[p.index] ? (s.custom[p.index] / 10 ** decimals).toString() : ""}
                        onChange={(e) => {
                          const next = [...s.custom];
                          next[p.index] = toMinor(e.target.value, decimals);
                          s.set({ custom: next });
                        }}
                        placeholder={fmt.moneyNumber(0)}
                        className="relative mt-1 h-10 w-full rounded-md border bg-background px-2 text-lg font-semibold tabular-nums outline-none focus-visible:ring-[3px] focus-visible:ring-primary/30"
                        aria-label={payerName(p)}
                      />
                    ) : (
                      <p className={cn("mt-1 text-lg font-semibold tabular-nums", p.amount < 0 && "text-destructive-ink")}>{fmt.money(p.amount)}</p>
                    )}
                    <p className="mt-1 flex items-center gap-1 text-xs font-medium">
                      {p.paid ? (
                        <span className="inline-flex items-center gap-1 text-success-ink">
                          <Check className="size-3.5" strokeWidth={3} />
                          {t("split.paid")}
                        </span>
                      ) : s.current === p.index ? (
                        <span className="text-primary-ink">{t("split.current")}</span>
                      ) : (
                        <span className="text-muted-foreground">{t("split.pay")}</span>
                      )}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : null}
          {s.mode === "custom" && payers.some((p) => p.amount < 0) ? <p className="text-sm text-destructive-ink" role="alert">{t("split.invalid")}</p> : null}
        </section>
      ) : null}
      <PaymentsList order={order} />
    </div>
  );
}

