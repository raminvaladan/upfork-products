"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Car, Download, FileText, HeartPulse, House, Plane, ShieldPlus, Zap, type LucideIcon } from "lucide-react"
import * as React from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { CopyButton } from "@/components/kit/copy-button"
import { DatePicker } from "@/components/kit/date-picker"
import { FormSheet } from "@/components/kit/form-sheet"
import { IconChip } from "@/components/kit/icon-chip"
import { useFormatMoney } from "@/components/kit/currency-context"
import { Money } from "@/components/kit/money"
import { MoneyInput } from "@/components/kit/money-input"
import { SegmentedControl } from "@/components/kit/segmented-control"
import { EmptyState, SkeletonLines } from "@/components/kit/states"
import { StatusBadge } from "@/components/kit/status-badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import { AccountSelect, usePayingAccounts } from "@/features/payments/pay-sheet"
import { useWorkspace } from "@/hooks/use-workspace"
import { premiumMonths } from "@/lib/data/build/obligations"
import { today } from "@/lib/data/clock"
import { addMonths, parts, workspaceDay } from "@/lib/data/dates"
import type { PolicyView } from "@/lib/data/selectors"
import { dataActions } from "@/lib/data/store"
import { downloadFile } from "@/lib/csv"
import { formatDate } from "@/lib/format"
import { usePremiumPayments } from "@/lib/queries/obligations"
import type { Policy, PolicyType, PremiumFrequency } from "@/types/finance"

/** Neutral icon per policy type (no coloured tiles, §12.15). */
export const policyIcon: Record<PolicyType, LucideIcon> = { Health: HeartPulse, Life: ShieldPlus, Vehicle: Car, Home: House, Travel: Plane }
export const policyTypes: PolicyType[] = ["Health", "Life", "Vehicle", "Home", "Travel"]
export const frequencyWord: Record<PremiumFrequency, string> = { monthly: "monthly", quarterly: "quarterly", yearly: "yearly" }

export const policyStatusOf = (view: PolicyView) => (view.status === "active" ? "active" : view.status)

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="text-small text-muted-foreground">{label}</dt>
      <dd className="text-right text-small text-foreground tabular-nums">{children}</dd>
    </div>
  )
}

/** The policy detail sheet (§12.15): coverage, terms, beneficiaries, documents and payment history, with Pay now and autopay. */
export function PolicySheet({
  view,
  accountName,
  onOpenChange,
  onPay,
  onAutopay,
}: {
  view: PolicyView | null
  accountName: (id: string) => string
  onOpenChange: (open: boolean) => void
  onPay: (view: PolicyView) => void
  onAutopay: (view: PolicyView) => void
}) {
  return (
    <Sheet open={Boolean(view)} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 bg-popover p-0 sm:max-w-120" data-slot="policy-sheet">
        {view && <PolicyDetail key={view.policy.id} view={view} accountName={accountName} onPay={onPay} onAutopay={onAutopay} />}
      </SheetContent>
    </Sheet>
  )
}

