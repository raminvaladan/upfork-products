"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { CircleDot, RotateCcw, Wallet } from "lucide-react";
import { parseAsArrayOf, parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { DataTable } from "@/components/data-table/data-table";
import { ColumnsMenu, ExportButton, SearchInput } from "@/components/data-table/toolbar";
import { Guard, useCan } from "@/components/domain/can";
import { NoResults } from "@/components/domain/empty-state";
import { FilterPopover } from "@/components/domain/filter-popover";
import { Money } from "@/components/domain/money";
import { Ready } from "@/components/domain/ready";
import { PaymentStatusChip } from "@/components/domain/status-chip";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Segmented } from "@/components/ui/segmented";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { methodIcon } from "@/features/pos/payment/payments-list";
import { useFormat, useL } from "@/hooks/use-format";
import { Link } from "@/i18n/navigation";
import { DAY, dayStart, dateKey } from "@/lib/time";
import { cn } from "@/lib/utils";
import { WALK_IN_NAME } from "@/lib/invoice";
import type { Db, Payment, PaymentMethod } from "@/mock/types";
import { useDb, useHistory, useNow } from "@/store/hooks";
import { PaymentForm, RefundPaymentDialog } from "./payment-dialogs";

const RANGES = ["today", "7d", "30d"] as const;
const METHODS: PaymentMethod[] = ["cash", "card", "wallet", "qr", "gift_card", "points", "bank_transfer"];
const net = (p: Payment) => p.amount - p.refunds.reduce((s, r) => s + r.amount, 0);

export function PaymentsView() {
  return (
    <Ready fallback={<Skeleton className="h-[30rem] w-full" />}>
      <Guard resource="payments">
        <Body />
      </Guard>
    </Ready>
  );
}

function guestOf(p: Payment, db: Pick<Db, "orders" | "invoices" | "customers">, l: ReturnType<typeof useL>): string {
  const o = p.orderId ? db.orders[p.orderId] : undefined;
  const inv = p.invoiceId ? db.invoices[p.invoiceId] : undefined;
  const c = o?.customerId ? db.customers[o.customerId] : undefined;
  return c ? l.name(c) : (inv && inv.customer.name !== WALK_IN_NAME ? inv.customer.name : undefined) ?? o?.guestName ?? "";
}

