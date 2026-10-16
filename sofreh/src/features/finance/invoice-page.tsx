"use client";

import { ArrowLeft, Ban, Copy, Download, Mail, Printer, RotateCcw, Wallet } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Guard, useCan } from "@/components/domain/can";
import { EmptyState } from "@/components/domain/empty-state";
import { Money } from "@/components/domain/money";
import { Ready } from "@/components/domain/ready";
import { InvoiceStatusChip, PaymentStatusChip } from "@/components/domain/status-chip";
import { PrintPreview } from "@/components/print/print-preview";
import { usePageCrumb } from "@/components/shell/breadcrumbs";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { methodIcon } from "@/features/pos/payment/payments-list";
import { useFormat } from "@/hooks/use-format";
import { Link, useRouter } from "@/i18n/navigation";
import { partyName } from "@/lib/invoice";
import { api } from "@/mock/api";
import type { Payment } from "@/mock/types";
import { useDb, useHistory, useNow } from "@/store/hooks";
import { InvoiceDocument } from "./invoice-document";
import { liveStatus } from "./invoices-view";
import { Paper } from "./paper";
import { PaymentForm, RefundPaymentDialog } from "./payment-dialogs";

export function InvoicePage({ id }: { id: string }) {
  return (
    <Ready fallback={<Skeleton className="h-[40rem] w-full" />}>
      <Guard resource="invoices">
        <Body id={id} />
      </Guard>
    </Ready>
  );
}

