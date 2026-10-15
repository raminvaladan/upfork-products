"use client";

import { Check, CreditCard, Loader2, QrCode, Star, Wallet } from "lucide-react";
import { motion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Illustration } from "@/components/media/illustration";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { Textarea } from "@/components/ui/textarea";
import { useFormat, useL } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { api } from "@/mock/api";
import type { DiningTable, Order, PaymentMethod, ReviewTag } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { useGuest, useGuestTable } from "./guest-state";

const METHODS: { id: PaymentMethod; icon: typeof CreditCard }[] = [
  { id: "card", icon: CreditCard },
  { id: "wallet", icon: Wallet },
  { id: "qr", icon: QrCode },
];
const TAGS: ReviewTag[] = ["food", "service", "speed", "ambience", "value"];

export function PaySheet({ open, onClose, table, orders }: { open: boolean; onClose: () => void; table: DiningTable; orders: Order[] }) {
  return (
    <Drawer open={open} onOpenChange={(o) => !o && onClose()}>
      <DrawerContent className="mx-auto max-h-[92dvh] max-w-md">{open ? <Flow table={table} orders={orders} onClose={onClose} /> : null}</DrawerContent>
    </Drawer>
  );
}

type Stage = { kind: "pay" } | { kind: "paying" } | { kind: "review"; ids: string[]; paid: number } | { kind: "thanks" };

