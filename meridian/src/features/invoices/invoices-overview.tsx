"use client"

import type { ColumnDef, ColumnFiltersState } from "@tanstack/react-table"
import { BellRing, Building2, CircleDollarSign, Download, FilePlus2, FileText, Trash2, Wallet } from "lucide-react"
import Link from "@/components/kit/intent-link"
import { parseAsInteger, useQueryStates } from "nuqs"
import * as React from "react"

import { DataTable } from "@/components/data-table/data-table"
import { ColumnHeader, RowActionsTrigger } from "@/components/data-table/parts"
import { Delta } from "@/components/kit/delta"
import { Money } from "@/components/kit/money"
import { PageHeader } from "@/components/kit/page-header"
import { SectionCard } from "@/components/kit/section-card"
import { KpiStrip, StatCard } from "@/components/kit/stat-card"
import { ErrorState, Skeleton } from "@/components/kit/states"
import { StatusBadge } from "@/components/kit/status-badge"
import { UpdatedMeta } from "@/components/kit/updated-meta"
import { ExportMenu } from "@/components/kit/export-menu"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { useWorkspace, useWorkspaceHref } from "@/hooks/use-workspace"
import { ordinalColors } from "@/lib/colors"
import { csvFileName, downloadCsv } from "@/lib/csv"
import { today } from "@/lib/data/clock"
import { inRange, previousRange, workspaceDay } from "@/lib/data/dates"
import type { InvoiceView } from "@/lib/data/selectors"
import { sumMoney } from "@/lib/data/seed"
import { formatDate, formatNumber, formatPercent } from "@/lib/format"
import { intentOf } from "@/lib/intent"
import { periodPhrase } from "@/lib/period"
import { useComparisonLabel, usePeriodRange } from "@/lib/queries/client"
import { useInvoices } from "@/lib/queries/invoicing"
import { cn } from "@/lib/utils"
import type { Client } from "@/types/finance"

import { useInvoiceActions } from "./invoice-actions"
import { ClientCell, InvoiceBalance, InvoiceDue, InvoiceStatusBadge, invoiceLabel, invoiceStateLabel } from "./invoice-parts"

type Row = InvoiceView & { client?: Client; aging: string | null }

const agingBuckets = ["Current", "1–30 days", "31–60 days", "60+ days"] as const
const agingOf = (view: InvoiceView): string | null => {
  if (view.balance <= 0 || view.state === "draft" || view.state === "void") return null
  return view.dueIn >= 0 ? "Current" : view.dueIn >= -30 ? "1–30 days" : view.dueIn >= -60 ? "31–60 days" : "60+ days"
}

const pageParsers = { new: parseAsInteger }

