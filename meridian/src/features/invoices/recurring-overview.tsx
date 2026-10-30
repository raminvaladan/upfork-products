"use client"

import type { ColumnDef } from "@tanstack/react-table"
import { CalendarClock, CirclePause, Plus, Repeat, Zap } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import { DataTable } from "@/components/data-table/data-table"
import { ColumnHeader, RowActionsTrigger } from "@/components/data-table/parts"
import { ConfirmDialog } from "@/components/kit/confirm-dialog"
import { EntityLogo } from "@/components/kit/entity-logo"
import { ExportMenu } from "@/components/kit/export-menu"
import { useFormatMoney } from "@/components/kit/currency-context"
import { Money } from "@/components/kit/money"
import { AlertBanner, PageHeader } from "@/components/kit/page-header"
import { SectionCard } from "@/components/kit/section-card"
import { KpiStrip, StatCard } from "@/components/kit/stat-card"
import { StatusBadge } from "@/components/kit/status-badge"
import { UpdatedMeta } from "@/components/kit/updated-meta"
import { Delta } from "@/components/kit/delta"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { useWorkspace } from "@/hooks/use-workspace"
import { today } from "@/lib/data/clock"
import { addDays, workspaceDay } from "@/lib/data/dates"
import { frequencyLabel, recurringRun } from "@/lib/data/selectors"
import { dataActions, type InvoiceInput } from "@/lib/data/store"
import { formatDate, formatNumber } from "@/lib/format"
import { intentOf } from "@/lib/intent"
import { periodPhrase } from "@/lib/period"
import { useComparisonLabel } from "@/lib/queries/client"
import { useRecurringInvoices } from "@/lib/queries/invoicing"
import type { Client, Invoice, RecurringInvoice } from "@/types/finance"

import { invoiceLabel } from "./invoice-parts"
import { RecurringSheet } from "./recurring-sheet"

type Row = { schedule: RecurringInvoice; run: ReturnType<typeof recurringRun>; client?: Client }

const statusLabel: Record<RecurringInvoice["status"], string> = { active: "Active", paused: "Paused", stopped: "Stopped" }

/** What one run of a schedule issues: the template's lines, or one line for the amount; dated today, due after its terms. */
function runInvoice(schedule: RecurringInvoice, invoices: Invoice[]): InvoiceInput {
  const template = invoices.find((invoice) => invoice.number === schedule.templateNumber)
  const day = workspaceDay(today())
  return {
    clientId: schedule.clientId,
    categoryId: template?.categoryId ?? "enterprise-subscriptions",
    issuedOn: day,
    dueOn: addDays(day, schedule.terms ?? 30),
    items: template ? template.items.map((item) => ({ ...item })) : [{ name: "Recurring billing", description: `${schedule.id} · ${frequencyLabel(schedule)}`, hours: 1, rate: schedule.amount }],
    discount: template?.discount ?? 0,
    tax: template?.tax ?? 0,
    sent: true,
    salesperson: template?.salesperson ?? "",
    note: "Thanks for your business.",
  }
}

/** The next run (D27): relative to today, "Overdue run" once its date passed without running, "—" when stopped. */
function NextRun({ row }: { row: Row }) {
  const { run } = row
  if (run.state === "none") return <span className="text-muted-foreground">—</span>
  if (run.state === "overdue") {
    return (
      <span className="flex flex-col items-start gap-1">
        <StatusBadge status="overdue" label="Overdue run" className="h-5" />
        <span className="text-caption text-muted-foreground tabular-nums">
          {formatDate(run.nextRun!, "medium")} · {formatDate(run.nextRun!, "relative")}
        </span>
      </span>
    )
  }
  return (
    <span className="flex flex-col leading-tight whitespace-nowrap">
      <span className={run.state === "paused" ? "text-muted-foreground" : undefined}>{formatDate(run.nextRun!, "medium")}</span>
      <span className="text-caption text-muted-foreground">{run.state === "paused" ? "On hold while paused" : formatDate(run.nextRun!, "relative", { within: 400 })}</span>
    </span>
  )
}

