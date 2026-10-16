"use client";

import { Bike, ShoppingBag, Sparkles, Utensils, QrCode as QrIcon } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { AnimatedNumber } from "@/components/domain/animated-number";
import { Money } from "@/components/domain/money";
import { DishImage } from "@/components/media/dish-image";
import { useFormat, useL } from "@/hooks/use-format";
import { lineTotal } from "@/lib/order-math";
import { cn } from "@/lib/utils";
import type { Channel, OrderLine, PosDraft, Totals } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { Bi, BiName } from "./bi";
import { pointsFor } from "./use-draft";

const channelIcon: Record<Channel, typeof Utensils> = { dine_in: Utensils, takeaway: ShoppingBag, delivery: Bike, qr: QrIcon };

/** Ordering: the lines as the cashier adds them, and the running total. */
export function StageOrder({ draft, totals }: { draft: PosDraft; totals: Totals }) {
  const t = useTranslations("display");
  const reduce = useReducedMotion();
  const lines = draft.lines.filter((x) => !x.voided);
  const listRef = useRef<HTMLUListElement>(null);
  const count = lines.length;
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [count, reduce]);
  return (
    <div className="grid min-h-svh md:h-full md:min-h-0 md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      <section className="flex min-h-0 flex-col px-5 pt-6 pb-6 md:px-10 md:pt-10">
        <header className="flex items-end justify-between gap-6 border-b pb-5">
          <Bi k="yourOrder" as="h1" className="font-display text-4xl leading-tight font-semibold md:text-5xl" altClassName="mt-1 text-2xl" />
          <OrderFor draft={draft} />
        </header>
        {lines.length ? (
          <ul ref={listRef} className="no-scrollbar mt-4 min-h-0 flex-1 space-y-2 overflow-y-auto pb-4">
            <AnimatePresence initial={false}>
              {lines.map((line, i) => (
                <motion.li
                  key={line.id}
                  layout="position"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, x: 24, backgroundColor: "color-mix(in oklch, var(--primary) 18%, transparent)" }}
                  animate={{ opacity: 1, x: 0, backgroundColor: "color-mix(in oklch, var(--primary) 0%, transparent)" }}
                  exit={{ opacity: 0, height: 0, transition: { duration: 0.2 } }}
                  transition={{ type: "spring", stiffness: 380, damping: 30, backgroundColor: { duration: 1.6 } }}
                  className={cn("rounded-2xl", i === lines.length - 1 && "ring-1 ring-primary/30")}
                >
                  <LineRow line={line} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        ) : (
          <div className="grid flex-1 place-items-center text-center">
            <p className="max-w-sm text-2xl text-muted-foreground">{t("emptyOrder")}</p>
          </div>
        )}
      </section>
      <Summary draft={draft} totals={totals} />
    </div>
  );
}

function LineRow({ line }: { line: OrderLine }) {
  const l = useL();
  const fmt = useFormat();
  const items = useDb((d) => d.items);
  const thumb = line.itemId ?? line.comboChoices?.[0]?.itemId;
  const details = [
    ...(line.comboChoices?.map((c) => l.t(items[c.itemId]?.name ?? c.nameSnapshot)) ?? []),
    ...line.modifiers.map((m) => `${l.t(m.nameSnapshot)}${m.qty && m.qty > 1 ? ` ×${fmt.integer(m.qty)}` : ""}`),
  ];
  return (
    <div className="flex items-center gap-5 px-3 py-3">
      {thumb ? <DishImage itemId={thumb} size={76} /> : <span className="size-[76px] shrink-0 rounded-full bg-muted" aria-hidden />}
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-muted text-xl font-bold tabular-nums">{fmt.integer(line.qty)}</span>
      <div className="min-w-0 flex-1">
        <BiName name={line.nameSnapshot} className="text-2xl leading-snug font-semibold" altClassName="text-base" />
        {details.length ? <p className="mt-1 line-clamp-2 text-lg text-muted-foreground">{details.join(l.fa ? "، " : " · ")}</p> : null}
        {line.note ? <p className="mt-0.5 text-lg text-primary-ink italic">“{line.note}”</p> : null}
      </div>
      <Money value={lineTotal(line)} className="shrink-0 text-2xl font-semibold" />
    </div>
  );
}

