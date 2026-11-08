"use client"

import { useLocale, useTranslations } from "next-intl"
import { useState, type ReactNode } from "react"
import { toast } from "sonner"

import { FieldLabel, TextField } from "@/components/site/checkout/fields"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useConsoleFormat } from "@/components/admin/dashboard/format"
import { opsApi } from "@/lib/api/ops"
import { toLatinDigits } from "@/lib/digits"
import type { Locale } from "@/lib/i18n/locales"
import type { BookingStatus, PaymentMethod } from "@/lib/schemas/commerce"
import type { FieldProblem } from "@/lib/site/checkout"
import { cn } from "@/lib/utils"

import { useOpsWrite, useStaffId } from "./shared"

/** "1,240.50", "۱۲۴۰٫۵", "1240": cents, or null for anything that isn't an amount (LESSONS P4c.5: Persian digits). */
export function parseMoney(text: string): number | null {
  const plain = toLatinDigits(text).replace(/[٬,\s]/g, "").replace("٫", ".").replace(/^\$|^US\$/, "")
  if (!/^\d+(\.\d{1,2})?$/.test(plain)) return null
  return Math.round(Number(plain) * 100)
}
export const moneyText = (cents: number) => (cents / 100).toFixed(2)

/** A themed list (never a native select), labelled, for the console's small forms. */
export function OpsSelect({ id, label, value, onValue, options, placeholder, className }: { id: string; label: string; value: string | null; onValue: (value: string) => void; options: readonly { value: string; label: string }[]; placeholder?: string; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value} onValueChange={(next) => next !== null && onValue(String(next))} items={Object.fromEntries(options.map((option) => [option.value, option.label]))}>
        <SelectTrigger id={id} className="w-full" data-select={id}>
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value} data-option={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export const RECORD_METHODS = ["card", "bank_transfer", "paypal", "wallet", "usdt"] as const satisfies readonly PaymentMethod[]

function ActionDialog({ open, onOpenChange, title, body, children, submit, busy, tone = "default", name, onSubmit }: { open: boolean; onOpenChange: (open: boolean) => void; title: string; body: ReactNode; children: ReactNode; submit: string; busy: boolean; tone?: "default" | "destructive"; name: string; onSubmit: () => void }) {
  const t = useTranslations("adminBookings.actions")
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg" data-action-dialog={name}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{body}</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            onSubmit()
          }}
        >
          {children}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              {t("keep")}
            </Button>
            <Button type="submit" variant={tone === "destructive" ? "destructive" : "default"} disabled={busy} data-action-submit={name}>
              {submit}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Record a payment (§10.4): a `payments` row; what's paid then moves the status, as `recordPayment` says. */
export function RecordPaymentDialog({ open, onOpenChange, bookingId, dueCents, suggestCents, onDone }: { open: boolean; onOpenChange: (open: boolean) => void; bookingId: string; dueCents: number; suggestCents?: number; onDone?: () => void }) {
  const t = useTranslations("adminBookings.actions")
  const f = useConsoleFormat()
  const staffId = useStaffId()
  const [amount, setAmount] = useState(() => moneyText(suggestCents ?? dueCents))
  const [method, setMethod] = useState<PaymentMethod>("card")
  const [reference, setReference] = useState("")
  const [problem, setProblem] = useState<FieldProblem | undefined>()
  const write = useOpsWrite((input: { cents: number }) => opsApi.recordPayment(bookingId, input.cents, method, staffId, reference.trim() || undefined))
  const submit = () => {
    const cents = parseMoney(amount)
    if (cents === null || cents <= 0) return setProblem({ code: "invalid" })
    if (cents > dueCents) return setProblem({ code: "tooMuch" })
    setProblem(undefined)
    void write.run({ cents }).then(() => {
      toast.success(t("paymentDone", { amount: f.moneyExact(cents), ref: bookingId }), { description: t("paymentDoneBody") })
      onOpenChange(false)
      onDone?.()
    })
  }
  return (
    <ActionDialog open={open} onOpenChange={onOpenChange} name="payment" title={t("paymentTitle", { ref: bookingId })} body={t("paymentBody", { due: f.moneyExact(dueCents) })} submit={t("paymentSubmit")} busy={write.isPending} onSubmit={submit}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField id="payment-amount" label={t("amount")} value={amount} onValue={setAmount} problem={problem} ltr inputMode="decimal" errorScope="admin.form.errors" hint={t("amountHint")} />
        <OpsSelect id="payment-method" label={t("method")} value={method} onValue={(value) => setMethod(value as PaymentMethod)} options={RECORD_METHODS.map((value) => ({ value, label: t(`methods.${value}`) }))} />
      </div>
      <TextField id="payment-reference" label={t("reference")} value={reference} onValue={setReference} optional={t("optional")} ltr placeholder={t("referencePlaceholder")} />
    </ActionDialog>
  )
}

