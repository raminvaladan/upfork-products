"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { BellRing, CheckCircle2, Copy, Ellipsis, Eye, FilePlus2, FileText, Mail, Paperclip, Pencil, Phone, Printer, Send, Download, Ban, Trash2, type LucideIcon } from "lucide-react"
import Link from "@/components/kit/intent-link"
import { useRouter } from "next/navigation"
import { parseAsBoolean, useQueryStates } from "nuqs"
import * as React from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { ConfirmDialog } from "@/components/kit/confirm-dialog"
import { EntityLogo } from "@/components/kit/entity-logo"
import { Money } from "@/components/kit/money"
import { PageHeader } from "@/components/kit/page-header"
import { SectionCard } from "@/components/kit/section-card"
import { EmptyState, ErrorState, Skeleton, SkeletonLines } from "@/components/kit/states"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { useWorkspace, useWorkspaceHref } from "@/hooks/use-workspace"
import { entityById } from "@/lib/data/entities"
import { dataActions } from "@/lib/data/store"
import { formatDate, formatNumber } from "@/lib/format"
import { useInvoice } from "@/lib/queries/invoicing"
import { cn } from "@/lib/utils"
import type { InvoiceEvent } from "@/types/finance"

import { useInvoiceActions } from "./invoice-actions"
import { InvoiceDocument, InvoiceDue, InvoiceStatusBadge, invoiceLabel } from "./invoice-parts"

const pageParsers = { print: parseAsBoolean }

/**
 * Printing always comes out on white paper: in dark mode the `dark` class leaves <html> while the print dialog is open
 * and comes back after it (next-themes only writes it on a change, so nothing fights it).
 */
function usePrintInLight() {
  React.useEffect(() => {
    let restore = false
    const before = () => {
      restore = document.documentElement.classList.contains("dark")
      if (restore) document.documentElement.classList.remove("dark")
    }
    const after = () => {
      if (restore) document.documentElement.classList.add("dark")
      restore = false
    }
    window.addEventListener("beforeprint", before)
    window.addEventListener("afterprint", after)
    return () => {
      window.removeEventListener("beforeprint", before)
      window.removeEventListener("afterprint", after)
    }
  }, [])
}

