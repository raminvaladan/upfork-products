"use client";

import type { ColumnDef } from "@tanstack/react-table";
import { FilePlus2 } from "lucide-react";
import { parseAsString, parseAsStringLiteral, useQueryStates } from "nuqs";
import { useTranslations } from "next-intl";
import { useMemo } from "react";
import { DataTable } from "@/components/data-table/data-table";
import { ColumnsMenu, ExportButton, SearchInput } from "@/components/data-table/toolbar";
import { Guard, useCan } from "@/components/domain/can";
import { NoResults } from "@/components/domain/empty-state";
import { Money } from "@/components/domain/money";
import { Ready } from "@/components/domain/ready";
import { InvoiceStatusChip } from "@/components/domain/status-chip";
import { PageHeader } from "@/components/shell/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useFormat } from "@/hooks/use-format";
import { Link, useRouter } from "@/i18n/navigation";
import { DAY } from "@/lib/time";
import { partyName } from "@/lib/invoice";
import { cn } from "@/lib/utils";
import type { Invoice } from "@/mock/types";
import { useDb, useHistory, useNow } from "@/store/hooks";

const TABS = ["all", "paid", "partial", "unpaid", "overdue", "void", "refunded"] as const;

export function InvoicesView() {
  return (
    <Ready fallback={<Skeleton className="h-[30rem] w-full" />}>
      <Guard resource="invoices">
        <Body />
      </Guard>
    </Ready>
  );
}

/** Unpaid invoices past their due date count as overdue, whatever the stored status says. */
export const liveStatus = (inv: Invoice, now: number): Invoice["status"] => (inv.status === "unpaid" && inv.dueAt && new Date(inv.dueAt).getTime() < now ? "overdue" : inv.status);

