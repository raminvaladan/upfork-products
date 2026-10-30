"use client"

import type { ColumnDef } from "@tanstack/react-table"
import { BellRing, CalendarClock, CircleX, ListChecks, Plus, Send, Trash2 } from "lucide-react"
import Link from "@/components/kit/intent-link"
import { parseAsStringLiteral, useQueryStates } from "nuqs"
import * as React from "react"
import { toast } from "sonner"

import { DataTable } from "@/components/data-table/data-table"
import { ColumnHeader, RowActionsTrigger } from "@/components/data-table/parts"
import { ConfirmDialog } from "@/components/kit/confirm-dialog"
import { Delta } from "@/components/kit/delta"
import { PageHeader } from "@/components/kit/page-header"
import { SectionCard } from "@/components/kit/section-card"
import { KpiStrip, StatCard } from "@/components/kit/stat-card"
import { StatusBadge } from "@/components/kit/status-badge"
import { UpdatedMeta } from "@/components/kit/updated-meta"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { useWorkspace, useWorkspaceHref } from "@/hooks/use-workspace"
import { inRange, previousRange } from "@/lib/data/dates"
import type { InvoiceView } from "@/lib/data/selectors"
import { dataActions } from "@/lib/data/store"
import { formatDate, formatNumber } from "@/lib/format"
import { periodPhrase } from "@/lib/period"
import { useComparisonLabel, usePeriodRange } from "@/lib/queries/client"
import { useReminders } from "@/lib/queries/invoicing"
import type { Client, Reminder } from "@/types/finance"

import { ClientCell, invoiceLabel } from "./invoice-parts"
import { ChannelLabel, ReminderRulesSheet, ReminderSheet } from "./reminder-sheets"

type Row = { reminder: Reminder; invoice: InvoiceView; client?: Client }

const statusLabel: Record<Reminder["status"], string> = { scheduled: "Scheduled", sent: "Sent", failed: "Failed" }
const ruleText: Record<Reminder["rule"], string> = {
  "3 days before": "3 days before",
  "7 days before": "7 days before",
  "On due date": "On due date",
  "3 days after (overdue)": "3 days after (overdue)",
  "Custom date": "Custom date",
}

const pageParsers = { sheet: parseAsStringLiteral(["new", "rules"] as const) }