/** Recurring invoices (§12.20): schedules with labelled statuses (D28), next runs relative to today (D27). */
export function RecurringOverview() {
  const money = useFormatMoney()
  const { entityId, period, range } = useWorkspace()
  const versus = useComparisonLabel()
  const query = useRecurringInvoices()
  const [editing, setEditing] = React.useState<RecurringInvoice | "new" | null>(null)
  const [deleting, setDeleting] = React.useState<RecurringInvoice | null>(null)
  const data = query.data
  const rows = data?.schedules

  const runNow = React.useCallback(
    (schedule: RecurringInvoice) => {
      const result = dataActions.runRecurring(entityId, schedule.id, (current) => runInvoice(current, data?.invoices ?? []))
      if (!result) return
      toast(`${schedule.id} ran · invoice ${invoiceLabel(result.invoice.number)} sent`, {
        description: `${money(schedule.amount)} to ${data?.clients.find((client) => client.id === schedule.clientId)?.name ?? "the client"}`,
        action: { label: "Undo", onClick: result.undo },
      })
    },
    [data, entityId, money],
  )

  const setStatus = React.useCallback(
    (schedule: RecurringInvoice, status: RecurringInvoice["status"]) => {
      const undo = dataActions.setRecurringStatus(entityId, schedule.id, status)
      toast(`${schedule.id} ${status === "active" ? "resumed" : status === "paused" ? "paused" : "stopped"}`, { action: { label: "Undo", onClick: undo } })
    },
    [entityId],
  )

  const columns = React.useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      {
        id: "id",
        accessorFn: (row) => row.schedule.id,
        header: ({ column }) => <ColumnHeader column={column} title="ID" />,
        cell: ({ row }) => <span className="font-mono text-body-strong whitespace-nowrap">{row.original.schedule.id}</span>,
        meta: { label: "ID" },
        enableHiding: false,
      },
      {
        id: "client",
        accessorFn: (row) => row.client?.name ?? "",
        header: ({ column }) => <ColumnHeader column={column} title="Client" />,
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2.5">
            <EntityLogo name={row.original.client?.contact ?? "?"} size="sm" />
            <span className="flex min-w-0 flex-col">
              <span className="max-w-52 truncate text-body-strong">{row.original.client?.name}</span>
              <span className="max-w-52 truncate text-caption text-muted-foreground">{row.original.client?.email}</span>
            </span>
          </span>
        ),
        meta: { label: "Client" },
      },
      {
        id: "frequency",
        accessorFn: (row) => frequencyLabel(row.schedule),
        header: ({ column }) => <ColumnHeader column={column} title="Frequency" />,
        cell: ({ row }) => (
          <span className="flex flex-col leading-tight">
            <span className="whitespace-nowrap">{frequencyLabel(row.original.schedule)}</span>
            {!row.original.schedule.autoSend && row.original.schedule.status === "active" && <span className="text-caption text-muted-foreground">Waits for Run now</span>}
          </span>
        ),
        meta: { label: "Frequency" },
      },
      {
        id: "next",
        accessorFn: (row) => row.run.nextRun ?? "9999",
        header: ({ column }) => <ColumnHeader column={column} title="Next run" />,
        cell: ({ row }) => <NextRun row={row.original} />,
        meta: { label: "Next run", csv: (row) => row.run.nextRun ?? "" },
      },
      {
        id: "amount",
        accessorFn: (row) => row.schedule.amount,
        header: ({ column }) => <ColumnHeader column={column} title="Amount" />,
        cell: ({ row }) => <Money value={row.original.schedule.amount} />,
        meta: { label: "Amount", align: "right" },
      },
      {
        id: "status",
        accessorFn: (row) => row.schedule.status,
        header: ({ column }) => <ColumnHeader column={column} title="Status" />,
        cell: ({ row }) => <StatusBadge status={row.original.schedule.status} className="h-5" />,
        meta: { label: "Status", csv: (row) => statusLabel[row.schedule.status] },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const { schedule } = row.original
          return (
            <DropdownMenu>
              <RowActionsTrigger label={`Actions for ${schedule.id}`} />
              <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
                <DropdownMenuItem onSelect={() => runNow(schedule)} disabled={schedule.status === "stopped"}>
                  <Zap strokeWidth={1.75} />
                  Run now
                </DropdownMenuItem>
                {schedule.status === "active" && (
                  <DropdownMenuItem onSelect={() => setStatus(schedule, "paused")}>
                    <CirclePause strokeWidth={1.75} />
                    Pause
                  </DropdownMenuItem>
                )}
                {schedule.status !== "active" && (
                  <DropdownMenuItem onSelect={() => setStatus(schedule, "active")}>
                    <Repeat strokeWidth={1.75} />
                    Resume
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem onSelect={() => setEditing(schedule)}>Edit</DropdownMenuItem>
                {schedule.status !== "stopped" && <DropdownMenuItem onSelect={() => setStatus(schedule, "stopped")}>Stop</DropdownMenuItem>}
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(schedule)}>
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
    [runNow, setStatus],
  )

  const summary = data?.summary
  const next = summary?.next
  const nextClient = next ? data?.clients.find((client) => client.id === next.clientId) : undefined
  const overdue = summary?.overdue ?? []

  const csv = () =>
    rows && {
      title: "Recurring invoices",
      header: ["ID", "Client", "Frequency", "Next run", "Amount", "Status", "Auto-send"],
      rows: rows.map((row) => [row.schedule.id, row.client?.name ?? "", frequencyLabel(row.schedule), row.run.nextRun ?? "", row.schedule.amount, statusLabel[row.schedule.status], row.schedule.autoSend ? "Yes" : "No"]),
    }

  return (
    <div className="flex flex-col gap-4 xl:gap-5">
      <PageHeader
        title="Recurring invoices"
        description="Automated billing schedules."
        meta={<UpdatedMeta />}
        actions={
          <>
            <ExportMenu csv={() => csv() ?? null} />
            <Button onClick={() => setEditing("new")}>
              <Plus strokeWidth={1.75} />
              New recurring invoice
            </Button>
          </>
        }
        className="mb-1"
      />

      {overdue.length > 0 && (
        <AlertBanner
          tone="warning"
          actions={
            <Button size="sm" variant="secondary" onClick={() => overdue.forEach(runNow)}>
              <Zap strokeWidth={1.75} />
              Run now
            </Button>
          }
        >
          {overdue.length === 1 ? (
            <>
              {overdue[0].id} · {data?.clients.find((client) => client.id === overdue[0].clientId)?.name} was due to run {formatDate(overdue[0].nextRun!, "relative").toLowerCase()} and waits for you (auto-send is off).
            </>
          ) : (
            <>{overdue.length} schedules passed their run date and wait for you.</>
          )}
        </AlertBanner>
      )}

      <KpiStrip>
        <StatCard label="Active schedules" icon={Repeat} loading={query.isPending} value={summary && formatNumber(summary.activeCount)} footnote={data && `${formatNumber(data.schedules.filter((row) => row.schedule.status === "active" && row.schedule.autoSend).length)} send themselves`} />
        <StatCard
          variant="hero"
          label="Monthly recurring revenue"
          icon={CalendarClock}
          loading={query.isPending}
          value={summary && <Money value={summary.mrr} compact size="display" />}
          delta={data && <Delta value={data.billed.current - data.billed.previous} format="money" intent={intentOf("revenue")} suffix={versus} />}
          footnote={data && <>Billed <Money value={data.billed.current} compact /> {periodPhrase(period, range)} · ARR <Money value={(summary?.mrr ?? 0) * 12} compact /></>}
        />
        <StatCard
          label="Next run"
          icon={Zap}
          loading={query.isPending}
          value={next ? formatDate(next.nextRun!, "short") : "—"}
          footnote={next ? `${nextClient?.name ?? ""} · ${formatDate(next.nextRun!, "relative")}` : "Nothing scheduled"}
        />
        <StatCard label="Paused / stopped" icon={CirclePause} loading={query.isPending} value={summary && formatNumber(summary.inactiveCount)} footnote={data && `${formatNumber(data.schedules.filter((row) => row.schedule.status === "paused").length)} paused · ${formatNumber(data.schedules.filter((row) => row.schedule.status === "stopped").length)} stopped`} />
      </KpiStrip>

      <SectionCard title="Schedules" description={rows ? `${formatNumber(rows.length)} schedules · next runs from today` : "Every billing schedule"} data-slot="schedules">
        <DataTable
          title="Recurring invoices"
          data={rows}
          loading={query.isPending}
          error={query.error}
          onRetry={() => void query.refetch()}
          columns={columns}
          getRowId={(row) => row.schedule.id}
          facets={[{ columnId: "status", title: "Status", options: (["active", "paused", "stopped"] as const).map((value) => ({ value, label: statusLabel[value] })) }]}
          searchPlaceholder="Search ID or client"
          searchText={(row) => `${row.schedule.id} ${row.client?.name ?? ""} ${row.client?.email ?? ""}`}
          initialSorting={[{ id: "id", desc: false }]}
          onRowClick={(row) => setEditing(row.schedule)}
          renderCard={(row) => (
            <span className="flex min-w-0 flex-col gap-1.5">
              <span className="flex items-baseline justify-between gap-2">
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="font-mono text-body-strong">{row.schedule.id}</span>
                  <span className="truncate text-small text-muted-foreground">{row.client?.name}</span>
                </span>
                <Money value={row.schedule.amount} className="text-body-strong" />
              </span>
              <span className="flex items-start justify-between gap-2 text-small">
                <span className="flex flex-col gap-0.5">
                  <span className="text-caption text-muted-foreground">{frequencyLabel(row.schedule)}</span>
                  <NextRun row={row} />
                </span>
                <StatusBadge status={row.schedule.status} className="h-5" />
              </span>
            </span>
          )}
          emptyTitle="No schedules match"
          exportable
        />
      </SectionCard>

      {data && <RecurringSheet open={editing !== null} onOpenChange={(next) => !next && setEditing(null)} schedule={editing === "new" ? null : editing} clients={data.clients} invoices={data.invoices} />}
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(next) => !next && setDeleting(null)}
        title={`Delete ${deleting?.id}?`}
        description="No more invoices are issued from it. Invoices it already issued stay."
        confirmLabel="Delete"
        onConfirm={() => {
          if (!deleting) return
          const undo = dataActions.deleteRecurring(entityId, [deleting.id])
          toast(`${deleting.id} deleted`, { action: { label: "Undo", onClick: undo } })
          setDeleting(null)
        }}
      />
    </div>
  )
}