function Body({ id }: { id: string }) {
  const t = useTranslations("finance.invoice");
  const tf = useTranslations("finance");
  const tm = useTranslations("data.paymentMethod");
  const fmt = useFormat();
  const router = useRouter();
  const { can, special } = useCan();
  const now = useNow(60_000);
  const inv = useDb((d) => d.invoices[id]);
  const history = useHistory(!inv);
  const allPayments = useDb((d) => d.payments);
  const payments = useMemo(() => (inv ? inv.paymentIds.map((p) => allPayments[p]).filter(Boolean) : []), [inv, allPayments]);
  const [printing, setPrinting] = useState(false);
  const [recording, setRecording] = useState(false);
  const [emailing, setEmailing] = useState(false);
  const [voiding, setVoiding] = useState(false);
  const [refunding, setRefunding] = useState<Payment | undefined>();
  usePageCrumb(inv?.code ?? null);

  if (!inv) {
    if (history !== "ready") return <Skeleton className="h-[40rem] w-full" />;
    return (
      <EmptyState
        illustration="receipt-heart"
        title={t("notFound")}
        action={
          <Button asChild variant="outline">
            <Link href="/finance/invoices">{t("back")}</Link>
          </Button>
        }
      />
    );
  }
  const status = liveStatus(inv, now);
  const doc = { ...inv, status };
  const edit = can("invoices", "edit");
  const refundable = payments.filter((p) => p.refunds.reduce((s, r) => s + r.amount, 0) < p.amount);

  return (
    <div className="space-y-5">
      <Button asChild variant="ghost" size="sm" className="-ms-2 text-muted-foreground">
        <Link href="/finance/invoices">
          <ArrowLeft className="rtl:-scale-x-100" />
          {t("back")}
        </Link>
      </Button>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-[1.75rem] font-semibold tracking-tight" dir="ltr">
              {inv.code}
            </h1>
            <InvoiceStatusChip status={status} />
          </div>
          <p className="text-sm text-muted-foreground">
            {partyName(inv.customer.name, tf("walkInGuest"))} · {fmt.date(inv.issuedAt, "medium")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {edit && status !== "void" && status !== "refunded" && inv.totals.balance > 0 && can("payments", "create") ? (
            <Button onClick={() => setRecording(true)}>
              <Wallet />
              {t("record")}
            </Button>
          ) : null}
          <Button variant="outline" onClick={() => setPrinting(true)}>
            <Printer />
            {t("print")}
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              toast.message(t("downloadHint"));
              setPrinting(true);
            }}
          >
            <Download />
            {t("download")}
          </Button>
          <Button variant="outline" onClick={() => setEmailing(true)}>
            <Mail />
            {t("email")}
          </Button>
          {edit ? (
            <Button
              variant="outline"
              onClick={async () => {
                const nid = await api.invoices.duplicate(inv.id);
                if (nid) router.push(`/finance/invoices/${nid}`);
              }}
            >
              <Copy />
              {t("duplicate")}
            </Button>
          ) : null}
          {special("issue_refunds") && refundable.length ? (
            <Button variant="outline" onClick={() => setRefunding(refundable[refundable.length - 1])}>
              <RotateCcw />
              {t("refund")}
            </Button>
          ) : null}
          {edit && status !== "void" && !payments.length ? (
            <Button variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setVoiding(true)}>
              <Ban />
              {t("void")}
            </Button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px] xl:items-start">
        <Paper>
          <InvoiceDocument inv={doc} payments={payments} />
        </Paper>
        <aside className="space-y-4 xl:sticky xl:top-20">
          <section className="rounded-xl border bg-card p-4">
            <dl className="space-y-1.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{tf("invoice.doc.total")}</dt>
                <dd className="font-semibold">
                  <Money value={inv.totals.total} />
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">{tf("invoice.doc.paid")}</dt>
                <dd>
                  <Money value={inv.totals.paid} />
                </dd>
              </div>
              {status !== "void" ? (
                <div className="flex justify-between border-t pt-1.5 text-base">
                  <dt className="font-medium">{tf("invoice.doc.balance")}</dt>
                  <dd className="font-semibold">
                    <Money value={inv.totals.balance} />
                  </dd>
                </div>
              ) : null}
            </dl>
          </section>
          <section className="rounded-xl border bg-card">
            <h3 className="border-b px-4 py-2.5 text-sm font-semibold">{tf("invoice.doc.payments")}</h3>
            {payments.length ? (
              <ul className="divide-y">
                {payments.map((p) => {
                  const Icon = methodIcon[p.method];
                  return (
                    <li key={p.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted">
                        <Icon className="size-4 text-muted-foreground" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{tm(p.method)}</span>
                        <span className="block text-xs text-muted-foreground">
                          <span className="font-mono" dir="ltr">
                            {p.code}
                          </span>{" "}
                          · {fmt.date(p.at, "monthDay")}
                        </span>
                      </span>
                      <span className="flex flex-col items-end gap-1">
                        <Money value={p.amount} className="font-semibold" />
                        <PaymentStatusChip status={p.status} size="sm" />
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-4 py-6 text-center text-sm text-muted-foreground">—</p>
            )}
          </section>
        </aside>
      </div>

      <PrintPreview open={printing} onOpenChange={setPrinting} title={`${tf("invoice.doc.title")} · ${inv.code}`} paper="a4">
        <InvoiceDocument inv={doc} payments={payments} />
      </PrintPreview>
      <Sheet open={recording} onOpenChange={setRecording}>
        <SheetContent className="w-full gap-0 p-0 sm:max-w-md">{recording ? <PaymentForm invoiceId={inv.id} onDone={() => setRecording(false)} /> : null}</SheetContent>
      </Sheet>
      <EmailDialog open={emailing} onOpenChange={setEmailing} id={inv.id} code={inv.code} to={inv.customer.email ?? ""} />
      <VoidDialog open={voiding} onOpenChange={setVoiding} id={inv.id} code={inv.code} />
      <RefundPaymentDialog payment={refunding} open={!!refunding} onOpenChange={(o) => !o && setRefunding(undefined)} />
    </div>
  );
}

function EmailDialog({ open, onOpenChange, id, code, to: initial }: { open: boolean; onOpenChange: (o: boolean) => void; id: string; code: string; to: string }) {
  const t = useTranslations("finance.invoice");
  const tf = useTranslations("finance");
  const [to, setTo] = useState(initial);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("emailTitle", { code })}</DialogTitle>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="inv-to">{t("emailTo")}</Label>
          <Input id="inv-to" type="email" dir="ltr" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <DialogFooter>
          <Button
            disabled={!/^\S+@\S+\.\S+$/.test(to)}
            onClick={async () => {
              try {
                await api.invoices.email(id, to);
                toast.success(t("emailSent", { code, to }));
                onOpenChange(false);
              } catch {
                toast.error(tf("failed"));
              }
            }}
          >
            <Mail />
            {t("email")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function VoidDialog({ open, onOpenChange, id, code }: { open: boolean; onOpenChange: (o: boolean) => void; id: string; code: string }) {
  const t = useTranslations("finance.invoice");
  const tf = useTranslations("finance");
  const [reason, setReason] = useState("");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("voidTitle", { code })}</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground">{t("voidBody")}</p>
        <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t("voidReason")} aria-label={t("voidReason")} autoFocus />
        <DialogFooter>
          <Button
            variant="destructive"
            disabled={!reason.trim()}
            onClick={async () => {
              try {
                await api.invoices.void(id, reason.trim());
                toast.success(t("voided", { code }));
                onOpenChange(false);
              } catch {
                toast.error(tf("failed"));
              }
            }}
          >
            <Ban />
            {t("void")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
