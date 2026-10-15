"use client";

import { ChevronDown, Sparkles, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { AnimatedNumber } from "@/components/domain/animated-number";
import { Ltr } from "@/components/domain/money";
import { useFormat, useL } from "@/hooks/use-format";
import { lineTotal } from "@/lib/order-math";
import { cn } from "@/lib/utils";
import type { AppliedDiscount, PosDraft, Totals } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { isChargeLine, serviceChargePct } from "../lib/draft-math";
import { editTicket, useRegisterId } from "../use-pos";
import { DiscountPopover } from "./discount-popover";

function Row({ label, value, muted, children, className }: { label: React.ReactNode; value: React.ReactNode; muted?: boolean; children?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-3 text-sm", muted && "text-muted-foreground", className)}>
      <span className="flex min-w-0 items-center gap-1.5">{label}</span>
      {children}
      <span className="shrink-0 tabular-nums">{value}</span>
    </div>
  );
}

/** Subtotal · discounts (coupon, manual, automatic by name) · service · tax (expandable) · tip · total. */
export function TicketTotals({ draft, totals, discounts, locked }: { draft: PosDraft; totals: Totals; discounts: AppliedDiscount[]; locked?: boolean }) {
  const t = useTranslations("pos.totals");
  const tt = useTranslations("pos.ticket");
  const tdc = useTranslations("pos.discount");
  const l = useL();
  const fmt = useFormat();
  const registerId = useRegisterId();
  const settings = useDb((d) => d.settings);
  const [taxOpen, setTaxOpen] = useState(false);
  const fees = draft.lines.filter((x) => isChargeLine(x) && !x.voided);
  const feeTotal = fees.reduce((s, x) => s + lineTotal(x), 0);
  const scPct = serviceChargePct(settings, draft.channel, draft.guests);
  const remove = (d: AppliedDiscount) =>
    editTicket(registerId, (dr) => {
      dr.discounts = dr.discounts.filter((x) => x.id !== d.id);
      if (d.source === "coupon") dr.couponCode = undefined;
    });

  return (
    <div className="space-y-1.5">
      <Row label={t("subtotal")} value={fmt.money(totals.subtotal - feeTotal)} />
      {fees.map((f) => (
        <Row key={f.id} muted label={l.t(f.nameSnapshot)} value={fmt.money(lineTotal(f))} />
      ))}
      {totals.lineDiscounts ? <Row muted label={t("lineDiscounts")} value={`−${fmt.money(totals.lineDiscounts)}`} className="text-success-ink" /> : null}
      {discounts
        .filter((d) => d.amount > 0 || d.source !== "promotion")
        .map((d) => (
          <Row
            key={d.id}
            className="text-success-ink"
            label={
              <>
                {d.source === "promotion" ? <Sparkles className="size-3.5 shrink-0" aria-label={tdc("auto")} /> : null}
                <span className="truncate">{d.code ? <Ltr mono>{d.code}</Ltr> : l.t(d.label)}</span>
                {d.source !== "promotion" && !locked ? (
                  <button type="button" onClick={() => remove(d)} className="grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={t("remove", { name: d.code ?? l.t(d.label) })}>
                    <X className="size-3.5" />
                  </button>
                ) : null}
              </>
            }
            value={`−${fmt.money(d.amount)}`}
          />
        ))}
      {totals.serviceCharge ? <Row muted label={t("service", { pct: fmt.percent(scPct / 100) })} value={fmt.money(totals.serviceCharge)} /> : null}
      <button type="button" onClick={() => setTaxOpen((o) => !o)} className="flex w-full items-center justify-between gap-3 text-sm text-muted-foreground" aria-expanded={taxOpen} aria-label={t("showTax")}>
        <span className="flex items-center gap-1">
          {settings.taxInclusive ? t("taxIncluded") : t("tax")}
          <ChevronDown className={cn("size-3.5 transition-transform", taxOpen && "rotate-180")} />
        </span>
        <span className="tabular-nums">{fmt.money(totals.tax)}</span>
      </button>
      {taxOpen
        ? totals.taxes.map((x) => (
            <Row key={x.taxClassId} muted className="ps-4 text-xs" label={t("taxLine", { name: l.t(x.name), rate: fmt.percent(x.rate / 100), base: fmt.money(x.base) })} value={fmt.money(x.amount)} />
          ))
        : null}
      {totals.tip ? <Row muted label={t("tip")} value={fmt.money(totals.tip)} /> : null}
      {totals.rounding ? <Row muted label={t("rounding")} value={fmt.money(totals.rounding)} /> : null}
      <div className="flex items-end justify-between gap-3 border-t pt-2">
        <div className="flex items-center gap-1">{!locked ? <DiscountPopover draft={draft} subtotal={totals.subtotal - feeTotal} /> : <span className="text-sm font-semibold">{t("total")}</span>}</div>
        <div className="text-end">
          {!locked ? <p className="text-xs text-muted-foreground">{t("total")}</p> : null}
          <AnimatedNumber value={totals.total} duration={0.45} format={(n) => fmt.money(Math.round(n))} className="font-display text-[1.75rem] leading-none font-semibold tabular-nums" />
        </div>
      </div>
      {totals.paid ? (
        <div className="flex justify-between text-sm">
          <span className="text-success-ink">
            {tt("paid")} {fmt.money(totals.paid)}
          </span>
          <span className="font-semibold">
            {tt("balance")} {fmt.money(totals.balance)}
          </span>
        </div>
      ) : null}
    </div>
  );
}
