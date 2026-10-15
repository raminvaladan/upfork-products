"use client";

import { Bell, Check, ChefHat, CircleDot, ConciergeBell, CreditCard, ReceiptText, Utensils } from "lucide-react";
import { motion } from "motion/react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { DiningTable, Order } from "@/mock/types";
import { useDb, useNow } from "@/store/hooks";
import { useGuestTable } from "./guest-state";
import { PaySheet } from "./pay-sheet";

const STEPS = ["received", "preparing", "ready", "served"] as const;
type Step = (typeof STEPS)[number];
const stepOf = (o: Order): number => (o.status === "new" || o.status === "accepted" ? 0 : o.status === "preparing" ? 1 : o.status === "ready" ? 2 : 3);
const ICONS: Record<Step, typeof Check> = { received: CircleDot, preparing: ChefHat, ready: ConciergeBell, served: Utensils };

/** The guest's live orders, the service buttons and the bill. */
export function Tracker({ table }: { table: DiningTable }) {
  const t = useTranslations("guest.tracker");
  const ts = useTranslations("guest.service");
  const fmt = useFormat();
  const { orderIds, cart } = useGuestTable(table.id);
  const orders = useDb((d) => d.orders);
  const payAtTable = useDb((d) => d.settings.ordering.payAtTable);
  const callWaiter = useDb((d) => d.settings.ordering.callWaiter);
  const [open, setOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const mine = useMemo(() => orderIds.map((id) => orders[id]).filter((o): o is Order => !!o && o.status !== "cancelled"), [orderIds, orders]);
  const live = mine.filter((o) => o.status !== "completed" && o.status !== "served");
  // Everything on this table still owed, whoever ordered it.
  const due = useMemo(() => Object.values(orders).filter((o) => o.tableIds?.includes(table.id) && o.status !== "cancelled" && o.status !== "draft" && o.totals.balance > 0), [orders, table.id]);
  const latest = live.at(-1) ?? mine.at(-1);

  const service = async (kind: "call" | "bill") => {
    try {
      if (kind === "call") await api.tables.callWaiter(table.id);
      else await api.tables.requestBill(table.id, "guest");
      toast.success(kind === "call" ? ts("called") : ts("billAsked"));
    } catch {
      toast.error(ts("failed"));
    }
  };

  return (
    <>
      <div className="fixed inset-x-0 z-30 mx-auto flex max-w-md items-center gap-2 px-3 transition-[bottom]" style={{ bottom: cart.length ? "5.25rem" : "max(0.75rem, env(safe-area-inset-bottom))" }}>
        {latest ? (
          <button type="button" onClick={() => setOpen(true)} className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full border bg-background/95 py-1.5 ps-1.5 pe-4 text-start shadow-lg backdrop-blur">
            <span className={cn("grid size-9 shrink-0 place-items-center rounded-full text-white", latest.status === "new" ? "bg-amber-500" : "bg-[var(--guest)]")}>
              {(() => {
                const Ico = ICONS[STEPS[stepOf(latest)]];
                return <Ico className="size-4" />;
              })()}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{latest.status === "new" ? t("waiting") : t(`step.${STEPS[stepOf(latest)]}`)}</span>
              <span className="block truncate text-[11px] text-muted-foreground">{t("order", { number: fmt.digits(String(latest.number)) })}</span>
            </span>
          </button>
        ) : (
          <span className="flex-1" />
        )}
        {callWaiter ? (
          <button type="button" onClick={() => void service("call")} className="grid size-12 shrink-0 place-items-center rounded-full border bg-background/95 shadow-lg backdrop-blur" aria-label={ts("call")} title={ts("call")}>
            <Bell className="size-5" />
          </button>
        ) : null}
        {payAtTable && due.length ? (
          <button type="button" onClick={() => setPaying(true)} className="flex h-12 shrink-0 items-center gap-1.5 rounded-full bg-foreground px-4 text-sm font-semibold text-background shadow-lg">
            <CreditCard className="size-4" />
            {ts("pay")}
          </button>
        ) : mine.length ? (
          <button type="button" onClick={() => void service("bill")} className="grid size-12 shrink-0 place-items-center rounded-full border bg-background/95 shadow-lg backdrop-blur" aria-label={ts("bill")} title={ts("bill")}>
            <ReceiptText className="size-5" />
          </button>
        ) : null}
      </div>

      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent className="mx-auto max-h-[88dvh] max-w-md">
          <div className="px-5 pt-3">
            <DrawerTitle className="font-display text-xl font-semibold rtl:font-bold">{t("title")}</DrawerTitle>
            <DrawerDescription>{t("subtitle", { code: table.code })}</DrawerDescription>
          </div>
          <ul className="no-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto p-5">
            {[...mine].reverse().map((o) => (
              <OrderSteps key={o.id} o={o} />
            ))}
          </ul>
        </DrawerContent>
      </Drawer>
      <PaySheet open={paying} onClose={() => setPaying(false)} table={table} orders={due} />
    </>
  );
}

function OrderSteps({ o }: { o: Order }) {
  const t = useTranslations("guest.tracker");
  const fmt = useFormat();
  const l = useL();
  const now = useNow(15_000);
  const at = stepOf(o);
  const waiting = o.status === "new";
  return (
    <li className="rounded-2xl border p-4">
      <div className="flex items-baseline justify-between gap-2">
        <p className="font-semibold">{t("order", { number: fmt.digits(String(o.number)) })}</p>
        <p className="text-xs text-muted-foreground">{fmt.relative(o.createdAt, now)}</p>
      </div>
      {waiting ? <p className="mt-1 rounded-lg bg-chip-warning px-2.5 py-1.5 text-xs text-chip-warning-foreground">{t("approval")}</p> : null}
      <ol className="mt-4 grid grid-cols-4 gap-1">
        {STEPS.map((s, i) => {
          const Ico = ICONS[s];
          const done = i < at || (i === at && s === "served");
          const current = i === at && !waiting && s !== "served";
          return (
            <li key={s} className="flex flex-col items-center gap-1.5 text-center">
              <span className="relative flex w-full items-center justify-center">
                {i > 0 ? <span className={cn("absolute end-1/2 top-1/2 h-0.5 w-full -translate-y-1/2", i <= at ? "bg-[var(--guest)]" : "bg-border")} /> : null}
                <motion.span
                  animate={current ? { scale: [1, 1.12, 1] } : { scale: 1 }}
                  transition={current ? { repeat: Infinity, duration: 1.6 } : undefined}
                  className={cn("relative grid size-9 place-items-center rounded-full border-2", done || current ? "border-[var(--guest)] bg-[var(--guest)] text-white" : "bg-background text-muted-foreground")}
                >
                  {done ? <Check className="size-4" /> : <Ico className="size-4" />}
                </motion.span>
              </span>
              <span className={cn("text-[11px] leading-tight", i <= at ? "font-semibold" : "text-muted-foreground")}>{t(`step.${s}`)}</span>
            </li>
          );
        })}
      </ol>
      <ul className="mt-4 space-y-1 border-t pt-3 text-sm">
          {o.lines
            .filter((x) => !x.voided)
            .map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-2">
                <span className="truncate">
                  <span className="text-muted-foreground tabular-nums">{fmt.integer(x.qty)}×</span> {l.t(x.nameSnapshot)}
                </span>
                {x.kdsState === "done" ? <Check className="size-3.5 shrink-0 text-emerald-600" /> : x.kdsState === "cooking" ? <ChefHat className="size-3.5 shrink-0 text-[var(--guest)]" /> : null}
              </li>
            ))}
      </ul>
    </li>
  );
}