function Body() {
  const t = useTranslations("finance.payments");
  const tm = useTranslations("data.paymentMethod");
  const ts = useTranslations("data.paymentStatus");
  const tc = useTranslations("common.ranges");
  const fmt = useFormat();
  const l = useL();
  const { can } = useCan();
  const now = useNow(60_000);
  const [q, set] = useQueryStates(
    { range: parseAsStringLiteral(RANGES).withDefault("today"), q: parseAsString.withDefault(""), method: parseAsArrayOf(parseAsStringLiteral(METHODS)).withDefault([]), record: parseAsString, pay: parseAsString },
    { history: "replace", scroll: false },
  );
  const history = useHistory(q.range !== "today");
  const payments = useDb((d) => d.payments);
  const orders = useDb((d) => d.orders);
  const invoices = useDb((d) => d.invoices);
  const customers = useDb((d) => d.customers);
  const db = useMemo(() => ({ orders, invoices, customers }), [orders, invoices, customers]);
  const from = dayStart(dateKey(now)).getTime() - (q.range === "today" ? 0 : (q.range === "7d" ? 6 : 29) * DAY);
  const inRange = useMemo(() => Object.values(payments).filter((p) => new Date(p.at).getTime() >= from).sort((a, b) => b.at.localeCompare(a.at)), [payments, from]);
  const rows = useMemo(() => {
    const needle = q.q.trim().toLowerCase();
    return inRange.filter((p) => (!q.method.length || q.method.includes(p.method)) && (!needle || `${p.code} ${p.reference ?? ""} ${guestOf(p, db, l)}`.toLowerCase().includes(needle)));
  }, [inRange, q.method, q.q, db, l]);
  const byMethod = useMemo(() => METHODS.map((m) => ({ m, list: inRange.filter((p) => p.method === m) })).filter((x) => x.list.length), [inRange]);
  const loading = q.range !== "today" && history !== "ready";
  const selected = q.pay ? payments[q.pay] : undefined;

  const columns = useMemo<ColumnDef<Payment, unknown>[]>(
    () => [
      { id: "code", accessorFn: (p) => p.code, header: t("columns.code"), meta: { label: t("columns.code") }, cell: ({ row: { original: p } }) => <span className="font-mono text-[0.8125rem] font-semibold" dir="ltr">{p.code}</span> },
      { id: "guest", accessorFn: (p) => guestOf(p, db, l), header: t("columns.guest"), meta: { label: t("columns.guest") }, cell: ({ row: { original: p } }) => <span className="block max-w-48 truncate">{guestOf(p, db, l) || <span className="text-muted-foreground">{t("walkIn")}</span>}</span> },
      { id: "date", accessorFn: (p) => p.at, header: t("columns.date"), meta: { label: t("columns.date") }, cell: ({ row: { original: p } }) => <span className="text-[0.8125rem] whitespace-nowrap text-muted-foreground tabular-nums">{q.range === "today" ? fmt.time(p.at) : fmt.dateTime(p.at)}</span> },
      {
        id: "method",
        accessorFn: (p) => p.method,
        header: t("columns.method"),
        meta: { label: t("columns.method"), csv: (p) => tm(p.method) },
        cell: ({ row: { original: p } }) => {
          const Icon = methodIcon[p.method];
          return (
            <span className="inline-flex items-center gap-1.5 text-[0.8125rem] whitespace-nowrap">
              <Icon className="size-4 text-muted-foreground" />
              {tm(p.method)}
            </span>
          );
        },
      },
      {
        id: "ref",
        accessorFn: (p) => p.invoiceId ?? p.orderId ?? "",
        header: t("columns.ref"),
        meta: { label: t("columns.ref") },
        cell: ({ row: { original: p } }) => {
          const inv = p.invoiceId ? invoices[p.invoiceId] : undefined;
          const o = p.orderId ? orders[p.orderId] : undefined;
          return inv ? (
            <Link href={`/finance/invoices/${inv.id}`} onClick={(e) => e.stopPropagation()} className="font-mono text-xs text-primary-ink hover:underline" dir="ltr">
              {inv.code}
            </Link>
          ) : o ? (
            <Link href={`/orders/${o.id}`} onClick={(e) => e.stopPropagation()} className="font-mono text-xs text-primary-ink hover:underline" dir="ltr">
              {fmt.digits(`#${o.number}`)}
            </Link>
          ) : null;
        },
      },
      { id: "amount", accessorFn: (p) => p.amount, header: t("columns.amount"), meta: { label: t("columns.amount"), align: "end", csv: (p) => fmt.moneyNumber(p.amount) }, cell: ({ row: { original: p } }) => <Money value={p.amount} className="font-semibold" /> },
      { id: "tip", accessorFn: (p) => p.tip, header: t("columns.tip"), meta: { label: t("columns.tip"), align: "end" }, cell: ({ row: { original: p } }) => (p.tip ? <Money value={p.tip} className="text-[0.8125rem] text-muted-foreground" /> : <span className="text-muted-foreground/50">—</span>) },
      { id: "status", accessorFn: (p) => p.status, header: t("columns.status"), meta: { label: t("columns.status"), csv: (p) => ts(p.status) }, cell: ({ row: { original: p } }) => <PaymentStatusChip status={p.status} size="sm" /> },
    ],
    [t, tm, ts, fmt, l, db, invoices, orders, q.range],
  );

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          can("payments", "create") ? (
            <Button onClick={() => void set({ record: "1" })}>
              <Wallet />
              {t("record")}
            </Button>
          ) : null
        }
      >
        <Segmented
          label={t("title")}
          size="sm"
          value={q.range}
          onChange={(v) => void set({ range: v })}
          options={[
            { value: "today", label: tc("today") },
            { value: "7d", label: tc("last7") },
            { value: "30d", label: tc("last30") },
          ]}
        />
      </PageHeader>
      {loading ? (
        <Skeleton className="mb-5 h-20" />
      ) : (
        <ul className="mb-5 flex gap-3 overflow-x-auto pb-1">
          {byMethod.map(({ m, list }) => {
            const Icon = methodIcon[m];
            const on = q.method.includes(m);
            return (
              <li key={m} className="shrink-0">
                <button type="button" onClick={() => void set({ method: on ? q.method.filter((x) => x !== m) : [...q.method, m] })} aria-pressed={on} className={cn("flex min-w-40 items-center gap-3 rounded-xl border bg-card px-4 py-3 text-start shadow-xs transition-colors outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-primary/30", on && "border-primary-edge bg-accent")}>
                  <span className="grid size-9 place-items-center rounded-lg bg-muted">
                    <Icon className="size-4 text-muted-foreground" />
                  </span>
                  <span>
                    <span className="block text-xs text-muted-foreground">
                      {tm(m)} · {t("summary", { count: list.length })}
                    </span>
                    <Money value={list.reduce((s, p) => s + net(p), 0)} className="text-base font-semibold" />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <DataTable
        data={rows}
        columns={columns}
        getRowId={(p) => p.id}
        loading={loading}
        onRowClick={(p) => void set({ pay: p.id })}
        storageKey="payments"
        initialSorting={[{ id: "date", desc: true }]}
        empty={<NoResults onClear={() => void set({ q: "", method: [] })} />}
        toolbar={(table) => (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <SearchInput value={q.q} onChange={(v) => void set({ q: v })} placeholder={t("search")} className="w-full sm:w-72" />
              <FilterPopover label={t("columns.method")} icon={<CircleDot className="size-3.5" />} value={q.method} onChange={(v) => void set({ method: v as PaymentMethod[] })} options={METHODS.map((m) => ({ value: m, label: tm(m), count: inRange.filter((p) => p.method === m).length }))} />
            </div>
            <div className="flex items-center gap-2">
              <ColumnsMenu table={table} />
              <ExportButton table={table} name="payments" />
            </div>
          </div>
        )}
      />
      <Sheet open={!!q.record} onOpenChange={(o) => !o && void set({ record: null })}>
        <SheetContent className="w-full gap-0 p-0 sm:max-w-md">{q.record ? <PaymentForm onDone={(id) => void set({ record: null, pay: id ?? null })} /> : null}</SheetContent>
      </Sheet>
      <Sheet open={!!selected} onOpenChange={(o) => !o && void set({ pay: null })}>
        <SheetContent className="w-full gap-0 p-0 sm:max-w-md">{selected ? <PaymentDetail p={selected} guest={guestOf(selected, db, l)} /> : null}</SheetContent>
      </Sheet>
    </>
  );
}

function PaymentDetail({ p, guest }: { p: Payment; guest: string }) {
  const t = useTranslations("finance.payments.detail");
  const tc = useTranslations("finance.payments.columns");
  const tm = useTranslations("data.paymentMethod");
  const tr = useTranslations("orders.refund.methods");
  const fmt = useFormat();
  const l = useL();
  const { special } = useCan();
  const staff = useDb((d) => d.staff);
  const order = useDb((d) => (p.orderId ? d.orders[p.orderId] : undefined));
  const invoice = useDb((d) => (p.invoiceId ? d.invoices[p.invoiceId] : undefined));
  const [refunding, setRefunding] = useState(false);
  const Icon = methodIcon[p.method];
  const left = net(p);
  const events = [{ at: p.at, text: t("created"), by: p.by, amount: p.amount }, ...p.refunds.map((r) => ({ at: r.at, text: `${t("refunded", { amount: fmt.money(r.amount) })} · ${r.reason} · ${tr(r.method)}`, by: r.by, amount: -r.amount }))].sort((a, b) => a.at.localeCompare(b.at));
  return (
    <div className="flex h-full min-h-0 flex-col">
      <SheetHeader className="border-b pe-12">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-muted">
            <Icon className="size-5 text-muted-foreground" />
          </span>
          <div className="min-w-0">
            <SheetTitle className="font-mono text-lg" dir="ltr">
              {p.code}
            </SheetTitle>
            <SheetDescription>
              {tm(p.method)} · {fmt.dateTime(p.at)}
            </SheetDescription>
          </div>
          <PaymentStatusChip status={p.status} />
        </div>
      </SheetHeader>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        <p className="font-display text-4xl font-semibold">
          <Money value={p.amount} />
        </p>
        <dl className="divide-y rounded-lg border text-sm">
          {guest ? <Row k={tc("guest")} v={guest} /> : null}
          {order ? <Row k={tc("ref")} v={<Link href={`/orders/${order.id}`} className="font-mono text-primary-ink hover:underline" dir="ltr">{fmt.digits(`#${order.number}`)}</Link>} /> : null}
          {invoice ? <Row k={tc("ref")} v={<Link href={`/finance/invoices/${invoice.id}`} className="font-mono text-primary-ink hover:underline" dir="ltr">{invoice.code}</Link>} /> : null}
          {p.tip ? <Row k={tc("tip")} v={<Money value={p.tip} />} /> : null}
          {p.reference ? <Row k={t("reference")} v={<span className="font-mono" dir="ltr">{p.reference}</span>} /> : null}
          {p.tendered ? <Row k={t("tendered")} v={<Money value={p.tendered} />} /> : null}
          {p.tendered ? <Row k={t("change")} v={<Money value={Math.max(0, p.tendered - p.amount)} />} /> : null}
          {staff[p.by] ? <Row k={t("by")} v={l.name(staff[p.by])} /> : null}
        </dl>
        <section>
          <h3 className="mb-2 text-sm font-semibold">{t("timeline")}</h3>
          <ol className="space-y-2">
            {events.map((e, i) => (
              <li key={i} className="flex gap-3 text-sm">
                <span className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", e.amount >= 0 ? "bg-success" : "bg-plum")} />
                <span className="min-w-0 flex-1">
                  {e.text}
                  <span className="block text-xs text-muted-foreground">
                    {fmt.dateTime(e.at)}
                    {staff[e.by] ? ` · ${l.name(staff[e.by])}` : ""}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </section>
        {special("issue_refunds") && left > 0 && p.status !== "failed" ? (
          <Button variant="outline" onClick={() => setRefunding(true)}>
            <RotateCcw />
            {t("refund")}
          </Button>
        ) : null}
      </div>
      <RefundPaymentDialog payment={p} open={refunding} onOpenChange={setRefunding} />
    </div>
  );
}

function Row({ k, v }: { k: React.ReactNode; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="text-end font-medium">{v}</dd>
    </div>
  );
}
