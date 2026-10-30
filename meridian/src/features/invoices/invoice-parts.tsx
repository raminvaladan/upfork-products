"use client"

import * as React from "react"

import { CopyButton } from "@/components/kit/copy-button"
import { EntityLogo } from "@/components/kit/entity-logo"
import { Money } from "@/components/kit/money"
import { StatusBadge } from "@/components/kit/status-badge"
import { entityById } from "@/lib/data/entities"
import type { InvoiceState, InvoiceView } from "@/lib/data/selectors"
import { formatDate, formatIban, formatNumber, formatPercent } from "@/lib/format"
import { siteConfig } from "@/lib/site-config"
import type { Status } from "@/lib/status"
import { cn } from "@/lib/utils"
import type { EntityId } from "@/types/entity"
import type { Client } from "@/types/finance"

/**
 * Pieces every invoicing page shares (§12.17–§12.21): labelled status chips (D28), the balance with "Credit" for an
 * overpayment (D25), due dates in the one date format (D24, relative when close), the client cell, and the invoice
 * document itself — the paper the detail page shows and prints and the create page previews.
 */

const stateStatus: Record<InvoiceState, Status> = {
  draft: "draft",
  sent: "awaiting",
  "partially-paid": "partially-paid",
  overdue: "overdue",
  paid: "paid",
  void: "void",
}

export const invoiceStateLabel: Record<InvoiceState, string> = {
  draft: "Draft",
  sent: "Sent",
  "partially-paid": "Partially paid",
  overdue: "Overdue",
  paid: "Paid",
  void: "Void",
}

/** The status chip of an invoice. On the invoice itself a sent one reads "Unpaid" (§12.18). */
export function InvoiceStatusBadge({ state, context = "list", className }: { state: InvoiceState; context?: "list" | "detail"; className?: string }) {
  return <StatusBadge status={stateStatus[state]} label={context === "detail" && state === "sent" ? "Unpaid" : undefined} className={className} />
}

/** Balance (D25): "Paid" when settled, the amount owed, or "Credit $78.00" when the client paid more than the total. */
export function InvoiceBalance({ view, className }: { view: InvoiceView; className?: string }) {
  if (view.state === "void") return <span className={cn("text-muted-foreground", className)}>—</span>
  if (view.credit > 0) {
    return <StatusBadge status="credit" className={cn("h-5", className)} label={<>Credit <Money value={view.credit} /></>} />
  }
  if (view.balance <= 0) return <StatusBadge status="paid" className={cn("h-5", className)} />
  return <Money value={view.balance} className={className} />
}

/** A due date (D24): the medium date, relative when within a week, a negative chip when overdue. */
export function InvoiceDue({ view, className }: { view: InvoiceView; className?: string }) {
  const settled = view.balance <= 0 || view.state === "void" || view.state === "draft"
  if (!settled && view.dueIn < 0) {
    return <StatusBadge status="overdue" className={cn("h-5", className)} label={formatDate(view.invoice.dueOn, "relative", { past: "overdue" })} />
  }
  return (
    <span className={cn("flex flex-col leading-tight whitespace-nowrap", className)}>
      <span className={cn(settled && "text-muted-foreground")}>{formatDate(view.invoice.dueOn, "medium")}</span>
      {!settled && view.dueIn <= 7 && <span className={cn("text-caption", view.dueIn <= 3 ? "text-warning-text" : "text-muted-foreground")}>{formatDate(view.invoice.dueOn, "relative")}</span>}
    </span>
  )
}

/** The client cell: their monogram, the company, the contact and role. */
export function ClientCell({ client, className }: { client?: Client; className?: string }) {
  if (!client) return <span className="text-muted-foreground">—</span>
  return (
    <span className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <EntityLogo name={client.name} size="sm" />
      <span className="flex min-w-0 flex-col">
        <span className="max-w-52 truncate text-body-strong" title={client.name}>
          {client.name}
        </span>
        <span className="max-w-52 truncate text-caption text-muted-foreground" title={`${client.contact}, ${client.role}`}>
          {client.contact} · {client.role}
        </span>
      </span>
    </span>
  )
}

