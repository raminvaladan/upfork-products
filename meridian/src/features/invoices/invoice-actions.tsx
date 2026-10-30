"use client"

import { useRouter } from "next/navigation"
import * as React from "react"
import { toast } from "sonner"

import { ConfirmDialog } from "@/components/kit/confirm-dialog"
import { useFormatMoney } from "@/components/kit/currency-context"
import { Money } from "@/components/kit/money"
import { PayDetail, PaySheet } from "@/features/payments/pay-sheet"
import { useWorkspace, useWorkspaceHref } from "@/hooks/use-workspace"
import type { InvoiceView } from "@/lib/data/selectors"
import { dataActions } from "@/lib/data/store"
import { formatDate } from "@/lib/format"
import type { Client } from "@/types/finance"

import { invoiceLabel } from "./invoice-parts"

type Target = { view: InvoiceView; client?: Client }

/**
 * The invoice actions shared by the list, the detail page and the palette's records (§12.17–§12.18): mark as paid and
 * record payment (income booked through dataActions → addTransaction, so cash, Finance's revenue and Transactions
 * move), send a reminder now, duplicate, download / print, delete with Undo. Returns the handlers and the overlays to
 * render once.
 */
export function useInvoiceActions() {
  const money = useFormatMoney()
  const { entityId } = useWorkspace()
  const href = useWorkspaceHref()
  const router = useRouter()
  const [paying, setPaying] = React.useState<(Target & { mode: "full" | "partial" }) | null>(null)
  const [removing, setRemoving] = React.useState<Target[] | null>(null)

  const handlers = React.useMemo(() => {
    function sendReminder(targets: Target[]) {
      const owed = targets.filter(({ view }) => view.balance > 0 && view.state !== "draft" && view.state !== "void")
      if (!owed.length) {
        toast("Nothing to remind", { description: "Only sent invoices with a balance get reminders." })
        return
      }
      const ids = owed.map(({ view }) => dataActions.addReminder(entityId, { invoiceId: view.invoice.id, remindOn: view.invoice.dueOn, rule: "Custom date", channel: "email" }).id)
      const undoSend = dataActions.sendReminders(entityId, ids)
      toast(owed.length === 1 ? `Reminder sent for ${invoiceLabel(owed[0].view.invoice.number)}` : `${owed.length} reminders sent`, {
        description: owed.length === 1 ? `To ${owed[0].client?.email ?? "the client"}` : "By e-mail, to each client's billing contact.",
        action: {
          label: "Undo",
          onClick: () => {
            undoSend()
            dataActions.deleteReminders(entityId, ids)
          },
        },
      })
    }
    return {
      open: (view: InvoiceView) => router.push(href(`/invoices/view/${view.invoice.number}`)),
      markPaid: (target: Target) => setPaying({ ...target, mode: "full" }),
      recordPayment: (target: Target) => setPaying({ ...target, mode: "partial" }),
      sendReminder,
      remove: (targets: Target[]) => setRemoving(targets),
      duplicate: (view: InvoiceView) => router.push(href(`/invoices/create?from=${view.invoice.number}`)),
      edit: (view: InvoiceView) => router.push(href(`/invoices/create?edit=${view.invoice.number}`)),
      print: (view: InvoiceView) => router.push(href(`/invoices/view/${view.invoice.number}?print=1`)),
    }
  }, [entityId, href, router])

  const overlays = (
    <>
      <PaySheet
        open={Boolean(paying)}
        onOpenChange={(next) => !next && setPaying(null)}
        title={paying ? `${paying.mode === "full" ? "Mark as paid" : "Record payment"} · ${invoiceLabel(paying.view.invoice.number)}` : "Record payment"}
        description="The payment is booked as income into the account, so cash and revenue move with it."
        direction="in"
        amount={paying ? Math.max(0, paying.view.balance) : 0}
        amountLabel={paying?.mode === "full" ? "Balance paid" : "Amount received"}
        editableAmount={paying?.mode === "partial"}
        withDate={paying?.mode === "partial"}
        withMethod
        formId="invoice-payment"
        details={
          paying && (
            <>
              <PayDetail label="Client">{paying.client?.name ?? "—"}</PayDetail>
              <PayDetail label="Invoice total">
                <Money value={paying.view.total} />
              </PayDetail>
              <PayDetail label="Balance">
                <Money value={paying.view.balance} />
              </PayDetail>
              <PayDetail label="Due">{formatDate(paying.view.invoice.dueOn, "medium")}</PayDetail>
            </>
          )
        }
        note={(amount) => (paying && amount > paying.view.balance + 0.004 ? <>leaves a credit of <Money value={amount - paying.view.balance} /></> : paying && amount < paying.view.balance - 0.004 ? <><Money value={paying.view.balance - amount} /> still owed</> : "settles the invoice")}
        submitLabel={(amount) => (paying?.mode === "full" ? "Mark as paid" : `Record ${money(amount)}`)}
        onSubmit={(values) => {
          if (!paying) return
          const undo = dataActions.recordInvoicePayment(entityId, paying.view.invoice.id, values)
          toast(`Payment recorded on ${invoiceLabel(paying.view.invoice.number)}`, {
            description: `${money(values.amount)} from ${paying.client?.name ?? "the client"}`,
            action: { label: "Undo", onClick: undo },
          })
        }}
      />
      <ConfirmDialog
        open={Boolean(removing)}
        onOpenChange={(next) => !next && setRemoving(null)}
        title={removing?.length === 1 ? `Delete invoice ${invoiceLabel(removing[0].view.invoice.number)}?` : `Delete ${removing?.length ?? 0} invoices?`}
        description="They leave the list with their reminders. Payments already received stay in the ledger. You can undo right after."
        confirmLabel="Delete"
        onConfirm={() => {
          if (!removing) return
          const undo = dataActions.deleteInvoices(
            entityId,
            removing.map(({ view }) => view.invoice.id),
          )
          toast(removing.length === 1 ? `Invoice ${invoiceLabel(removing[0].view.invoice.number)} deleted` : `${removing.length} invoices deleted`, { action: { label: "Undo", onClick: undo } })
          setRemoving(null)
        }}
      />
    </>
  )

  return { actions: handlers, overlays }
}