/** Invoice detail (§12.18): the document [8] and the side panel [4] — amount due, activity, client, attachments. */
export function InvoiceDetail({ number }: { number: number }) {
  const { entityId } = useWorkspace()
  const href = useWorkspaceHref()
  const router = useRouter()
  const query = useInvoice(number)
  const { actions, overlays } = useInvoiceActions()
  const [state, setState] = useQueryStates(pageParsers)
  const [sending, setSending] = React.useState(false)
  const [voiding, setVoiding] = React.useState(false)
  const data = query.data
  usePrintInLight()

  // "Download PDF" from a list row arrives with ?print=1: print once the figures are in
  React.useEffect(() => {
    if (!state.print || !data) return
    void setState({ print: null })
    const timer = window.setTimeout(() => window.print(), 300)
    return () => window.clearTimeout(timer)
  }, [state.print, data, setState])

  const print = () => window.print()
  const pdf = () => {
    toast("Choose “Save as PDF” in the print dialog", { description: "The invoice prints on its own, on white paper." })
    window.setTimeout(() => window.print(), 150)
  }

  if (query.error) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title={`Invoice ${invoiceLabel(number)}`} />
        <SectionCard>
          <ErrorState onRetry={() => void query.refetch()} />
        </SectionCard>
      </div>
    )
  }

  if (query.data === null) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title={`Invoice ${invoiceLabel(number)}`} description="Not in this entity." />
        <SectionCard>
          <EmptyState
            title={`No invoice ${invoiceLabel(number)} in ${entityById(entityId).name}`}
            description="Invoice numbers belong to one entity. Switch entity, or open the list."
            action={
              <Button variant="secondary" size="sm" asChild>
                <Link href={href("/invoices/list")}>Back to invoices</Link>
              </Button>
            }
          />
        </SectionCard>
      </div>
    )
  }

  const owed = data ? data.balance > 0 && data.state !== "draft" && data.state !== "void" : false
  const target = data ? { view: data, client: data.client } : null

  return (
    <div className="flex flex-col gap-4 xl:gap-5">
      <div data-print="hide">
        <PageHeader
          title={`Invoice ${invoiceLabel(number)}`}
          description={data ? `${data.client.name} · issued ${formatDate(data.invoice.issuedOn, "medium")}` : "Loading the invoice…"}
          meta={data && <InvoiceStatusBadge state={data.state} context="detail" />}
          actions={
            <>
              <Button variant="secondary" onClick={pdf} disabled={!data} className="max-md:hidden">
                <Download strokeWidth={1.75} />
                Download PDF
              </Button>
              <Button variant="secondary" onClick={print} disabled={!data} className="max-md:hidden">
                <Printer strokeWidth={1.75} />
                Print
              </Button>
              <Button onClick={() => setSending(true)} disabled={!data || data.state === "void"}>
                <Send strokeWidth={1.75} />
                {data?.invoice.sent ? "Send again" : "Send invoice"}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="secondary" size="icon" aria-label="More invoice actions" disabled={!data}>
                    <Ellipsis strokeWidth={1.75} />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="min-w-48">
                  <DropdownMenuItem onSelect={() => target && actions.recordPayment(target)} disabled={!owed}>
                    <CheckCircle2 strokeWidth={1.75} />
                    Record payment
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => target && actions.sendReminder([target])} disabled={!owed}>
                    <BellRing strokeWidth={1.75} />
                    Send reminder
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => data && actions.duplicate(data)}>
                    <Copy strokeWidth={1.75} />
                    Duplicate
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => data && actions.edit(data)} disabled={data?.state === "void" || Boolean(data?.paid)}>
                    <Pencil strokeWidth={1.75} />
                    Edit
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={pdf} className="md:hidden">
                    <Download strokeWidth={1.75} />
                    Download PDF
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={print} className="md:hidden">
                    <Printer strokeWidth={1.75} />
                    Print
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onSelect={() => setVoiding(true)} disabled={data?.state === "void" || Boolean(data?.paid)}>
                    <Ban strokeWidth={1.75} />
                    Void
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() => target && actions.remove([target])}
                  >
                    <Trash2 strokeWidth={1.75} />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          }
          className="mb-1"
        />
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-12 xl:gap-5">
        <div className="min-w-0 xl:col-span-8" data-slot="invoice-paper">
          {!data ? (
            <div className="mx-auto flex w-full max-w-205 flex-col gap-8 rounded-xl border bg-card p-6 shadow-sm sm:p-12" aria-busy>
              <div className="flex justify-between gap-6">
                <SkeletonLines lines={4} className="w-56" />
                <SkeletonLines lines={3} className="w-40" />
              </div>
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-40 w-full" />
            </div>
          ) : (
            <InvoiceDocument view={data} entityId={entityId} client={data.client} billTo={data.invoice.billTo ?? data.payee} />
          )}
        </div>

        <aside className="flex min-w-0 flex-col gap-4 xl:sticky xl:top-20 xl:col-span-4 xl:gap-5" aria-label="Invoice summary" data-print="hide">
          <section aria-labelledby="amount-due-heading" className="flex flex-col gap-3 rounded-xl border p-card shadow-xs inset-shadow-highlight surface-hero" data-slot="amount-due">
            <div className="flex items-start justify-between gap-3">
              <h2 id="amount-due-heading" className="text-caption text-muted-foreground">
                {data?.credit ? "Credit to the client" : "Amount due"}
              </h2>
              {data && <InvoiceDue view={data} className="items-end text-right text-small" />}
            </div>
            {!data ? (
              <Skeleton className="h-10 w-44" />
            ) : (
              <Money value={data.credit ? data.credit : Math.max(0, data.balance)} size="display" className="-mt-1" />
            )}
            {data && (
              <p className="text-small text-muted-foreground">
                {data.state === "void"
                  ? "Voided — nobody owes it."
                  : data.credit
                    ? <>Paid <Money value={data.paid} /> on a total of <Money value={data.total} />.</>
                    : data.paid > 0
                      ? <><Money value={data.paid} /> of <Money value={data.total} /> received.</>
                      : <>Total <Money value={data.total} /> · nothing received yet.</>}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" size="sm" onClick={() => target && actions.recordPayment(target)} disabled={!owed}>
                <CheckCircle2 strokeWidth={1.75} />
                Record payment
              </Button>
              <Button variant="ghost" size="sm" onClick={() => target && actions.markPaid(target)} disabled={!owed}>
                Mark as paid
              </Button>
            </div>
          </section>

          <SectionCard title="Activity" description="Everything that happened to this invoice">
            {!data ? <SkeletonLines lines={4} /> : <Activity events={data.invoice.events} paid={data.balance <= 0} />}
          </SectionCard>

          <SectionCard title="Client">
            {!data ? (
              <SkeletonLines lines={3} />
            ) : (
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <EntityLogo name={data.client.name} size="md" />
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-body-strong">{data.client.name}</span>
                    <span className="truncate text-small text-muted-foreground">
                      {data.client.contact} · {data.client.role}
                    </span>
                  </div>
                </div>
                <ul className="flex flex-col gap-1.5 text-small">
                  <li className="flex items-center gap-2 text-muted-foreground">
                    <Mail aria-hidden strokeWidth={1.75} className="size-4 shrink-0" />
                    <a href={`mailto:${data.client.email}`} className="truncate text-foreground underline-offset-4 hover:underline">
                      {data.client.email}
                    </a>
                  </li>
                  <li className="flex items-center gap-2 text-muted-foreground">
                    <Phone aria-hidden strokeWidth={1.75} className="size-4 shrink-0" />
                    <span className="text-foreground tabular-nums">{data.client.phone}</span>
                  </li>
                </ul>
                <div className="flex items-baseline justify-between gap-3 border-t pt-3 text-small">
                  <span className="text-muted-foreground">Lifetime billed</span>
                  <span className="tabular-nums">
                    <Money value={data.lifetime.total} className="text-body-strong" /> · {formatNumber(data.lifetime.count)} {data.lifetime.count === 1 ? "invoice" : "invoices"}
                  </span>
                </div>
              </div>
            )}
          </SectionCard>

          <SectionCard title="Attachments">
            {!data ? (
              <SkeletonLines lines={1} />
            ) : (
              <button type="button" onClick={pdf} className="-mx-2 flex items-center gap-3 rounded-lg p-2 text-left transition-colors duration-(--dur-fast) hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                <span className="flex size-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <Paperclip aria-hidden strokeWidth={1.75} className="size-4" />
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate font-mono text-small text-foreground">invoice-{number}.pdf</span>
                  <span className="text-caption text-muted-foreground">{data.invoice.sent ? "Sent with the invoice" : "Made when you send it"} · print to save</span>
                </span>
              </button>
            )}
          </SectionCard>
        </aside>
      </div>

      {data && (
        <SendInvoiceDialog
          open={sending}
          onOpenChange={setSending}
          number={number}
          entityName={entityById(entityId).name}
          email={data.client.email}
          contact={data.client.contact}
          total={data.balance > 0 ? data.balance : data.total}
          dueOn={data.invoice.dueOn}
          onSend={(to) => {
            const undo = dataActions.sendInvoice(entityId, data.invoice.id)
            toast(`Invoice ${invoiceLabel(number)} sent`, { description: `To ${to}`, action: { label: "Undo", onClick: undo } })
          }}
        />
      )}
      <ConfirmDialog
        open={voiding}
        onOpenChange={setVoiding}
        title={`Void invoice ${invoiceLabel(number)}?`}
        description="It stays on the list as Void and nobody owes it any more. The number is not reused."
        confirmLabel="Void invoice"
        onConfirm={() => {
          if (!data) return
          const undo = dataActions.voidInvoice(entityId, data.invoice.id)
          setVoiding(false)
          toast(`Invoice ${invoiceLabel(number)} voided`, { action: { label: "Undo", onClick: undo } })
        }}
      />
      {overlays}
      {/* deleting the open invoice returns to the list */}
      <DeletedWatcher deleted={query.data === null} onDeleted={() => router.push(href("/invoices/list"))} />
    </div>
  )
}