export const invoiceLabel = (number: number) => `#${number}`

/** The letterhead of an entity's invoices (§12.18 "From"). */
export function issuerOf(entityId: EntityId) {
  const entity = entityById(entityId)
  return { name: entity.name, address: entity.address, phone: entity.phone, email: `billing@${siteConfig.emailDomain}` }
}

export type BillTo = { bank: string; country: string; iban: string; swift: string }

/**
 * The invoice document (§12.18): a paper surface, 48px padding, at most 820px, print-ready. Its figures come from the
 * same `invoiceView` maths everywhere (lines = hours × rate, discount, "Tax (15%)" as a labelled amount — D26).
 */
export function InvoiceDocument({
  view,
  entityId,
  client,
  billTo,
  numberLabel,
  className,
}: {
  view: InvoiceView
  entityId: EntityId
  client?: Pick<Client, "name" | "contact" | "address" | "phone" | "email">
  billTo?: BillTo | null
  /** "Auto-generated" on a new invoice. */
  numberLabel?: React.ReactNode
  className?: string
}) {
  const issuer = issuerOf(entityId)
  const { invoice } = view
  const due = Math.max(0, view.balance)
  return (
    <article
      data-slot="invoice-document"
      aria-label={`Invoice ${invoiceLabel(invoice.number)}`}
      className={cn("mx-auto flex w-full max-w-205 flex-col gap-8 rounded-xl border bg-card p-6 text-small shadow-sm sm:p-12", className)}
    >
      {/* plain blocks, not <header>/<footer>: the page's own header and footer stay the only ones */}
      <div className="flex flex-col justify-between gap-6 sm:flex-row" data-slot="invoice-head">
        <div className="flex flex-col gap-3">
          <span className="flex items-center gap-2.5">
            <EntityLogo name={siteConfig.name} initials={siteConfig.name.charAt(0)} tone="brand" size="sm" />
            <span className="text-h2 tracking-tight">{siteConfig.name}</span>
          </span>
          <address className="flex max-w-72 flex-col gap-0.5 text-muted-foreground not-italic">
            <span className="text-foreground">{issuer.name}</span>
            <span className="text-pretty">{issuer.address}</span>
            <span className="tabular-nums">{issuer.phone}</span>
            <span>{issuer.email}</span>
          </address>
        </div>
        <div className="flex flex-col gap-1 sm:items-end sm:text-right">
          <span className="text-caption font-semibold tracking-[0.12em] text-muted-foreground uppercase">Invoice</span>
          <span className="font-mono text-h2">{numberLabel ?? invoiceLabel(invoice.number)}</span>
          <dl className="mt-2 grid grid-cols-[auto_auto] gap-x-4 gap-y-1 sm:justify-end">
            <dt className="text-muted-foreground">Date issued</dt>
            <dd className="tabular-nums">{formatDate(invoice.issuedOn, "medium")}</dd>
            <dt className="text-muted-foreground">Date due</dt>
            <dd className="tabular-nums">{formatDate(invoice.dueOn, "medium")}</dd>
          </dl>
        </div>
      </div>

      <div className="grid gap-6 border-y py-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <section aria-label="Invoice to" className="flex flex-col gap-1.5">
          <h3 className="text-caption font-semibold tracking-wide text-muted-foreground uppercase">Invoice to</h3>
          {client ? (
            <address className="flex flex-col gap-0.5 not-italic">
              <span className="text-body-strong">{client.name}</span>
              {client.contact && <span>{client.contact}</span>}
              {client.address && <span className="text-muted-foreground">{client.address}</span>}
              {client.phone && <span className="text-muted-foreground tabular-nums">{client.phone}</span>}
              {client.email && <span className="text-muted-foreground">{client.email}</span>}
            </address>
          ) : (
            <span className="text-muted-foreground">Choose a client</span>
          )}
        </section>
        <section aria-label="Bill to" className="flex flex-col gap-1.5">
          <h3 className="text-caption font-semibold tracking-wide text-muted-foreground uppercase">Bill to</h3>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1">
            <dt className="text-muted-foreground">Total due</dt>
            <dd className="text-body-strong tabular-nums">
              <Money value={due} />
            </dd>
            <dt className="text-muted-foreground">Bank name</dt>
            <dd>{billTo?.bank || "—"}</dd>
            <dt className="text-muted-foreground">Country</dt>
            <dd>{billTo?.country || "—"}</dd>
            <dt className="text-muted-foreground">IBAN</dt>
            <dd className="flex min-w-0 items-center gap-1">
              <span className="min-w-0 font-mono sm:whitespace-nowrap">{billTo?.iban ? formatIban(billTo.iban) : "—"}</span>
              {billTo?.iban && <CopyButton value={billTo.iban.replace(/\s+/g, "")} label="Copy IBAN" className="-my-1 size-7 print:hidden" />}
            </dd>
            <dt className="text-muted-foreground">SWIFT</dt>
            <dd className="font-mono">{billTo?.swift || "—"}</dd>
          </dl>
        </section>
      </div>

      <div className="-mx-2 overflow-x-auto px-2" tabIndex={0} role="region" aria-label="Line items">
        <table className="w-full min-w-120 text-left">
          <thead className="text-caption text-muted-foreground">
            <tr className="border-b">
              <th scope="col" className="py-2 pr-3 font-medium">Item</th>
              <th scope="col" className="py-2 pr-3 font-medium">Description</th>
              <th scope="col" className="py-2 pr-3 text-right font-medium">Hours</th>
              <th scope="col" className="py-2 pr-3 text-right font-medium">Rate</th>
              <th scope="col" className="py-2 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {view.lines.length ? (
              view.lines.map((line, index) => (
                <tr key={index} className="border-b last:border-b-0" data-slot="invoice-line">
                  <td className="py-3 pr-3 align-top text-body-strong">{line.name || <span className="text-muted-foreground">Untitled item</span>}</td>
                  <td className="py-3 pr-3 align-top text-muted-foreground">{line.description}</td>
                  <td className="py-3 pr-3 text-right align-top tabular-nums">{formatNumber(line.hours)}</td>
                  <td className="py-3 pr-3 text-right align-top tabular-nums">
                    <Money value={line.rate} />
                  </td>
                  <td className="py-3 text-right align-top tabular-nums">
                    <Money value={line.total} />
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="py-6 text-center text-muted-foreground">
                  No line items yet
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col justify-between gap-6 sm:flex-row" data-slot="invoice-foot">
        <div className="flex flex-col gap-1">
          <span>
            <span className="text-muted-foreground">Salesperson</span> {invoice.salesperson || "—"}
          </span>
          <span className="text-muted-foreground">Thanks for your business</span>
        </div>
        <dl className="grid w-full grid-cols-[1fr_auto] gap-x-6 gap-y-1.5 sm:w-64" data-slot="invoice-totals">
          <dt className="text-muted-foreground">Subtotal</dt>
          <dd className="text-right tabular-nums">
            <Money value={view.subtotal} />
          </dd>
          <dt className="text-muted-foreground">Discount{invoice.discount ? ` (${formatPercent(invoice.discount, { decimals: invoice.discount % 1 ? 1 : 0 })})` : ""}</dt>
          <dd className="text-right tabular-nums">
            <Money value={view.discountAmount ? -view.discountAmount : 0} />
          </dd>
          <dt className="text-muted-foreground" data-slot="invoice-tax-label">
            Tax ({formatPercent(invoice.tax, { decimals: invoice.tax % 1 ? 1 : 0 })})
          </dt>
          <dd className="text-right tabular-nums" data-slot="invoice-tax">
            <Money value={view.taxAmount} />
          </dd>
          <dt className="mt-1 border-t pt-2 text-h2">Total</dt>
          <dd className="mt-1 border-t pt-2 text-right text-h2 tabular-nums" data-slot="invoice-total">
            <Money value={view.total} />
          </dd>
        </dl>
      </div>

      {invoice.note && (
        <p className="rounded-lg bg-muted/60 px-4 py-3 text-muted-foreground">
          <span className="font-medium text-foreground">Note: </span>
          {invoice.note}
        </p>
      )}
    </article>
  )
}