/** Cancel (§10.4): `cancelBooking`, its refund by the policy's share unless staff choose another, which the audit keeps. */
export function CancelDialog({ open, onOpenChange, bookingId, paidCents, policyPct, onDone }: { open: boolean; onOpenChange: (open: boolean) => void; bookingId: string; paidCents: number; policyPct: number; onDone?: () => void }) {
  const t = useTranslations("adminBookings.actions")
  const f = useConsoleFormat()
  const staffId = useStaffId()
  const [reason, setReason] = useState("")
  const [choice, setChoice] = useState<"policy" | "full" | "none">("policy")
  const [problem, setProblem] = useState<FieldProblem | undefined>()
  const pct = choice === "policy" ? policyPct : choice === "full" ? 100 : 0
  const refundCents = Math.round((paidCents * pct) / 100)
  const write = useOpsWrite(() => opsApi.cancel(bookingId, reason.trim(), choice === "policy" ? null : pct, staffId))
  const submit = () => {
    if (!reason.trim()) return setProblem({ code: "required" })
    setProblem(undefined)
    void write.run(undefined).then(() => {
      toast.success(t("cancelDone", { ref: bookingId }), { description: refundCents > 0 ? t("cancelDoneRefund", { amount: f.moneyExact(refundCents) }) : t("cancelDoneNone") })
      onOpenChange(false)
      onDone?.()
    })
  }
  return (
    <ActionDialog open={open} onOpenChange={onOpenChange} name="cancel" tone="destructive" title={t("cancelTitle", { ref: bookingId })} body={t("cancelBody")} submit={t("cancelSubmit")} busy={write.isPending} onSubmit={submit}>
      <fieldset className="grid gap-2" data-cancel-choice={choice}>
        <legend className="checkout-label">{t("refundLegend")}</legend>
        {(["policy", "full", "none"] as const).map((value) => (
          <label key={value} className={cn("ops-choice", choice === value && "is-chosen")}>
            <input type="radio" name="cancel-refund" value={value} checked={choice === value} onChange={() => setChoice(value)} className="ops-radio" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{t(`refund.${value}`, { pct: f.percent((value === "policy" ? policyPct : value === "full" ? 100 : 0) / 100) })}</span>
              <span className="block text-xs text-muted-foreground">{f.moneyExact(Math.round((paidCents * (value === "policy" ? policyPct : value === "full" ? 100 : 0)) / 100))}</span>
            </span>
          </label>
        ))}
      </fieldset>
      <ReasonField id="cancel-reason" label={t("reason")} value={reason} onValue={setReason} problem={problem} placeholder={t("cancelReasonPlaceholder")} />
      <p className="text-xs text-muted-foreground" data-cancel-refund={refundCents}>
        {refundCents > 0 ? t("cancelRefundLine", { amount: f.moneyExact(refundCents) }) : t("cancelNoRefundLine")}
      </p>
    </ActionDialog>
  )
}

/** Refund (§10.4): a `refunds` row waiting for its decision: the action center, the sidebar's badge and the inbox's "Approve refund" see it at once. */
export function RefundDialog({ open, onOpenChange, bookingId, roomCents, onDone }: { open: boolean; onOpenChange: (open: boolean) => void; bookingId: string; roomCents: number; onDone?: () => void }) {
  const t = useTranslations("adminBookings.actions")
  const f = useConsoleFormat()
  const staffId = useStaffId()
  const [amount, setAmount] = useState(() => moneyText(roomCents))
  const [reason, setReason] = useState("")
  const [problems, setProblems] = useState<{ amount?: FieldProblem; reason?: FieldProblem }>({})
  const write = useOpsWrite((input: { cents: number }) => opsApi.refund(bookingId, input.cents, reason.trim(), staffId))
  const submit = () => {
    const cents = parseMoney(amount)
    const next = { amount: cents === null || cents <= 0 ? { code: "invalid" } : cents > roomCents ? { code: "tooMuch" } : undefined, reason: reason.trim() ? undefined : { code: "required" } }
    setProblems(next)
    if (next.amount || next.reason || cents === null) return
    void write.run({ cents }).then(() => {
      toast.success(t("refundDone", { amount: f.moneyExact(cents), ref: bookingId }), { description: t("refundDoneBody") })
      onOpenChange(false)
      onDone?.()
    })
  }
  return (
    <ActionDialog open={open} onOpenChange={onOpenChange} name="refund" title={t("refundTitle", { ref: bookingId })} body={t("refundBody", { room: f.moneyExact(roomCents) })} submit={t("refundSubmit")} busy={write.isPending} onSubmit={submit}>
      <TextField id="refund-amount" label={t("amount")} value={amount} onValue={setAmount} problem={problems.amount} ltr inputMode="decimal" errorScope="admin.form.errors" />
      <ReasonField id="refund-reason" label={t("reason")} value={reason} onValue={setReason} problem={problems.reason} placeholder={t("refundReasonPlaceholder")} />
    </ActionDialog>
  )
}