/** Invoice reminders (§12.21): every reminder with its rule, channel and a labelled status (D28), and the rules behind them. */
export function RemindersOverview() {
  const { entityId, period, range } = useWorkspace()
  const href = useWorkspaceHref()
  const days = usePeriodRange()
  const versus = useComparisonLabel()
  const query = useReminders()
  const [state, setState] = useQueryStates(pageParsers)
  const [editing, setEditing] = React.useState<Reminder | null>(null)
  const [deleting, setDeleting] = React.useState<Reminder[] | null>(null)
  const data = query.data
  const rows = data?.reminders

  const send = React.useCallback(
    (reminders: Reminder[]) => {
      const undo = dataActions.sendReminders(
        entityId,
        reminders.map((reminder) => reminder.id),
      )
      toast(reminders.length === 1 ? `${reminders[0].id} sent` : `${reminders.length} reminders sent`, { description: "Logged on each invoice's activity.", action: { label: "Undo", onClick: undo } })
    },
    [entityId],
  )

  const columns = React.useMemo<ColumnDef<Row, unknown>[]>(
    () => [
      {
        id: "id",
        accessorFn: (row) => row.reminder.id,
        header: ({ column }) => <ColumnHeader column={column} title="ID" />,
        cell: ({ row }) => <span className="font-mono text-body-strong whitespace-nowrap">{row.original.reminder.id}</span>,
        meta: { label: "ID" },
        enableHiding: false,
      },
      {
        id: "invoice",
        accessorFn: (row) => row.invoice.invoice.number,
        header: ({ column }) => <ColumnHeader column={column} title="Invoice" />,
        cell: ({ row }) => (
          <Link
            href={href(`/invoices/view/${row.original.invoice.invoice.number}`)}
            onClick={(event) => event.stopPropagation()}
            className="inline-flex h-6 items-center rounded-full bg-primary-soft px-2.5 font-mono text-caption text-primary-soft-foreground transition-colors duration-(--dur-fast) hover:bg-primary-soft/70 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {invoiceLabel(row.original.invoice.invoice.number)}
          </Link>
        ),
        meta: { label: "Invoice", csv: (row) => invoiceLabel(row.invoice.invoice.number) },
      },
      {
        id: "client",
        accessorFn: (row) => row.client?.name ?? "",
        header: ({ column }) => <ColumnHeader column={column} title="Client" />,
        cell: ({ row }) => <ClientCell client={row.original.client} />,
        meta: { label: "Client" },
      },
      {
        id: "due",
        accessorFn: (row) => row.invoice.invoice.dueOn,
        header: ({ column }) => <ColumnHeader column={column} title="Due date" />,
        cell: ({ row }) => <span className="whitespace-nowrap">{formatDate(row.original.invoice.invoice.dueOn, "medium")}</span>,
        meta: { label: "Due date" },
      },
      {
        id: "remind",
        accessorFn: (row) => row.reminder.remindOn,
        header: ({ column }) => <ColumnHeader column={column} title="Remind on" />,
        cell: ({ row }) => (
          <span className="flex flex-col leading-tight whitespace-nowrap">
            <span>{formatDate(row.original.reminder.remindOn, "medium")}</span>
            <span className="text-caption text-muted-foreground">{ruleText[row.original.reminder.rule]}</span>
          </span>
        ),
        meta: { label: "Remind on" },
      },
      {
        id: "channel",
        accessorFn: (row) => row.reminder.channel,
        header: ({ column }) => <ColumnHeader column={column} title="Channel" />,
        cell: ({ row }) => <ChannelLabel channel={row.original.reminder.channel} />,
        meta: { label: "Channel" },
      },
      {
        id: "status",
        accessorFn: (row) => row.reminder.status,
        header: ({ column }) => <ColumnHeader column={column} title="Status" />,
        cell: ({ row }) => <StatusBadge status={row.original.reminder.status} className="h-5" />,
        meta: { label: "Status", csv: (row) => statusLabel[row.reminder.status] },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => {
          const { reminder } = row.original
          return (
            <DropdownMenu>
              <RowActionsTrigger label={`Actions for ${reminder.id}`} />
              <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
                <DropdownMenuItem onSelect={() => send([reminder])}>
                  <Send strokeWidth={1.75} />
                  Send now
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setEditing(reminder)}>Edit</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => setDeleting([reminder])}>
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
    [href, send],
  )

  const sentIn = (span: { from: string; to: string }) => (rows ?? []).filter((row) => row.reminder.status === "sent" && inRange(row.reminder.remindOn, span)).length
  const sent = { current: sentIn(days), previous: sentIn(previousRange(days)) }
  const scheduled = (rows ?? []).filter((row) => row.reminder.status === "scheduled")
  const failed = (rows ?? []).filter((row) => row.reminder.status === "failed")
  const sample = data?.open[0]
  const rulesOn = data?.rules.filter((rule) => rule.enabled).length ?? 0

  return (
    <div className="flex flex-col gap-4 xl:gap-5">
      <PageHeader
        title="Invoice reminders"
        description="Automatic and manual payment reminders."
        meta={<UpdatedMeta />}
        actions={
          <>
            <Button variant="secondary" onClick={() => void setState({ sheet: "rules" })}>
              <ListChecks strokeWidth={1.75} />
              Reminder rules
            </Button>
            <Button onClick={() => void setState({ sheet: "new" })}>
              <Plus strokeWidth={1.75} />
              New reminder
            </Button>
          </>
        }
        className="mb-1"
      />

      <KpiStrip>
        <StatCard
          variant="hero"
          label="Due today"
          icon={BellRing}
          loading={query.isPending}
          value={data && formatNumber(data.dueToday.length)}
          footnote={data && `${formatNumber(data.dueToday.filter((reminder) => reminder.channel === "email").length)} by e-mail · ${formatNumber(data.dueToday.filter((reminder) => reminder.channel === "sms").length)} by SMS`}
        />
        <StatCard label="Scheduled" icon={CalendarClock} loading={query.isPending} value={rows && formatNumber(scheduled.length)} footnote={data && `${rulesOn} of ${data.rules.length} rules on`} />
        <StatCard
          label={`Sent · ${periodPhrase(period, range)}`}
          icon={Send}
          loading={query.isPending}
          value={rows && formatNumber(sent.current)}
          delta={rows && <Delta value={sent.current - sent.previous} format="number" intent="neutral" suffix={versus} />}
        />
        <StatCard
          variant={failed.length ? "alert" : "default"}
          tone="negative"
          label="Failed"
          icon={CircleX}
          loading={query.isPending}
          value={rows && formatNumber(failed.length)}
          footnote={failed.length ? `${failed.map((row) => row.reminder.id).join(" · ")} · resend from the row menu` : "All delivered"}
        />
      </KpiStrip>

      <SectionCard title="Reminders" description={rows ? `${formatNumber(rows.length)} reminders · newest first` : "Every reminder"} data-slot="reminders">
        <DataTable
          title="Invoice reminders"
          data={rows}
          loading={query.isPending}
          error={query.error}
          onRetry={() => void query.refetch()}
          columns={columns}
          getRowId={(row) => row.reminder.id}
          facets={[
            { columnId: "status", title: "Status", options: (["scheduled", "sent", "failed"] as const).map((value) => ({ value, label: statusLabel[value] })) },
            { columnId: "channel", title: "Channel", options: [{ value: "email", label: "Email" }, { value: "sms", label: "SMS" }] },
          ]}
          searchPlaceholder="Search ID, invoice or client"
          searchText={(row) => `${row.reminder.id} ${row.invoice.invoice.number} #${row.invoice.invoice.number} ${row.client?.name ?? ""}`}
          initialSorting={[{ id: "id", desc: true }]}
          onRowClick={(row) => setEditing(row.reminder)}
          bulkActions={(selected, clear) => (
            <>
              <Button size="sm" variant="ghost" onClick={() => { send(selected.map((row) => row.reminder)); clear() }}>
                <Send strokeWidth={1.75} />
                Send now
              </Button>
              <Button size="sm" variant="ghost" className="text-negative-text" onClick={() => { setDeleting(selected.map((row) => row.reminder)); clear() }}>
                <Trash2 strokeWidth={1.75} />
                Delete
              </Button>
            </>
          )}
          renderCard={(row) => (
            <span className="flex min-w-0 flex-col gap-1.5">
              <span className="flex items-baseline justify-between gap-2">
                <span className="flex min-w-0 items-baseline gap-2">
                  <span className="font-mono text-body-strong">{row.reminder.id}</span>
                  <span className="truncate text-small text-muted-foreground">
                    {invoiceLabel(row.invoice.invoice.number)} · {row.client?.name}
                  </span>
                </span>
                <StatusBadge status={row.reminder.status} className="h-5" />
              </span>
              <span className="flex items-center justify-between gap-2 text-caption text-muted-foreground">
                <span>
                  {formatDate(row.reminder.remindOn, "medium")} · {ruleText[row.reminder.rule]}
                </span>
                <ChannelLabel channel={row.reminder.channel} />
              </span>
            </span>
          )}
          emptyTitle="No reminders match"
          exportable
        />
      </SectionCard>

      {data && (
        <>
          <ReminderSheet
            open={state.sheet === "new" || Boolean(editing)}
            onOpenChange={(next) => {
              if (next) return
              setEditing(null)
              void setState({ sheet: null })
            }}
            reminder={editing}
            invoices={editing ? [...data.open, ...(data.open.some((view) => view.invoice.id === editing.invoiceId) ? [] : (rows ?? []).filter((row) => row.reminder.id === editing.id).map((row) => row.invoice))] : data.open}
            clients={data.clientsById}
          />
          <ReminderRulesSheet
            open={state.sheet === "rules"}
            onOpenChange={(next) => !next && void setState({ sheet: null })}
            rules={data.rules}
            sample={sample && { number: sample.invoice.number, contact: data.clientsById.get(sample.invoice.clientId)?.contact ?? "", balance: sample.balance, dueOn: sample.invoice.dueOn }}
          />
        </>
      )}
      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(next) => !next && setDeleting(null)}
        title={deleting?.length === 1 ? `Delete ${deleting[0].id}?` : `Delete ${deleting?.length ?? 0} reminders?`}
        description="Scheduled ones won't go out. You can undo right after."
        confirmLabel="Delete"
        onConfirm={() => {
          if (!deleting) return
          const undo = dataActions.deleteReminders(
            entityId,
            deleting.map((reminder) => reminder.id),
          )
          toast(deleting.length === 1 ? `${deleting[0].id} deleted` : `${deleting.length} reminders deleted`, { action: { label: "Undo", onClick: undo } })
          setDeleting(null)
        }}
      />
    </div>
  )
}
