"use client";

import { RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { confirmWithPin } from "@/components/domain/confirm";
import { Money } from "@/components/domain/money";
import { MoneyInput } from "@/components/domain/money-input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Segmented } from "@/components/ui/segmented";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { methodIcon } from "@/features/pos/payment/payments-list";
import { useFormat } from "@/hooks/use-format";
import { cn } from "@/lib/utils";
import { partyName } from "@/lib/invoice";
import { api } from "@/mock/api";
import type { Payment, PaymentMethod } from "@/mock/types";
import { getDb } from "@/store/db";
import { useDb } from "@/store/hooks";

const METHODS: PaymentMethod[] = ["cash", "card", "bank_transfer", "wallet", "qr", "gift_card"];

/** Record a payment against an unpaid invoice or an open order with a balance. */
export function PaymentForm({ invoiceId, orderId, onDone }: { invoiceId?: string; orderId?: string; onDone: (id?: string) => void }) {
  const t = useTranslations("finance.payments.form");
  const tf = useTranslations("finance");
  const tm = useTranslations("data.paymentMethod");
  const tc = useTranslations("common.actions");
  const fmt = useFormat();
  const invoices = useDb((d) => d.invoices);
  const orders = useDb((d) => d.orders);
  const [kind, setKind] = useState<"invoice" | "order">(orderId ? "order" : "invoice");
  const [target, setTarget] = useState(invoiceId ?? orderId ?? "");
  const openInvoices = useMemo(() => Object.values(invoices).filter((i) => i.status !== "void" && i.status !== "refunded" && i.totals.balance > 0).sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)), [invoices]);
  const openOrders = useMemo(() => Object.values(orders).filter((o) => ["new", "accepted", "preparing", "ready", "served", "out_for_delivery"].includes(o.status) && o.totals.balance > 0).sort((a, b) => b.createdAt.localeCompare(a.createdAt)), [orders]);
  const balance = kind === "invoice" ? (invoices[target]?.totals.balance ?? 0) : (orders[target]?.totals.balance ?? 0);
  const [method, setMethod] = useState<PaymentMethod>("card");
  const [amount, setAmount] = useState<number | undefined>(balance || undefined);
  const [tip, setTip] = useState<number | undefined>(undefined);
  const [reference, setReference] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const pick = (id: string) => {
    setTarget(id);
    setAmount((kind === "invoice" ? invoices[id]?.totals.balance : orders[id]?.totals.balance) || undefined);
  };
  const tooMuch = !!amount && !!balance && amount > balance;
  const valid = !!target && !!amount && amount > 0 && !tooMuch;

  const save = async () => {
    if (!valid) return;
    setBusy(true);
    try {
      const id = await api.payments.record({ invoiceId: kind === "invoice" ? target : undefined, orderId: kind === "order" ? target : undefined, method, amount: amount!, tip: tip || 0, reference: reference.trim() || undefined, note: note.trim() || undefined });
      toast.success(t("saved", { code: getDb().payments[id]?.code ?? "" }));
      onDone(id);
    } catch {
      toast.error(tf("failed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <SheetHeader className="border-b pe-12">
        <SheetTitle className="font-display text-xl">{t("title")}</SheetTitle>
        <SheetDescription>{t("description")}</SheetDescription>
      </SheetHeader>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 md:p-6">
        <div className="space-y-1.5">
          <Label>{t("for")}</Label>
          <Segmented
            label={t("for")}
            size="sm"
            value={kind}
            onChange={(k) => {
              setKind(k);
              setTarget("");
              setAmount(undefined);
            }}
            options={[
              { value: "invoice", label: t("invoice") },
              { value: "order", label: t("order") },
            ]}
          />
          <Select value={target} onValueChange={pick}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder={kind === "invoice" ? t("pickInvoice") : t("pickOrder")} />
            </SelectTrigger>
            <SelectContent>
              {kind === "invoice"
                ? openInvoices.map((i) => (
                    <SelectItem key={i.id} value={i.id}>
                      <span className="font-mono text-xs" dir="ltr">
                        {i.code}
                      </span>
                      <span className="truncate">{partyName(i.customer.name, tf("walkInGuest"))}</span>
                      <span className="ms-auto text-xs text-muted-foreground">{fmt.money(i.totals.balance)}</span>
                    </SelectItem>
                  ))
                : openOrders.map((o) => (
                    <SelectItem key={o.id} value={o.id}>
                      <span className="font-mono text-xs" dir="ltr">
                        #{o.number}
                      </span>
                      <span className="ms-auto text-xs text-muted-foreground">{fmt.money(o.totals.balance)}</span>
                    </SelectItem>
                  ))}
            </SelectContent>
          </Select>
          {target ? <p className="text-xs text-muted-foreground">{t("balance", { amount: fmt.money(balance) })}</p> : null}
        </div>
        <div className="space-y-1.5">
          <Label>{t("method")}</Label>
          <div className="grid grid-cols-3 gap-2">
            {METHODS.map((m) => {
              const Icon = methodIcon[m];
              return (
                <button key={m} type="button" onClick={() => setMethod(m)} aria-pressed={method === m} className={cn("flex flex-col items-center gap-1 rounded-lg border px-2 py-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-primary/30", method === m ? "border-primary-edge bg-accent text-accent-foreground" : "hover:bg-muted")}>
                  <Icon className="size-4" />
                  {tm(m)}
                </button>
              );
            })}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>{t("amount")}</Label>
            <MoneyInput value={amount} onChange={setAmount} size="lg" aria-invalid={tooMuch} />
            {tooMuch ? <p className="text-xs text-destructive">{t("tooMuch")}</p> : null}
          </div>
          <div className="space-y-1.5">
            <Label>{t("tip")}</Label>
            <MoneyInput value={tip} onChange={setTip} size="lg" />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pay-ref">{t("reference")}</Label>
          <Input id="pay-ref" value={reference} onChange={(e) => setReference(e.target.value)} placeholder={t("referencePlaceholder")} dir="ltr" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pay-note">{t("note")}</Label>
          <Input id="pay-note" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
      </div>
      <SheetFooter className="flex-row justify-end gap-2 border-t">
        <Button variant="outline" onClick={() => onDone()}>
          {tc("cancel")}
        </Button>
        <Button onClick={() => void save()} disabled={!valid || busy}>
          {t("save", { amount: fmt.money((amount ?? 0) + (tip ?? 0)) })}
        </Button>
      </SheetFooter>
    </div>
  );
}

const REFUND_METHODS = ["original", "cash", "store_credit"] as const;

export function RefundPaymentDialog({ payment, open, onOpenChange }: { payment: Payment | undefined; open: boolean; onOpenChange: (o: boolean) => void }) {
  const t = useTranslations("finance.payments.detail");
  const tr = useTranslations("orders.refund");
  const tf = useTranslations("finance");
  const fmt = useFormat();
  const left = payment ? payment.amount - payment.refunds.reduce((s, r) => s + r.amount, 0) : 0;
  const [amount, setAmount] = useState<number | undefined>(left || undefined);
  const [reason, setReason] = useState("");
  const [method, setMethod] = useState<(typeof REFUND_METHODS)[number]>("original");
  const valid = !!payment && !!amount && amount > 0 && amount <= left && reason.trim().length > 0;
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (o) setAmount(left || undefined);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{payment ? t("refundTitle", { code: payment.code }) : ""}</DialogTitle>
          <DialogDescription>{t("refundMax", { amount: fmt.money(left) })}</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <MoneyInput value={amount} onChange={setAmount} size="lg" aria-invalid={!!amount && amount > left} />
          <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("reason")} aria-label={t("reason")} />
          <Segmented label={t("method")} size="sm" fill value={method} onChange={setMethod} options={REFUND_METHODS.map((m) => ({ value: m, label: tr(`methods.${m}`) }))} />
        </div>
        <DialogFooter>
          <Button
            disabled={!valid}
            onClick={async () => {
              const ok = await confirmWithPin({ title: tr("pinTitle", { amount: fmt.money(amount!) }), pin: true });
              if (!ok.ok) return;
              try {
                await api.payments.refund(payment!.id, { amount: amount!, reason: reason.trim(), method, approvedBy: ok.approvedBy });
                toast.success(t("refundDone", { amount: fmt.money(amount!) }));
                onOpenChange(false);
                setReason("");
              } catch {
                toast.error(tf("failed"));
              }
            }}
          >
            <RotateCcw />
            {t("refund")} <Money value={amount ?? 0} />
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
