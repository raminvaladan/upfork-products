"use client";

import { Ban, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { confirmWithPin } from "@/components/domain/confirm";
import { Money } from "@/components/domain/money";
import { MoneyInput } from "@/components/domain/money-input";
import { NumberStepper } from "@/components/domain/number-stepper";
import { OrderKot } from "@/components/print/kot";
import { PrintPreview } from "@/components/print/print-preview";
import { OrderReceipt, receiptPaper } from "@/components/print/receipt";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useFormat, useL } from "@/hooks/use-format";
import { lineTotal } from "@/lib/order-math";
import { cn } from "@/lib/utils";
import { api, ApiError } from "@/mock/api";
import type { Order } from "@/mock/types";
import { useDb } from "@/store/hooks";
import { useOrdersUi } from "./order-actions";

/** Mount once per orders page: print previews, the refund flow and the cancel dialog. */
export function OrderOverlays() {
  return (
    <>
      <PrintHost />
      <RefundHost />
      <CancelHost />
    </>
  );
}

function PrintHost() {
  const t = useTranslations("orders.actions");
  const job = useOrdersUi((s) => s.print);
  const set = useOrdersUi((s) => s.set);
  const order = useDb((d) => (job ? d.orders[job.orderId] : undefined));
  const settings = useDb((d) => d.settings);
  if (!job || !order) return null;
  const kot = job.kind === "kot";
  return (
    <PrintPreview open onOpenChange={(o) => !o && set({ print: null })} title={`${kot ? t("printKot") : t("printReceipt")} · #${order.number}`} paper={kot ? "80mm" : receiptPaper(settings)}>
      {kot ? <OrderKot orderId={order.id} reprint scope="all" /> : <OrderReceipt orderId={order.id} reprint={order.status === "completed"} />}
    </PrintPreview>
  );
}

function RefundHost() {
  const id = useOrdersUi((s) => s.refund);
  const set = useOrdersUi((s) => s.set);
  const order = useDb((d) => (id ? d.orders[id] : undefined));
  return (
    <Dialog open={!!order} onOpenChange={(o) => !o && set({ refund: null })}>
      <DialogContent className="sm:max-w-lg">{order ? <RefundForm key={order.id} order={order} onDone={() => set({ refund: null })} /> : null}</DialogContent>
    </Dialog>
  );
}

const REFUND_REASONS = ["wrongOrder", "quality", "slow", "duplicate", "goodwill", "other"] as const;
const METHODS = ["original", "cash", "store_credit"] as const;