export function ReasonField({ id, label, value, onValue, problem, placeholder }: { id: string; label: string; value: string; onValue: (value: string) => void; problem?: FieldProblem; placeholder?: string }) {
  const t = useTranslations("admin.form.errors")
  return (
    <div className="min-w-0">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Textarea id={id} value={value} onChange={(event) => onValue(event.target.value)} dir="auto" rows={2} placeholder={placeholder} aria-invalid={problem ? true : undefined} aria-describedby={problem ? `${id}-error` : undefined} />
      {problem ? (
        <p id={`${id}-error`} className="checkout-error" data-field-error={problem.code}>
          {t(problem.code as "required")}
        </p>
      ) : null}
    </div>
  )
}

/** Assign (bulk and single): who looks after the booking, audited. */
export function AssignDialog({ open, onOpenChange, bookingIds, staff, onDone }: { open: boolean; onOpenChange: (open: boolean) => void; bookingIds: readonly string[]; staff: readonly { id: string; name: { en: string; fa: string } }[]; onDone?: () => void }) {
  const t = useTranslations("adminBookings.actions")
  const locale = useLocale() as Locale
  const staffId = useStaffId()
  const [who, setWho] = useState<string | null>(null)
  const write = useOpsWrite((assignee: string) => opsApi.assign([...bookingIds], assignee, staffId))
  return (
    <ActionDialog
      open={open}
      onOpenChange={onOpenChange}
      name="assign"
      title={t("assignTitle", { count: bookingIds.length })}
      body={t("assignBody")}
      submit={t("assignSubmit")}
      busy={write.isPending || !who}
      onSubmit={() => {
        if (!who) return
        void write.run(who).then(() => {
          toast.success(t("assignDone", { count: bookingIds.length, name: staff.find((person) => person.id === who)?.name[locale] ?? "" }))
          onOpenChange(false)
          onDone?.()
        })
      }}
    >
      <OpsSelect id="assign-to" label={t("assignee")} value={who} onValue={setWho} options={staff.map((person) => ({ value: person.id, label: person.name[locale] }))} placeholder={t("assigneePlaceholder")} />
    </ActionDialog>
  )
}

/** Change status (bulk): only the moves the status machine allows by hand; the rest stay and are counted (DECISIONS P7b.3). */
export function StatusDialog({ open, onOpenChange, bookingIds, onDone }: { open: boolean; onOpenChange: (open: boolean) => void; bookingIds: readonly string[]; onDone?: () => void }) {
  const t = useTranslations("adminBookings.actions")
  const ts = useTranslations("admin.status")
  const staffId = useStaffId()
  const [to, setTo] = useState<BookingStatus | null>(null)
  const write = useOpsWrite((status: BookingStatus) => opsApi.setStatuses([...bookingIds], status, staffId))
  const options: BookingStatus[] = ["confirmed", "completed"]
  return (
    <ActionDialog
      open={open}
      onOpenChange={onOpenChange}
      name="status"
      title={t("statusTitle", { count: bookingIds.length })}
      body={t("statusBody")}
      submit={t("statusSubmit")}
      busy={write.isPending || !to}
      onSubmit={() => {
        if (!to) return
        void write.run(to).then((result) => {
          toast.success(t("statusDone", { done: result.done.length, status: ts(to) }), { description: result.skipped.length > 0 ? t("statusSkipped", { count: result.skipped.length }) : undefined })
          onOpenChange(false)
          onDone?.()
        })
      }}
    >
      <OpsSelect id="status-to" label={t("statusTo")} value={to} onValue={(value) => setTo(value as BookingStatus)} options={options.map((value) => ({ value, label: ts(value) }))} placeholder={t("statusPlaceholder")} />
      <p className="text-xs text-muted-foreground">{t("statusNote")}</p>
    </ActionDialog>
  )
}