function DeletedWatcher({ deleted, onDeleted }: { deleted: boolean; onDeleted: () => void }) {
  const seen = React.useRef(deleted)
  React.useEffect(() => {
    if (deleted && !seen.current) onDeleted()
    seen.current = deleted
  }, [deleted, onDeleted])
  return null
}

const eventStyle: Record<InvoiceEvent["type"], { label: string; icon: LucideIcon }> = {
  created: { label: "Created", icon: FilePlus2 },
  sent: { label: "Sent to the client", icon: Send },
  viewed: { label: "Viewed by the client", icon: Eye },
  reminder: { label: "Reminder sent", icon: BellRing },
  paid: { label: "Payment received", icon: CheckCircle2 },
}

/** The invoice's history, oldest first, ending on "Paid —" while it is owed (§12.18). */
function Activity({ events, paid }: { events: InvoiceEvent[]; paid: boolean }) {
  const sorted = [...events].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
  return (
    <ol className="flex flex-col" data-slot="invoice-activity">
      {sorted.map((event, index) => {
        const { label, icon: Icon } = eventStyle[event.type]
        return (
          <li key={`${event.type}-${event.date}-${event.time}-${index}`} className="relative flex gap-3 pb-4 last:pb-0">
            <span aria-hidden className="absolute top-8 bottom-0 left-4 w-px bg-border" />
            <span className={cn("relative flex size-8 shrink-0 items-center justify-center rounded-full", event.type === "paid" ? "bg-positive-soft text-positive-text" : "bg-muted text-muted-foreground")}>
              <Icon aria-hidden strokeWidth={1.75} className="size-4" />
            </span>
            <span className="flex min-w-0 flex-col pt-1">
              <span className="text-body-strong">{label}</span>
              <span className="text-caption text-muted-foreground tabular-nums">
                {formatDate(event.date, "medium")} · {event.time}
              </span>
            </span>
          </li>
        )
      })}
      {!paid && (
        <li className="flex gap-3">
          <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-full border border-dashed text-muted-foreground">
            <FileText strokeWidth={1.75} className="size-4" />
          </span>
          <span className="flex flex-col pt-1">
            <span className="text-body-strong text-muted-foreground">Paid</span>
            <span className="text-caption text-muted-foreground">—</span>
          </span>
        </li>
      )}
    </ol>
  )
}