function Body() {
  const t = useTranslations("finance.invoices");
  const tf = useTranslations("finance");
  const td = useTranslations("data.invoiceStatus");
  const fmt = useFormat();
  const router = useRouter();
  const { can } = useCan();
  const now = useNow(60_000);
  const history = useHistory(true);
  const [q, set] = useQueryStates({ tab: parseAsStringLiteral(TABS).withDefault("all"), q: parseAsString.withDefault("") }, { history: "replace", scroll: false });
  const invoices = useDb((d) => d.invoices);
  const orders = useDb((d) => d.orders);
  const all = useMemo(() => Object.values(invoices).sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)), [invoices]);
  const counts = useMemo(() => Object.fromEntries(TABS.map((tab) => [tab, tab === "all" ? all.length : all.filter((i) => liveStatus(i, now) === tab).length])), [all, now]);
  const kpi = useMemo(() => {
    const open = all.filter((i) => ["unpaid", "partial", "overdue"].includes(liveStatus(i, now)));
    return {
      outstanding: open.reduce((s, i) => s + i.totals.balance, 0),
      overdue: open.filter((i) => liveStatus(i, now) === "overdue").reduce((s, i) => s + i.totals.balance, 0),
      paid30: all.filter((i) => i.status === "paid" && now - new Date(i.issuedAt).getTime() <= 30 * DAY).reduce((s, i) => s + i.totals.total, 0),
    };
  }, [all, now]);
  const rows = useMemo(() => {
    const needle = q.q.trim().toLowerCase();
    return all.filter((i) => (q.tab === "all" || liveStatus(i, now) === q.tab) && (!needle || `${i.code} ${i.customer.name}`.toLowerCase().includes(needle)));
  }, [all, q.tab, q.q, now]);

  const columns = useMemo<ColumnDef<Invoice, unknown>[]>(
    () => [
      {
        id: "code",
        accessorFn: (i) => i.code,
        header: t("columns.code"),
        meta: { label: t("columns.code") },
        cell: ({ row: { original: i } }) => (
          <span className="font-mono text-[0.8125rem] font-semibold whitespace-nowrap" dir="ltr">
            {i.code}
          </span>
        ),
      },
      { id: "customer", accessorFn: (i) => partyName(i.customer.name, tf("walkInGuest")), header: t("columns.customer"), meta: { label: t("columns.customer") }, cell: ({ row: { original: i } }) => <span className="block max-w-56 truncate font-medium">{partyName(i.customer.name, tf("walkInGuest"))}</span> },
      {
        id: "source",
        accessorFn: (i) => (i.orderId ? "order" : "account"),
        header: t("columns.source"),
        meta: { label: t("columns.source") },
        cell: ({ row: { original: i } }) =>
          i.orderId && orders[i.orderId] ? (
            <Link href={`/orders/${i.orderId}`} onClick={(e) => e.stopPropagation()} className="font-mono text-xs text-primary-ink hover:underline" dir="ltr">
              {t("fromOrder", { number: fmt.digits(`#${orders[i.orderId].number}`) })}
            </Link>
          ) : (
            <span className="text-xs text-muted-foreground">{i.orderId ? "—" : t("onAccount")}</span>
          ),
      },
      { id: "issued", accessorFn: (i) => i.issuedAt, header: t("columns.issued"), meta: { label: t("columns.issued") }, cell: ({ row: { original: i } }) => <span className="text-[0.8125rem] whitespace-nowrap text-muted-foreground">{fmt.date(i.issuedAt, "medium")}</span> },
      {
        id: "due",
        accessorFn: (i) => i.dueAt ?? "",
        header: t("columns.due"),
        meta: { label: t("columns.due") },
        cell: ({ row: { original: i } }) => (i.dueAt ? <span className={cn("text-[0.8125rem] whitespace-nowrap", liveStatus(i, now) === "overdue" ? "font-medium text-destructive" : "text-muted-foreground")}>{fmt.date(i.dueAt, "medium")}</span> : <span className="text-muted-foreground/50">—</span>),
      },
      { id: "total", accessorFn: (i) => i.totals.total, header: t("columns.total"), meta: { label: t("columns.total"), align: "end", csv: (i) => fmt.moneyNumber(i.totals.total) }, cell: ({ row: { original: i } }) => <Money value={i.totals.total} className="font-semibold" /> },
      { id: "balance", accessorFn: (i) => (i.status === "void" ? 0 : i.totals.balance), header: t("columns.balance"), meta: { label: t("columns.balance"), align: "end", csv: (i) => fmt.moneyNumber(i.totals.balance) }, cell: ({ row: { original: i } }) => (i.status !== "void" && i.totals.balance > 0 ? <Money value={i.totals.balance} className="font-medium text-warning-ink" /> : <span className="text-muted-foreground/50">—</span>) },
      { id: "status", accessorFn: (i) => liveStatus(i, now), header: t("columns.status"), meta: { label: t("columns.status"), csv: (i) => td(liveStatus(i, now)) }, cell: ({ row: { original: i } }) => <InvoiceStatusChip status={liveStatus(i, now)} size="sm" /> },
    ],
    [t, tf, td, fmt, orders, now],
  );

  return (
    <>
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          can("invoices", "create") ? (
            <Button asChild>
              <Link href="/finance/invoices/new">
                <FilePlus2 />
                {t("new")}
              </Link>
            </Button>
          ) : null
        }
      >
        <div className="-mx-1 overflow-x-auto px-1">
          <Tabs value={q.tab} onValueChange={(v) => void set({ tab: v as (typeof TABS)[number] })}>
            <TabsList>
              {TABS.map((tab) => (
                <TabsTrigger key={tab} value={tab} className="gap-1.5 px-3">
                  {t(`tabs.${tab}`)}
                  <span className="text-muted-foreground tabular-nums">{fmt.integer(counts[tab])}</span>
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </div>
      </PageHeader>
      <dl className="mb-5 grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border shadow-xs md:grid-cols-4">
        <Kpi label={t("kpi.outstanding")} value={<Money value={kpi.outstanding} />} />
        <Kpi label={t("kpi.overdue")} value={<Money value={kpi.overdue} />} tone={kpi.overdue ? "text-destructive" : undefined} />
        <Kpi label={t("kpi.paid30")} value={history === "ready" ? <Money value={kpi.paid30} compact /> : "…"} />
        <Kpi label={t("kpi.count")} value={history === "ready" ? fmt.integer(all.length) : "…"} />
      </dl>
      <DataTable
        data={rows}
        columns={columns}
        getRowId={(i) => i.id}
        loading={history !== "ready" && q.tab !== "overdue" && q.tab !== "unpaid" && q.tab !== "partial"}
        onRowClick={(i) => router.push(`/finance/invoices/${i.id}`)}
        storageKey="invoices"
        initialSorting={[{ id: "issued", desc: true }]}
        empty={<NoResults onClear={() => void set({ q: "", tab: "all" })} />}
        toolbar={(table) => (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SearchInput value={q.q} onChange={(v) => void set({ q: v })} placeholder={t("search")} className="w-full sm:w-72" />
            <div className="flex items-center gap-2">
              <ColumnsMenu table={table} />
              <ExportButton table={table} name="invoices" />
            </div>
          </div>
        )}
      />
      {history !== "ready" ? <p className="mt-2 text-xs text-muted-foreground">{tf("loading")}</p> : null}
    </>
  );
}

function Kpi({ label, value, tone }: { label: string; value: React.ReactNode; tone?: string }) {
  return (
    <div className="bg-card px-4 py-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("text-lg font-semibold tabular-nums", tone)}>{value}</dd>
    </div>
  );
}