function OrderFor({ draft }: { draft: PosDraft }) {
  const tc = useTranslations("data.channel");
  const t = useTranslations("display");
  const l = useL();
  const fmt = useFormat();
  const tables = useDb((d) => d.tables);
  const customer = useDb((d) => (draft.customerId ? d.customers[draft.customerId] : undefined));
  const Icon = channelIcon[draft.channel];
  const where = draft.tableIds.length ? draft.tableIds.map((id) => tables[id]?.code).filter(Boolean).join(" + ") : customer ? l.name(customer) : (draft.guestName ?? "");
  return (
    <div className="flex shrink-0 items-center gap-3 rounded-full bg-muted px-5 py-2.5 text-xl font-semibold">
      <Icon className="size-6 text-muted-foreground" aria-hidden />
      <span>{tc(draft.channel)}</span>
      {where ? (
        <>
          <span className="text-muted-foreground">·</span>
          <bdi>{where}</bdi>
        </>
      ) : null}
      {draft.channel === "dine_in" && draft.guests ? <span className="text-muted-foreground">{t("guests", { count: draft.guests, n: fmt.integer(draft.guests) })}</span> : null}
    </div>
  );
}

/** Subtotal, discounts, service, tax, tip and the rolling total; the guest's points if they are a member. */
export function Summary({ draft, totals, children }: { draft: PosDraft; totals: Totals; children?: React.ReactNode }) {
  const t = useTranslations("display");
  const l = useL();
  const fmt = useFormat();
  const settings = useDb((d) => d.settings);
  const customer = useDb((d) => (draft.customerId ? d.customers[draft.customerId] : undefined));
  const discount = totals.lineDiscounts + totals.orderDiscounts;
  const row = (label: string, value: number, cls?: string) => (
    <div className={cn("flex items-baseline justify-between gap-4 text-xl", cls)}>
      <span className="text-muted-foreground">{label}</span>
      <Money value={value} className="font-semibold" />
    </div>
  );
  return (
    <aside className="flex min-h-0 flex-col border-t bg-card px-5 pt-6 pb-6 md:border-s md:border-t-0 md:px-10 md:pt-10 md:pb-8">
      <div className="space-y-3">
        {row(t("subtotal"), totals.subtotal)}
        {discount ? row(t("discount"), -discount, "[&_bdi]:text-success-ink") : null}
        {totals.serviceCharge ? row(t("service"), totals.serviceCharge) : null}
        {totals.tax ? row(settings.taxInclusive ? t("taxIncluded") : t("tax"), totals.tax) : null}
        {totals.tip ? row(t("tip"), totals.tip) : null}
      </div>
      <div className="mt-6 border-t pt-6">
        <Bi k="total" className="text-2xl font-semibold" altClassName="text-lg" />
        <AnimatedNumber value={totals.total} format={(v) => fmt.money(Math.round(v))} className="mt-2 block font-display text-6xl leading-none font-semibold tracking-tight tabular-nums md:text-[5.25rem]" />
      </div>
      {children ?? <div className="flex-1" />}
      {customer && settings.loyalty.enabled ? (
        <p className="mt-6 flex items-center gap-3 rounded-2xl bg-chip-plum px-5 py-4 text-lg text-chip-plum-foreground">
          <Sparkles className="size-6 shrink-0" aria-hidden />
          <span>{t("points", { name: l.name(customer).split(" ")[0], points: fmt.integer(pointsFor(totals.total, settings.currency)) })}</span>
        </p>
      ) : null}
    </aside>
  );
}