const emailList = z
  .string()
  .trim()
  .refine((value) => !value || value.split(",").every((part) => z.email().safeParse(part.trim()).success), "Enter e-mail addresses separated by commas")

const sendSchema = z.object({
  to: z.email("Enter the client's e-mail address"),
  cc: emailList,
  subject: z.string().trim().min(3, "Write a subject"),
  message: z.string().trim().min(1, "Write a short message"),
  attach: z.boolean(),
})

type SendValues = z.infer<typeof sendSchema>

/** Send invoice (§12.18): to / cc, subject, a prefilled message, attach the PDF, a thumbnail of what goes out. */
function SendInvoiceDialog({
  open,
  onOpenChange,
  number,
  entityName,
  email,
  contact,
  total,
  dueOn,
  onSend,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  number: number
  entityName: string
  email: string
  contact: string
  total: number
  dueOn: string
  onSend: (to: string) => void
}) {
  const defaults = (): SendValues => ({
    to: email,
    cc: "",
    subject: `Invoice ${invoiceLabel(number)} from ${entityName}`,
    message: `Hi ${contact.split(" ")[0]},\n\nPlease find invoice ${invoiceLabel(number)} attached, due ${formatDate(dueOn, "medium")}.\n\nThanks for your business.`,
    attach: true,
  })
  const form = useForm<SendValues>({ resolver: zodResolver(sendSchema), defaultValues: defaults() })
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) form.reset(defaults())
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-140">
        <DialogHeader>
          <DialogTitle>Send invoice {invoiceLabel(number)}</DialogTitle>
          <DialogDescription>The client gets the message with the invoice attached.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form
            id="send-invoice"
            noValidate
            className="flex flex-col gap-4"
            onSubmit={form.handleSubmit((values) => {
              onSend(values.to)
              onOpenChange(false)
            })}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="to"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>To</FormLabel>
                    <FormControl>
                      <Input type="email" autoComplete="off" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="cc"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Cc</FormLabel>
                    <FormControl>
                      <Input type="text" autoComplete="off" placeholder="name@company.example" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="subject"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Subject</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="message"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Message</FormLabel>
                  <FormControl>
                    <Textarea rows={5} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex items-center gap-4 rounded-lg border p-3">
              {/* the thumbnail: a miniature of the first page */}
              <span aria-hidden className="flex h-20 w-16 shrink-0 flex-col gap-1 rounded-md border bg-card p-1.5 shadow-xs">
                <span className="h-1.5 w-6 rounded-full bg-primary" />
                <span className="h-1 w-10 rounded-full bg-border" />
                <span className="mt-1 h-1 w-full rounded-full bg-muted" />
                <span className="h-1 w-full rounded-full bg-muted" />
                <span className="h-1 w-3/4 rounded-full bg-muted" />
                <span className="mt-auto ml-auto h-1.5 w-6 rounded-full bg-foreground/60" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="font-mono text-small">invoice-{number}.pdf</span>
                <span className="text-caption text-muted-foreground">
                  <Money value={total} /> · due {formatDate(dueOn, "medium")}
                </span>
              </span>
              <FormField
                control={form.control}
                name="attach"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center gap-2 space-y-0">
                    <FormLabel className="text-small font-normal">Attach PDF</FormLabel>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
          </form>
        </Form>
        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="send-invoice">
            <Send strokeWidth={1.75} />
            Send
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