/** Invoices (§12.17): receivables at a glance, their aging, and every invoice with labelled statuses (D24, D25, D28). */
export function InvoicesOverview() {
  const { period, range } = useWorkspace()
  const href = useWorkspaceHref()
  const days = usePeriodRange()
  const versus = useComparisonLabel()
  const query = useInvoices()
  const { actions, overlays } = useInvoiceActions()
  const [state] = useQueryStates(pageParsers)
  const [filters, setFilters] = React.useState<ColumnFiltersState>([])
  const data = query.data

  const rows = React.useMemo<Row[] | undefined>(() => data?.views.map((view) => ({ ...view, client: data.clientsById.get(view.invoice.clientId), aging: agingOf(view) })), [data])
  const highlight = state.new && rows?.find((row) => row.invoice.number === state.new)?.invoice.id

  // collected over the global period vs the same days before (every payment on every invoice)
  const collected = React.useMemo(() => {
    if (!data) return null
    const before = previousRange(days)
    const payments = data.views.flatMap((view) => view.invoice.payments)
    return {
      current: sumMoney(payments.filter((payment) => inRange(payment.date, days)).map((payment) => payment.amount)),
      previous: sumMoney(payments.filter((payment) => inRange(payment.date, before)).map((payment) => payment.amount)),
    }
  }, [data, days])

  const agingFilter = (filters.find((filter) => filter.id === "aging")?.value as string[] | undefined)?.[0] ?? null
  const setAging = (bucket: string | null) => setFilters((current) => [...current.filter((filter) => filter.id !== "aging"), ...(bucket ? [{ id: "aging", value: [bucket] }] : [])])

  const columns = React.useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      {
        id: "number",
        accessorFn: (row) => row.invoice.number,
        header: ({ column }) => <ColumnHeader column={column} title="ID" />,
        cell: ({ row }) => (
          <Link
            href={href(`/invoices/view/${row.original.invoice.number}`)}
            onClick={(event) => event.stopPropagation()}
            className="font-mono text-body-strong text-primary underline-offset-4 hover:underline dark:text-primary-soft-foreground"
          >
            {invoiceLabel(row.original.invoice.number)}
          </Link>
        ),
        meta: { label: "ID", csv: (row) => invoiceLabel(row.invoice.number) },
        enableHiding: false,
      },
      {
        id: "status",
        accessorFn: (row) => row.state,
        header: ({ column }) => <ColumnHeader column={column} title="Status" />,
        cell: ({ row }) => <InvoiceStatusBadge state={row.original.state} className="h-5" />,
        meta: { label: "Status", csv: (row) => invoiceStateLabel[row.state] },
      },
      {
        id: "client",
        accessorFn: (row) => row.client?.name ?? "",
        header: ({ column }) => <ColumnHeader column={column} title="Client" />,
        cell: ({ row }) => <ClientCell client={row.original.client} />,
        meta: { label: "Client" },
      },
      {
        id: "total",
        accessorFn: (row) => row.total,
        header: ({ column }) => <ColumnHeader column={column} title="Total" />,
        cell: ({ row }) => <Money value={row.original.total} />,
        meta: { label: "Total", align: "right" },
      },
      {
        id: "issued",
        accessorFn: (row) => row.invoice.issuedOn,
        header: ({ column }) => <ColumnHeader column={column} title="Issued" />,
        cell: ({ row }) => <span className="whitespace-nowrap text-muted-foreground">{formatDate(row.original.invoice.issuedOn, "medium")}</span>,
        meta: { label: "Issued" },
      },
      {
        id: "due",
        accessorFn: (row) => row.invoice.dueOn,
        header: ({ column }) => <ColumnHeader column={column} title="Due" />,
        cell: ({ row }) => <InvoiceDue view={row.original} />,
        meta: { label: "Due" },
      },
      {
        id: "balance",
        accessorFn: (row) => row.balance,
        header: ({ column }) => <ColumnHeader column={column} title="Balance" />,
        cell: ({ row }) => <InvoiceBalance view={row.original} />,
        meta: { label: "Balance", align: "right", csv: (row) => row.balance },
      },
      {
        id: "aging",
        accessorFn: (row) => row.aging ?? "Settled",
        header: ({ column }) => <ColumnHeader column={column} title="Aging" />,
        cell: ({ row }) => <span className="whitespace-nowrap">{row.original.aging ?? "—"}</span>,
        meta: { label: "Aging" },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const view = row.original
          const owed = view.balance > 0 && view.state !== "draft" && view.state !== "void"
          return (
            <DropdownMenu>
              <RowActionsTrigger label={`Actions for invoice ${invoiceLabel(view.invoice.number)}`} />
              <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
                <DropdownMenuItem onSelect={() => actions.open(view)}>View</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => actions.sendReminder([{ view, client: view.client }])} disabled={!owed}>
                  Send reminder
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => actions.markPaid({ view, client: view.client })} disabled={!owed}>
                  Mark as paid
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => actions.duplicate(view)}>Duplicate</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => actions.print(view)}>Download PDF</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => actions.remove([{ view, client: view.client }])}>
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )
        },
        enableSorting: false,
        enableHiding: false,
        meta: { className: "w-12 text-right" },
      },
    ],
    [actions, href],
  )

  const csv = () =>
    rows && {
      title: "Invoices",
      header: ["ID", "Status", "Client", "Total", "Issued", "Due", "Paid", "Balance"],
      rows: rows.map((row) => [invoiceLabel(row.invoice.number), invoiceStateLabel[row.state], row.client?.name ?? "", row.total, row.invoice.issuedOn, row.invoice.dueOn, row.paid, row.balance]),
    }

  const totalOpen = data ? data.aging.reduce((sum, bucket) => sum + bucket.amount, 0) : 0
  const agingColors = ordinalColors(agingBuckets.length)

  return (
    <div className="flex flex-col gap-4 xl:gap-5">
      <PageHeader
        title="Invoices"
        description="Billing, collections and receivables."
        meta={<UpdatedMeta />}
        actions={
          <>
            <ExportMenu csv={() => csv() ?? null} />
            <Button asChild>
              <Link href={href("/invoices/create")}>
                <FilePlus2 strokeWidth={1.75} />
                Create invoice
              </Link>
            </Button>
          </>
        }
        className="mb-1"
      />

      <KpiStrip>
        <StatCard label="Clients" icon={Building2} loading={query.isPending} value={data && formatNumber(data.clients)} footnote={data && `${formatNumber(new Set(data.views.filter((view) => view.balance > 0 && view.state !== "draft" && view.state !== "void").map((view) => view.invoice.clientId)).size)} with a balance`} />
        <StatCard label="Invoices" icon={FileText} loading={query.isPending} value={data && formatNumber(data.count)} footnote={data && `${formatNumber(data.views.filter((view) => view.state === "draft").length)} drafts · next ${invoiceLabel(data.nextNumber)}`} />
        <StatCard
          label="Paid"
          icon={CircleDollarSign}
          loading={query.isPending}
          value={data && <Money value={data.paid} compact size="kpi" tone="positive" />}
          delta={collected && <Delta value={collected.current - collected.previous} format="money" intent={intentOf("revenue")} suffix={versus} />}
          footnote={
            collected && (
              <>
                <Money value={collected.current} compact /> collected {periodPhrase(period, range)}
              </>
            )
          }
        />
        <StatCard
          variant="hero"
          label="Unpaid"
          icon={Wallet}
          loading={query.isPending}
          value={data && <Money value={data.unpaid} compact size="display" />}
          delta={data && <StatusBadge status={data.overdueCount ? "overdue" : "on-track"} label={data.overdueCount ? `${data.overdueCount} overdue` : "None overdue"} className="h-5 self-start" />}
          footnote={data && <>Overdue <Money value={data.views.filter((view) => view.state === "overdue").reduce((sum, view) => sum + view.balance, 0)} compact /> · across {formatNumber(data.views.filter((view) => view.balance > 0 && view.state !== "draft" && view.state !== "void").length)} invoices</>}
        />
      </KpiStrip>

      <SectionCard
        title="Receivables aging"
        description="What clients owe, by days past due. Select a bucket to filter the table."
        actions={agingFilter && <Button variant="ghost" size="sm" onClick={() => setAging(null)}>Clear filter</Button>}
        data-slot="aging"
      >
        {query.error ? (
          <ErrorState onRetry={() => void query.refetch()} className="py-0" />
        ) : !data ? (
          <div className="flex flex-col gap-3" aria-hidden>
            <Skeleton className="h-3 w-full rounded-full" />
            <Skeleton className="h-10 w-2/3" />
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div role="img" aria-label={`Receivables aging: ${data.aging.map((bucket) => `${bucket.name} ${formatPercent(totalOpen ? (bucket.amount / totalOpen) * 100 : 0)}`).join(", ")}`} className="flex h-3 w-full gap-0.5 overflow-hidden rounded-full bg-muted">
              {data.aging.map((bucket, index) =>
                bucket.amount > 0 ? (
                  <span
                    key={bucket.name}
                    title={bucket.name}
                    className={cn("h-full transition-opacity duration-(--dur-fast) first:rounded-l-full last:rounded-r-full", agingFilter && agingFilter !== bucket.name && "opacity-35")}
                    style={{ width: `${(bucket.amount / totalOpen) * 100}%`, background: agingColors[index] }}
                  />
                ) : null,
              )}
            </div>
            <ul className="grid grid-cols-2 gap-2 md:grid-cols-4">
              {data.aging.map((bucket, index) => {
                const selected = agingFilter === bucket.name
                return (
                  <li key={bucket.name}>
                    <button
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setAging(selected ? null : bucket.name)}
                      disabled={!bucket.count}
                      className={cn(
                        "flex w-full flex-col gap-1 rounded-lg border px-3 py-2.5 text-left transition-colors duration-(--dur-fast) hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60",
                        selected ? "border-primary/40 bg-primary-soft/60 ring-1 ring-primary/30" : "bg-card",
                      )}
                    >
                      <span className="flex items-center gap-1.5 text-caption text-muted-foreground">
                        <span aria-hidden className="size-2 shrink-0 rounded-sm" style={{ background: agingColors[index] }} />
                        {bucket.name}
                      </span>
                      <span className="flex items-baseline justify-between gap-2">
                        <Money value={bucket.amount} compact className="text-body-strong" />
                        <span className="text-caption text-muted-foreground tabular-nums">
                          {formatNumber(bucket.count)} {bucket.count === 1 ? "invoice" : "invoices"}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </SectionCard>

      <SectionCard title="All invoices" description={data ? `${formatNumber(data.count)} invoices · newest first` : "Every invoice of the entity"} data-slot="invoices">
        <DataTable
          title="Invoices"
          data={rows}
          loading={query.isPending}
          error={query.error}
          onRetry={() => void query.refetch()}
          columns={columns}
          getRowId={(row) => row.invoice.id}
          views={[
            { id: "all", label: "All" },
            { id: "draft", label: "Draft", filter: (row) => row.state === "draft" },
            { id: "sent", label: "Sent", filter: (row) => row.state === "sent" || row.state === "partially-paid" },
            { id: "paid", label: "Paid", filter: (row) => row.state === "paid" },
            { id: "overdue", label: "Overdue", filter: (row) => row.state === "overdue" },
          ]}
          facets={[
            { columnId: "status", title: "Status", options: (["paid", "partially-paid", "sent", "overdue", "draft", "void"] as const).map((value) => ({ value, label: invoiceStateLabel[value] })) },
            { columnId: "aging", title: "Aging", options: [...agingBuckets, "Settled"].map((value) => ({ value, label: value })) },
          ]}
          columnFilters={filters}
          onColumnFiltersChange={setFilters}
          searchPlaceholder="Search ID or client"
          searchText={(row) => `${row.invoice.number} #${row.invoice.number} ${row.client?.name ?? ""} ${row.client?.contact ?? ""}`}
          initialSorting={[{ id: "number", desc: true }]}
          initialHidden={["aging"]}
          onRowClick={(row) => actions.open(row)}
          highlightRowId={highlight || null}
          bulkActions={(selected, clear) => (
            <>
              <Button size="sm" variant="ghost" onClick={() => { actions.sendReminder(selected.map((row) => ({ view: row, client: row.client }))); clear() }}>
                <BellRing strokeWidth={1.75} />
                Send reminders
              </Button>
              <ExportSelected rows={selected} />
              <Button size="sm" variant="ghost" className="text-negative-text" onClick={() => { actions.remove(selected.map((row) => ({ view: row, client: row.client }))); clear() }}>
                <Trash2 strokeWidth={1.75} />
                Delete
              </Button>
            </>
          )}
          renderCard={(row) => (
            <span className="flex items-center gap-3">
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="flex min-w-0 items-baseline gap-2">
                    <span className="font-mono text-body-strong">{invoiceLabel(row.invoice.number)}</span>
                    <span className="truncate text-small text-muted-foreground">{row.client?.name}</span>
                  </span>
                  <Money value={row.total} className="text-body-strong" />
                </span>
                <span className="flex items-center justify-between gap-2 text-caption text-muted-foreground">
                  <InvoiceStatusBadge state={row.state} className="h-5" />
                  <span className="flex items-center gap-2">
                    <InvoiceDue view={row} className="items-end text-right" />
                    {row.credit > 0 && <InvoiceBalance view={row} />}
                  </span>
                </span>
              </span>
            </span>
          )}
          emptyTitle="No invoices match these filters"
          exportable
        />
      </SectionCard>
      {overlays}
    </div>
  )
}

function ExportSelected({ rows }: { rows: Row[] }) {
  return (
    <Button
      size="sm"
      variant="ghost"
      onClick={() => {
        downloadCsv(
          csvFileName("Invoices selected", workspaceDay(today())),
          ["ID", "Status", "Client", "Total", "Issued", "Due", "Balance"],
          rows.map((row) => [invoiceLabel(row.invoice.number), invoiceStateLabel[row.state], row.client?.name ?? "", row.total, row.invoice.issuedOn, row.invoice.dueOn, row.balance]),
        )
      }}
    >
      <Download strokeWidth={1.75} />
      Export
    </Button>
  )
}