function RefundForm({ order: o, onDone }: { order: Order; onDone: () => void }) {
  const t = useTranslations("orders.refund");
  const fmt = useFormat();
  const l = useL();
  const payments = useDb((d) => d.payments);
  const [mode, setMode] = useState<"lines" | "amount">("lines");
  const [qty, setQty] = useState<Record<string, number>>({});
  const [amount, setAmount] = useState<number | undefined>(undefined);
  const [reason, setReason] = useState<(typeof REFUND_REASONS)[number]>("quality");
  const [method, setMethod] = useState<(typeof METHODS)[number]>("original");
  const [restock, setRestock] = useState(false);
  const [busy, setBusy] = useState(false);

  const paid = o.paymentIds.reduce((s, id) => s + (payments[id]?.amount ?? 0), 0);
  const refunded = o.paymentIds.reduce((s, id) => s + (payments[id]?.refunds.reduce((r, x) => r + x.amount, 0) ?? 0), 0);
  const left = Math.max(0, paid - refunded);
  const lines = o.lines.filter((x) => !x.voided);
  // Tax, service and discounts spread over the lines, so refunding every line gives back the whole bill.
  const ratio = o.totals.subtotal > 0 ? (o.totals.total - o.totals.tip) / o.totals.subtotal : 1;
  const byLines = useMemo(() => Math.round(lines.reduce((s, x) => s + (lineTotal(x) / x.qty) * (qty[x.id] ?? 0), 0) * ratio), [lines, qty, ratio]);
  const total = mode === "lines" ? Math.min(byLines, left) : (amount ?? 0);
  const error = !total ? t("nothing") : total > left ? t("tooMuch") : null;

  const submit = async () => {
    if (error) return;
    const r = await confirmWithPin({ title: t("pinTitle", { amount: fmt.money(total) }), pin: true });
    if (!r.ok) return;
    setBusy(true);
    try {
      await api.orders.refund(o.id, {
        amount: total,
        reason: t(`reasons.${reason}`),
        method,
        lines: mode === "lines" ? Object.entries(qty).filter(([, n]) => n > 0).map(([lineId, n]) => ({ lineId, qty: n })) : undefined,
        restock: mode === "lines" ? restock : undefined,
        approvedBy: r.approvedBy,
      });
      toast.success(t("done", { amount: fmt.money(total), number: fmt.digits(`#${o.number}`) }));
      onDone();
    } catch (e) {
      if (e instanceof ApiError) toast.error(e.message);
      else throw e;
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("title", { number: `#${fmt.digits(o.number)}` })}</DialogTitle>
        <DialogDescription>{t("description")}</DialogDescription>
      </DialogHeader>
      <div className="space-y-4">
        <Segmented
          label={t("title", { number: "" })}
          value={mode}
          onChange={setMode}
          fill
          options={[
            { value: "lines", label: t("byLines") },
            { value: "amount", label: t("byAmount") },
          ]}
        />
        {mode === "lines" ? (
          <ul className="max-h-64 divide-y overflow-y-auto rounded-md border">
            {lines.map((x) => (
              <li key={x.id} className="flex items-center gap-3 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    <span className="tabular-nums">{fmt.integer(x.qty)}×</span> {l.t(x.nameSnapshot)}
                  </p>
                  <Money value={lineTotal(x)} className="text-xs text-muted-foreground" />
                </div>
                <NumberStepper value={qty[x.id] ?? 0} onChange={(n) => setQty((q) => ({ ...q, [x.id]: n }))} max={x.qty} size="sm" label={t("qty")} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor="refund-amount">{t("amount")}</Label>
            <MoneyInput id="refund-amount" value={amount} onChange={setAmount} size="lg" autoFocus aria-invalid={!!amount && amount > left} />
            <p className="text-xs text-muted-foreground">{t("max", { amount: fmt.money(left) })}</p>
          </div>
        )}
        <fieldset className="space-y-1.5">
          <legend className="mb-1.5 text-sm font-medium">{t("reason")}</legend>
          <div className="flex flex-wrap gap-1.5">
            {REFUND_REASONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setReason(r)}
                aria-pressed={reason === r}
                className={cn(
                  "h-8 rounded-full border px-3 text-[0.8125rem] font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-primary/30",
                  reason === r ? "border-primary-edge bg-accent text-accent-foreground" : "hover:bg-muted",
                )}
              >
                {t(`reasons.${r}`)}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="space-y-1.5">
          <p className="text-sm font-medium">{t("method")}</p>
          <Segmented label={t("method")} value={method} onChange={setMethod} fill size="sm" options={METHODS.map((m) => ({ value: m, label: t(`methods.${m}`) }))} />
        </div>
        {mode === "lines" ? (
          <label className="flex items-center justify-between gap-3 rounded-md border px-3 py-2.5 text-sm">
            {t("restock")}
            <Switch checked={restock} onCheckedChange={setRestock} />
          </label>
        ) : null}
      </div>
      <DialogFooter className="items-center gap-3 sm:justify-between">
        <div className="text-sm">
          <span className="text-muted-foreground">{t("total")}: </span>
          <Money value={total} className="font-semibold" />
          {error && total ? <p className="text-xs text-destructive">{error}</p> : null}
        </div>
        <Button onClick={() => void submit()} disabled={!!error || busy}>
          <RotateCcw />
          {t("submit", { amount: fmt.money(total) })}
        </Button>
      </DialogFooter>
    </>
  );
}

const CANCEL_REASONS = ["guestLeft", "duplicate", "outOfStock", "wrongOrder", "other"] as const;

function CancelHost() {
  const t = useTranslations("orders.actions");
  const tc = useTranslations("common.actions");
  const fmt = useFormat();
  const id = useOrdersUi((s) => s.cancel);
  const set = useOrdersUi((s) => s.set);
  const order = useDb((d) => (id ? d.orders[id] : undefined));
  const [reason, setReason] = useState<(typeof CANCEL_REASONS)[number]>("guestLeft");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const close = () => {
    set({ cancel: null });
    setReason("guestLeft");
    setNote("");
  };
  const submit = async () => {
    if (!order) return;
    setBusy(true);
    try {
      await api.orders.cancel(order.id, reason === "other" && note.trim() ? note.trim() : t(`reasons.${reason}`));
      toast.success(t("cancelled", { number: fmt.digits(`#${order.number}`) }));
      close();
    } catch {
      toast.error(t("failed"));
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={!!order} onOpenChange={(o) => !o && close()}>
      <DialogContent className="sm:max-w-md">
        {order ? (
          <>
            <DialogHeader>
              <DialogTitle>{t("cancelTitle", { number: `#${fmt.digits(order.number)}` })}</DialogTitle>
              <DialogDescription>{t("cancelBody")}</DialogDescription>
            </DialogHeader>
            <fieldset>
              <legend className="mb-2 text-sm font-medium">{t("cancelReason")}</legend>
              <div className="flex flex-wrap gap-1.5">
                {CANCEL_REASONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setReason(r)}
                    aria-pressed={reason === r}
                    className={cn(
                      "h-8 rounded-full border px-3 text-[0.8125rem] font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-primary/30",
                      reason === r ? "border-destructive/50 bg-chip-danger text-chip-danger-foreground" : "hover:bg-muted",
                    )}
                  >
                    {t(`reasons.${r}`)}
                  </button>
                ))}
              </div>
              {reason === "other" ? <Textarea className="mt-3" value={note} onChange={(e) => setNote(e.target.value)} rows={2} autoFocus aria-label={t("cancelReason")} /> : null}
            </fieldset>
            <DialogFooter>
              <Button variant="outline" onClick={close}>
                {tc("back")}
              </Button>
              <Button variant="destructive" onClick={() => void submit()} disabled={busy}>
                <Ban />
                {t("cancel")}
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
