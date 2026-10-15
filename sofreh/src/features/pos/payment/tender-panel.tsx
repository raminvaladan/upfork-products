"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { AnimatedNumber } from "@/components/domain/animated-number";
import { Keypad } from "@/components/domain/keypad";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { currencies } from "@/config/currency";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import type { Order, PaymentMethod, PosDraft } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { methodIcon } from "./payments-list";
import { TenderCard, TenderWallet } from "./tender-card";
import { TenderCash } from "./tender-cash";
import { TenderBank, TenderGift, TenderPoints } from "./tender-other";
import { dueFor, pendingTip, tipFor, usePay, usePayerName, usePayers } from "./use-payment";
import { usePayActions } from "./use-pay-actions";

export type TenderProps = { order: Order; payerDue: number; tip: number; due: number };

/** The amount due (huge), tip presets, the method tiles and the selected method's terminal. */
export function TenderPanel({ order, draft }: { order: Order; draft: PosDraft }) {
  const t = useTranslations("pos.payment");
  const tm = useTranslations("data.paymentMethod");
  const fmt = useFormat();
  const settings = useDb((d) => d.settings);
  const { payers } = usePayers(order);
  const payerName = usePayerName();
  const { current, method, set } = usePay();
  const { setTip } = usePayActions();
  const payerDue = dueFor(order, payers, current);
  const tip = pendingTip(draft, order);
  const due = payerDue + tip;
  const tipping = settings.payments.tipping;
  const methods = settings.payments.methods.filter((m) => m.enabled).map((m) => m.method);
  const presets = tipping.presets.map((pct) => ({ pct, amount: tipFor(order, payerDue, pct, tipping.base, settings.taxInclusive) }));
  const multi = payers.filter((p) => !p.paid).length > 1;
  const props: TenderProps = { order, payerDue, tip, due };

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5 p-4 md:p-6">
      <div className="text-center">
        <p className="text-sm font-medium text-muted-foreground">{multi && payers[current] ? t("dueFor", { payer: payerName(payers[current]) }) : t("due")}</p>
        <AnimatedNumber value={due} duration={0.45} format={(n) => fmt.money(Math.round(n))} className="block font-display text-6xl leading-tight font-semibold tabular-nums md:text-7xl" />
      </div>
      {tipping.enabled && tipping.mode === "post" ? (
        <div className="space-y-2">
          <p className="text-sm font-semibold">{t("tip")}</p>
          <div className="grid grid-cols-5 gap-1.5">
            {presets.map((p) => {
              const on = p.amount === tip && (p.pct > 0 || tip === 0);
              return (
                <button key={p.pct} type="button" aria-pressed={on} onClick={() => setTip(p.amount)} className={cn("flex h-14 flex-col items-center justify-center rounded-lg border text-sm font-semibold transition-colors", on ? "border-transparent bg-accent text-accent-foreground ring-[1.5px] ring-primary-ink" : "bg-card hover:bg-muted")}>
                  {p.pct ? fmt.percent(p.pct / 100, p.pct % 1 ? 1 : 0) : t("tipNone")}
                  {p.pct ? <span className="text-[11px] font-normal opacity-75 tabular-nums">{fmt.money(p.amount)}</span> : null}
                </button>
              );
            })}
            <CustomTip tip={tip} custom={!presets.some((p) => p.amount === tip)} onTip={setTip} />
          </div>
        </div>
      ) : null}
      <div className="space-y-2">
        <p className="text-sm font-semibold">{t("method")}</p>
        <div role="radiogroup" aria-label={t("method")} className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {methods.map((m) => {
            const Ico = methodIcon[m];
            const on = method === m;
            return (
              <button key={m} type="button" role="radio" aria-checked={on} onClick={() => set({ method: m })} className={cn("flex h-[72px] flex-col items-center justify-center gap-1.5 rounded-xl border text-sm font-medium transition-colors", on ? "border-transparent bg-accent text-accent-foreground ring-[1.5px] ring-primary-ink" : "bg-card hover:bg-muted")}>
                <Ico className="size-5" />
                {tm(m)}
              </button>
            );
          })}
        </div>
      </div>
      <div className="rounded-2xl border bg-card p-4 shadow-xs md:p-5">
        <MethodBody method={methods.includes(method) ? method : (methods[0] ?? "cash")} {...props} />
      </div>
    </div>
  );
}

function MethodBody({ method, ...p }: TenderProps & { method: PaymentMethod }) {
  if (method === "cash") return <TenderCash key={`${p.order.id}:${p.payerDue}`} {...p} />;
  if (method === "card") return <TenderCard key={p.payerDue} {...p} />;
  if (method === "wallet" || method === "qr") return <TenderWallet key={`${method}:${p.due}`} method={method} {...p} />;
  if (method === "gift_card") return <TenderGift {...p} />;
  if (method === "points") return <TenderPoints {...p} />;
  return <TenderBank {...p} />;
}

function CustomTip({ tip, custom, onTip }: { tip: number; custom: boolean; onTip: (n: number) => void }) {
  const t = useTranslations("pos.payment");
  const fmt = useFormat();
  const decimals = currencies[fmt.currency].decimals;
  const [open, setOpen] = useState(false);
  const [digits, setDigits] = useState("");
  const value = Number(digits || "0");
  return (
    <Popover open={open} onOpenChange={(o) => (setOpen(o), setDigits(""))}>
      <PopoverTrigger asChild>
        <button type="button" aria-pressed={custom && tip > 0} className={cn("flex h-14 flex-col items-center justify-center rounded-lg border text-sm font-semibold", custom && tip > 0 ? "border-transparent bg-accent text-accent-foreground ring-[1.5px] ring-primary-ink" : "bg-card hover:bg-muted")}>
          {t("tipCustom")}
          {custom && tip > 0 ? <span className="text-[11px] font-normal opacity-75 tabular-nums">{fmt.money(tip)}</span> : null}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 space-y-3" align="end">
        <p className="text-sm font-semibold">{t("tipCustomTitle")}</p>
        <p className="rounded-lg bg-muted px-3 py-2 text-end text-2xl font-semibold tabular-nums">{fmt.money(value)}</p>
        <Keypad size="sm" listen={false} decimal={decimals ? null : "00"} onDigit={(d) => setDigits((s) => (s + d).replace(/^0+/, "").slice(0, 9))} onBackspace={() => setDigits((s) => s.slice(0, -1))} onEnter={() => (onTip(value), setOpen(false))} />
        <Button size="xl" className="w-full" onClick={() => (onTip(value), setOpen(false))}>
          {fmt.money(value)}
        </Button>
      </PopoverContent>
    </Popover>
  );
}