function PolicyDetail({ view, accountName, onPay, onAutopay }: { view: PolicyView; accountName: (id: string) => string; onPay: (view: PolicyView) => void; onAutopay: (view: PolicyView) => void }) {
  const money = useFormatMoney()
  const { policy } = view
  const payments = usePremiumPayments(policy.id)
  const live = view.status !== "lapsed"

  function download(kind: "schedule" | "certificate") {
    const lines =
      kind === "schedule"
        ? [`Policy schedule — ${policy.insurer}`, `Policy ${policy.policyNumber} (${policy.type})`, `Coverage ${money(policy.coverage)}`, `Premium ${money(policy.premium)} ${frequencyWord[policy.frequency]}`, `Started ${formatDate(policy.startedOn, "medium")}`, `Next premium ${formatDate(policy.nextDue, "medium")}`, `Beneficiaries ${policy.beneficiaries.join(", ") || "none named"}`]
        : [`Certificate of insurance — ${policy.insurer}`, `This certifies that policy ${policy.policyNumber} is ${live ? "in force" : "lapsed"} on ${formatDate(workspaceDay(today()), "medium")}.`, `Cover ${money(policy.coverage)}`]
    downloadFile(`${kind === "schedule" ? "policy-schedule" : "certificate"}-${policy.policyNumber}.txt`, lines.join("\n"), "text/plain")
  }

  return (
    <>
      <SheetHeader className="gap-3 border-b p-5">
        <div className="flex items-center gap-3 pr-8">
          <IconChip icon={policyIcon[policy.type]} size="lg" />
          <div className="flex min-w-0 flex-col">
            <SheetTitle className="truncate text-h2">{policy.insurer}</SheetTitle>
            <SheetDescription className="truncate">
              {policy.type} insurance · <span className="font-mono">{policy.policyNumber}</span>
            </SheetDescription>
          </div>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col">
            <span className="text-caption text-muted-foreground">Coverage</span>
            <Money value={policy.coverage} size="display" />
          </div>
          <span className="flex flex-wrap items-center gap-1.5 pb-1.5">
            <StatusBadge status={policyStatusOf(view)} />
            {policy.autopay && live && <StatusBadge status="auto-pay" />}
          </span>
        </div>
      </SheetHeader>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5">
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => onPay(view)} disabled={!live}>
            Pay {money(policy.premium)} now
          </Button>
          <Button variant="secondary" onClick={() => onAutopay(view)} disabled={!live}>
            <Zap strokeWidth={1.75} />
            {policy.autopay ? "Autopay settings" : "Set autopay"}
          </Button>
        </div>
        <section aria-labelledby="policy-terms" className="flex flex-col">
          <h3 id="policy-terms" className="text-card-title">
            Terms
          </h3>
          <dl className="divide-y">
            <Row label="Premium">
              <Money value={policy.premium} /> {frequencyWord[policy.frequency]} · <Money value={view.annualPremium} /> a year
            </Row>
            <Row label={view.status === "overdue" ? "Premium due" : "Next premium"}>
              {formatDate(policy.nextDue, "medium")} · <span className={view.status === "overdue" ? "text-negative-text" : "text-muted-foreground"}>{formatDate(policy.nextDue, "relative", { past: "overdue", within: 400 })}</span>
            </Row>
            <Row label="Policy number">
              <span className="inline-flex items-center gap-1 font-mono">
                {policy.policyNumber}
                <CopyButton value={policy.policyNumber} label="Copy policy number" className="-my-1 size-7" />
              </span>
            </Row>
            <Row label="In force since">{formatDate(policy.startedOn, "medium")}</Row>
            <Row label="Paid from">
              {accountName(policy.accountId)}
              {policy.autopay && ` · autopay on day ${policy.autopayDay ?? parts(policy.nextDue).day}`}
            </Row>
          </dl>
        </section>
        <section aria-labelledby="policy-beneficiaries" className="flex flex-col gap-2">
          <h3 id="policy-beneficiaries" className="text-card-title">
            Beneficiaries
          </h3>
          {policy.beneficiaries.length ? (
            <ul className="flex flex-wrap gap-1.5">
              {policy.beneficiaries.map((name) => (
                <li key={name} className="rounded-full border px-2.5 py-1 text-small">
                  {name}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-small text-muted-foreground">None named — the cover pays the policy holder.</p>
          )}
        </section>
        <section aria-labelledby="policy-documents" className="flex flex-col gap-1">
          <h3 id="policy-documents" className="text-card-title">
            Documents
          </h3>
          {(["schedule", "certificate"] as const).map((kind) => (
            <button key={kind} type="button" onClick={() => download(kind)} className="-mx-2 flex items-center gap-3 rounded-lg p-2 text-left transition-colors duration-(--dur-fast) hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
              <FileText aria-hidden strokeWidth={1.75} className="size-4 text-muted-foreground" />
              <span className="flex-1 text-small">{kind === "schedule" ? "Policy schedule" : "Certificate of insurance"}</span>
              <Download aria-hidden strokeWidth={1.75} className="size-4 text-muted-foreground" />
            </button>
          ))}
        </section>
        <section aria-labelledby="policy-payments" className="flex flex-col gap-2">
          <h3 id="policy-payments" className="text-card-title">
            Payment history
          </h3>
          {payments.isPending ? (
            <SkeletonLines lines={3} />
          ) : !payments.data?.length ? (
            <EmptyState title="No premiums paid yet" className="py-4" />
          ) : (
            <ul className="divide-y">
              {payments.data.slice(0, 8).map((row) => (
                <li key={row.id} className="flex items-baseline justify-between gap-3 py-2 text-small">
                  <span className="flex flex-col">
                    <span className="tabular-nums">{formatDate(row.date, "medium")}</span>
                    <span className="text-caption text-muted-foreground">
                      {row.method} · {accountName(row.accountId)}
                    </span>
                  </span>
                  <Money value={row.amount} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  )
}

const days = Array.from({ length: 28 }, (_, index) => index + 1)

/** "Set autopay" (§12.15): the funding account and the day of the month, confirmed. */
export function AutopayDialog({ view, onOpenChange }: { view: PolicyView | null; onOpenChange: (open: boolean) => void }) {
  const { entityId } = useWorkspace()
  const { accounts, primaryId } = usePayingAccounts()
  const [accountId, setAccountId] = React.useState("")
  const [day, setDay] = React.useState("1")
  const [error, setError] = React.useState<string | null>(null)
  const [shown, setShown] = React.useState<string | null>(null)
  const policy = view?.policy
  if ((policy?.id ?? null) !== shown) {
    setShown(policy?.id ?? null)
    if (policy) {
      setAccountId(accounts.some((account) => account.id === policy.accountId) ? policy.accountId : primaryId)
      setDay(String(policy.autopayDay ?? parts(policy.nextDue).day))
      setError(null)
    }
  }
  if (!policy) return <Dialog open={false} onOpenChange={onOpenChange} />
  return (
    <Dialog open={Boolean(view)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-110">
        <DialogHeader>
          <DialogTitle>{policy.autopay ? "Autopay" : "Set autopay"} · {policy.insurer}</DialogTitle>
          <DialogDescription>
            <Money value={policy.premium} /> {frequencyWord[policy.frequency]}, taken on the day you choose.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="autopay-account">Funding account</Label>
            <AccountSelect id="autopay-account" accounts={accounts} value={accountId} onChange={(next) => { setAccountId(next); setError(null) }} invalid={Boolean(error)} aria-describedby={error ? "autopay-error" : undefined} />
            {error && (
              <p id="autopay-error" className="text-caption text-negative-text">
                {error}
              </p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="autopay-day">Day of the month</Label>
            <Select value={day} onValueChange={setDay}>
              <SelectTrigger id="autopay-day" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="max-h-64">
                {days.map((option) => (
                  <SelectItem key={option} value={String(option)}>
                    Day {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-caption text-muted-foreground">Days 29–31 don&apos;t exist in every month, so the latest is the 28th.</p>
          </div>
        </div>
        <DialogFooter className="sm:justify-between">
          {policy.autopay ? (
            <Button
              variant="ghost"
              className="text-negative-text"
              onClick={() => {
                const undo = dataActions.setPolicyAutopay(entityId, policy.id, { autopay: false })
                toast(`Autopay off for ${policy.insurer}`, { description: "Pay each premium by hand from now on.", action: { label: "Undo", onClick: undo } })
                onOpenChange(false)
              }}
            >
              Turn off
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (!accountId) return setError("Choose the account that pays")
                const undo = dataActions.setPolicyAutopay(entityId, policy.id, { autopay: true, accountId, day: Number(day) })
                const name = accounts.find((account) => account.id === accountId)?.name ?? "the account"
                toast(`Autopay on for ${policy.insurer}`, { description: `From ${name}, on day ${day}.`, action: { label: "Undo", onClick: undo } })
                onOpenChange(false)
              }}
            >
              Confirm autopay
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const policySchema = z.object({
  type: z.enum(policyTypes as [PolicyType, ...PolicyType[]]),
  insurer: z.string().trim().min(2, "Name the insurer"),
  policyNumber: z
    .string()
    .trim()
    .regex(/^[A-Z0-9-]{5,20}$/i, "5–20 letters, digits or dashes"),
  premium: z.number().nullable().refine((value) => value !== null && value > 0, "Enter a premium above zero"),
  frequency: z.enum(["monthly", "quarterly", "yearly"]),
  coverage: z.number().nullable().refine((value) => value !== null && value > 0, "Enter the amount covered"),
  nextDue: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  beneficiaries: z.string(),
  autopay: z.boolean(),
  accountId: z.string().min(1, "Choose an account"),
})

type PolicyValues = z.infer<typeof policySchema>

/** "Add policy" (§12.15): the policy's terms, its first premium date and how it is paid. */
export function AddPolicySheet({ open, onOpenChange, onAdded }: { open: boolean; onOpenChange: (open: boolean) => void; onAdded?: (policy: Policy) => void }) {
  const money = useFormatMoney()
  const { entityId } = useWorkspace()
  const { accounts, primaryId } = usePayingAccounts()
  const day = workspaceDay(today())
  const defaults = (): PolicyValues => ({ type: "Health", insurer: "", policyNumber: "", premium: null, frequency: "monthly", coverage: null, nextDue: addMonths(day, 1), beneficiaries: "", autopay: true, accountId: primaryId })
  const form = useForm<PolicyValues>({ resolver: zodResolver(policySchema), defaultValues: defaults() })
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) form.reset(defaults())
  }
  React.useEffect(() => {
    if (open && primaryId && !form.getValues("accountId")) form.setValue("accountId", primaryId)
  }, [open, primaryId, form])
  const [premium, frequency] = useWatch({ control: form.control, name: ["premium", "frequency"] })
  const annual = premium ? (premium * 12) / premiumMonths[frequency] : 0

  return (
    <FormSheet open={open} onOpenChange={onOpenChange} title="Add policy" description="Track a policy's cover and premiums; paying a premium moves money from its account." formId="add-policy" submitLabel="Add policy">
      <Form {...form}>
        <form
          id="add-policy"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={form.handleSubmit((values) => {
            const policy = dataActions.addPolicy(entityId, {
              type: values.type,
              insurer: values.insurer.trim(),
              policyNumber: values.policyNumber.trim().toUpperCase(),
              premium: values.premium!,
              frequency: values.frequency,
              coverage: values.coverage!,
              nextDue: values.nextDue,
              autopay: values.autopay,
              accountId: values.accountId,
              beneficiaries: values.beneficiaries.split(",").map((name) => name.trim()).filter(Boolean),
            })
            onOpenChange(false)
            onAdded?.(policy)
            toast(`${policy.insurer} added`, { description: `${policy.type} · ${money(policy.premium)} ${frequencyWord[policy.frequency]}, first on ${formatDate(policy.nextDue, "medium")}` })
          })}
        >
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Type</FormLabel>
                <FormControl>
                  <SegmentedControl ariaLabel="Type" fullWidth size="sm" value={field.value} onChange={field.onChange} options={policyTypes.map((type) => ({ value: type, label: type }))} />
                </FormControl>
              </FormItem>
            )}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="insurer"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Insurer</FormLabel>
                  <FormControl>
                    <Input placeholder="Insurer's name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="policyNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Policy number</FormLabel>
                  <FormControl>
                    <Input placeholder="As on the schedule" className="font-mono uppercase" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="premium"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Premium</FormLabel>
                  <FormControl>
                    <MoneyInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} placeholder="0.00" />
                  </FormControl>
                  <FormDescription>{annual ? <><Money value={annual} /> a year</> : "Per payment"}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="frequency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Paid</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="quarterly">Quarterly</SelectItem>
                      <SelectItem value="yearly">Yearly</SelectItem>
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="coverage"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Coverage</FormLabel>
                  <FormControl>
                    <MoneyInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} placeholder="0.00" decimals={0} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="nextDue"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>First premium</FormLabel>
                  <FormControl>
                    <DatePicker value={field.value} onChange={field.onChange} min={day} invalid={Boolean(fieldState.error)} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="beneficiaries"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Beneficiaries</FormLabel>
                <FormControl>
                  <Input placeholder="Names, separated by commas" {...field} />
                </FormControl>
                <FormDescription>Optional.</FormDescription>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="accountId"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>Paid from</FormLabel>
                <FormControl>
                  <AccountSelect accounts={accounts} value={field.value} onChange={field.onChange} invalid={Boolean(fieldState.error)} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="autopay"
            render={({ field }) => (
              <FormItem>
                <div className="flex items-center justify-between gap-3 rounded-lg border px-4 py-3">
                  <div className="flex flex-col gap-0.5">
                    <FormLabel className="font-normal">Autopay</FormLabel>
                    <FormDescription>Each premium is taken from the account on its due date.</FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </div>
              </FormItem>
            )}
          />
        </form>
      </Form>
    </FormSheet>
  )
}