function Flow({ table, orders, onClose }: { table: DiningTable; orders: Order[]; onClose: () => void }) {
  const t = useTranslations("guest.pay");
  const tm = useTranslations("data.paymentMethod");
  const tt = useTranslations("data.reviewTag");
  const l = useL();
  const fmt = useFormat();
  const locale = useLocale() as "en" | "fa";
  const tipping = useDb((d) => d.settings.payments.tipping);
  const allMethods = useDb((d) => d.settings.payments.methods);
  const { name } = useGuestTable(table.id);
  const markReviewed = useGuest((s) => s.reviewed);
  const methods = useMemo(() => METHODS.filter((m) => allMethods.some((x) => x.method === m.id && x.enabled)), [allMethods]);
  const [stage, setStage] = useState<Stage>({ kind: "pay" });
  const [tip, setTip] = useState(tipping.enabled ? (tipping.presets.find((p) => p > 0) ?? 0) : 0);
  const [method, setMethod] = useState<PaymentMethod>(methods[0]?.id ?? "card");
  const [rating, setRating] = useState(0);
  const [tags, setTags] = useState<ReviewTag[]>([]);
  const [comment, setComment] = useState("");
  const balance = orders.reduce((a, o) => a + o.totals.balance, 0);
  const tipBase = orders.reduce((a, o) => a + (tipping.base === "pre_tax" ? o.totals.subtotal - o.totals.lineDiscounts - o.totals.orderDiscounts : o.totals.total), 0);
  const tipAmount = Math.round((tipBase * tip) / 100);

  const pay = async () => {
    setStage({ kind: "paying" });
    await new Promise((r) => window.setTimeout(r, 1300));
    try {
      for (const [i, o] of orders.entries()) await api.orders.pay(o.id, [{ method, amount: o.totals.balance, tip: i === 0 ? tipAmount : 0 }]);
      setStage({ kind: "review", ids: orders.map((o) => o.id), paid: balance + tipAmount });
    } catch {
      toast.error(t("failed"));
      setStage({ kind: "pay" });
    }
  };

  const review = async (ids: string[]) => {
    try {
      await api.reviews.add({ orderId: ids[0], rating: rating as 1 | 2 | 3 | 4 | 5, tags, comment, authorName: name, locale });
      markReviewed(table.id, ids);
      setStage({ kind: "thanks" });
    } catch {
      toast.error(t("failed"));
    }
  };

  if (stage.kind === "paying")
    return (
      <div className="grid place-items-center gap-4 px-6 py-16 text-center">
        <motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }} className="grid size-16 place-items-center rounded-full bg-[var(--guest)]/15 text-[var(--guest)]">
          <Loader2 className="size-8" />
        </motion.span>
        <DrawerTitle className="font-display text-xl font-semibold rtl:font-bold">{t("processing")}</DrawerTitle>
        <DrawerDescription>{t("processingHint", { method: tm(method) })}</DrawerDescription>
      </div>
    );

  if (stage.kind === "review")
    return (
      <div className="space-y-5 px-6 pt-4 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-3 rounded-2xl bg-chip-success p-3 text-chip-success-foreground">
          <span className="grid size-10 place-items-center rounded-full bg-white/60">
            <Check className="size-5" />
          </span>
          <div>
            <DrawerTitle className="font-semibold">{t("paid", { amount: fmt.money(stage.paid) })}</DrawerTitle>
            <DrawerDescription className="text-xs text-current/80">{t("receiptSent")}</DrawerDescription>
          </div>
        </div>
        <div className="text-center">
          <p className="font-display text-xl font-semibold rtl:font-bold">{t("rate")}</p>
          <div className="mt-3 flex justify-center gap-1.5" role="radiogroup" aria-label={t("rate")}>
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={String(n)} onClick={() => setRating(n)} className="p-1 transition-transform active:scale-90">
                <Star className={cn("size-9", n <= rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40")} />
              </button>
            ))}
          </div>
        </div>
        {rating ? (
          <>
            <div className="flex flex-wrap justify-center gap-1.5">
              {TAGS.map((x) => (
                <button key={x} type="button" aria-pressed={tags.includes(x)} onClick={() => setTags(tags.includes(x) ? tags.filter((y) => y !== x) : [...tags, x])} className={cn("rounded-full border px-3 py-1.5 text-sm transition-colors", tags.includes(x) ? "border-transparent bg-[var(--guest)] text-white" : "")}>
                  {tt(x)}
                </button>
              ))}
            </div>
            <Textarea rows={3} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={t("comment")} />
            <button type="button" onClick={() => void review(stage.ids)} className="h-12 w-full rounded-2xl bg-[var(--guest)] font-semibold text-white shadow-lg">
              {t("send")}
            </button>
          </>
        ) : null}
        <button type="button" onClick={onClose} className="w-full text-center text-sm text-muted-foreground underline-offset-4 hover:underline">
          {t("skip")}
        </button>
      </div>
    );

  if (stage.kind === "thanks")
    return (
      <div className="grid place-items-center gap-2 px-6 pt-6 pb-[max(2rem,env(safe-area-inset-bottom))] text-center">
        <Illustration name="receipt-heart" size={170} />
        <DrawerTitle className="font-display text-2xl font-semibold rtl:font-bold">{t("thanks")}</DrawerTitle>
        <DrawerDescription>{t("thanksHint")}</DrawerDescription>
        <button type="button" onClick={onClose} className="mt-4 h-11 rounded-full border px-6 text-sm font-semibold">
          {t("close")}
        </button>
      </div>
    );

  return (
    <>
      <div className="px-5 pt-3">
        <DrawerTitle className="font-display text-xl font-semibold rtl:font-bold">{t("title")}</DrawerTitle>
        <DrawerDescription>{t("subtitle", { code: table.code })}</DrawerDescription>
      </div>
      <div className="no-scrollbar min-h-0 flex-1 space-y-5 overflow-y-auto p-5">
        <ul className="space-y-2 rounded-2xl bg-muted/50 p-3 text-sm">
          {orders.map((o) => (
            <li key={o.id}>
              <p className="flex justify-between font-semibold">
                <span>{t("order", { number: fmt.digits(String(o.number)) })}</span>
                <span className="tabular-nums">{fmt.money(o.totals.balance)}</span>
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {o.lines
                  .filter((x) => !x.voided)
                  .map((x) => `${fmt.integer(x.qty)}× ${l.t(x.nameSnapshot)}`)
                  .join(" · ")}
              </p>
            </li>
          ))}
        </ul>
        {tipping.enabled ? (
          <div>
            <p className="mb-2 text-sm font-semibold">{t("tip")}</p>
            <div className="grid grid-cols-4 gap-2">
              {tipping.presets.map((p) => (
                <button key={p} type="button" onClick={() => setTip(p)} aria-pressed={tip === p} className={cn("rounded-xl border py-2.5 text-sm font-semibold tabular-nums", tip === p && "border-transparent bg-[var(--guest)] text-white")}>
                  {p ? fmt.percent(p / 100, p % 1 ? 1 : 0) : t("noTip")}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <div>
          <p className="mb-2 text-sm font-semibold">{t("method")}</p>
          <div className="grid grid-cols-3 gap-2">
            {methods.map((m) => (
              <button key={m.id} type="button" onClick={() => setMethod(m.id)} aria-pressed={method === m.id} className={cn("flex flex-col items-center gap-1.5 rounded-xl border py-3 text-xs font-medium", method === m.id && "border-[var(--guest)] bg-[var(--guest)]/10")}>
                <m.icon className="size-5" />
                {tm(m.id)}
              </button>
            ))}
          </div>
        </div>
        <dl className="space-y-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">{t("due")}</dt>
            <dd className="tabular-nums">{fmt.money(balance)}</dd>
          </div>
          {tipAmount ? (
            <div className="flex justify-between">
              <dt className="text-muted-foreground">{t("tipLine")}</dt>
              <dd className="tabular-nums">{fmt.money(tipAmount)}</dd>
            </div>
          ) : null}
        </dl>
      </div>
      <div className="border-t p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <button type="button" onClick={() => void pay()} disabled={!balance} className="flex h-13 w-full items-center justify-between rounded-2xl bg-foreground px-5 py-3.5 font-semibold text-background shadow-lg disabled:opacity-60">
          <span>{t("payNow")}</span>
          <span className="tabular-nums">{fmt.money(balance + tipAmount)}</span>
        </button>
        <p className="mt-2 text-center text-[11px] text-muted-foreground">{t("simulated")}</p>
      </div>
    </>
  );
}
