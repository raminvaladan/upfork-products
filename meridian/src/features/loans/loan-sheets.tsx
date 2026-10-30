"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Calculator, Car, CreditCard, GraduationCap, HandCoins, House, type LucideIcon } from "lucide-react"
import * as React from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { MultiLine, type ChartRow } from "@/components/charts/cartesian"
import { ChartLegend } from "@/components/charts/chart-parts"
import { DatePicker } from "@/components/kit/date-picker"
import { FormSheet } from "@/components/kit/form-sheet"
import { IconChip } from "@/components/kit/icon-chip"
import { Meter } from "@/components/kit/meter"
import { useFormatMoney } from "@/components/kit/currency-context"
import { Money } from "@/components/kit/money"
import { MoneyInput } from "@/components/kit/money-input"
import { NumberInput } from "@/components/kit/number-input"
import { SegmentedControl } from "@/components/kit/segmented-control"
import { EmptyState, SkeletonLines } from "@/components/kit/states"
import { StatusBadge } from "@/components/kit/status-badge"
import { Button } from "@/components/ui/button"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { AccountSelect, usePayingAccounts } from "@/features/payments/pay-sheet"
import { useIsMobile } from "@/hooks/use-mobile"
import { useWorkspace } from "@/hooks/use-workspace"
import { chartSlots } from "@/lib/colors"
import { today } from "@/lib/data/clock"
import { addMonths, workspaceDay } from "@/lib/data/dates"
import { emiFor } from "@/lib/data/finance-math"
import { simulatePrepayment, type LoanView } from "@/lib/data/selectors"
import { dataActions } from "@/lib/data/store"
import { formatDate, formatMonthYear, formatNumber, formatPercent } from "@/lib/format"
import { useLoanPayments } from "@/lib/queries/obligations"
import type { LoanType } from "@/types/finance"

export const loanIcon: Record<LoanType, LucideIcon> = { "Home loan": House, "Vehicle loan": Car, "Personal loan": HandCoins, "Education loan": GraduationCap, "Credit card EMI": CreditCard }
const loanTypes: LoanType[] = ["Home loan", "Vehicle loan", "Personal loan", "Education loan", "Credit card EMI"]

/** "36 of 240" months, and how many a prepayment took off. */
export const tenureText = (view: LoanView) => `Month ${formatNumber(view.loan.paidMonths)} of ${formatNumber(view.loan.termMonths)}${view.monthsSaved ? ` · ${formatNumber(view.monthsSaved)} early` : ""}`

/** "4 years 3 months" from a number of months. */
export function monthsText(months: number) {
  if (!Number.isFinite(months)) return "never at this payment"
  const years = Math.floor(months / 12)
  const rest = months % 12
  const parts = [years ? `${years} ${years === 1 ? "year" : "years"}` : "", rest ? `${rest} ${rest === 1 ? "month" : "months"}` : ""].filter(Boolean)
  return parts.join(" ") || "0 months"
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="text-small text-muted-foreground">{label}</dt>
      <dd className="text-right text-small text-foreground tabular-nums">{children}</dd>
    </div>
  )
}

/** The loan detail sheet: balance, payoff and tenure, the terms, instalments paid, and Pay EMI / Prepay / Simulate. */
export function LoanSheet({
  view,
  accountName,
  onOpenChange,
  onPay,
  onPrepay,
  onSimulate,
}: {
  view: LoanView | null
  accountName: (id: string) => string
  onOpenChange: (open: boolean) => void
  onPay: (view: LoanView) => void
  onPrepay: (view: LoanView) => void
  onSimulate: (view: LoanView) => void
}) {
  return (
    <Sheet open={Boolean(view)} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 bg-popover p-0 sm:max-w-120" data-slot="loan-sheet">
        {view && <LoanDetail key={view.loan.id} view={view} accountName={accountName} onPay={onPay} onPrepay={onPrepay} onSimulate={onSimulate} />}
      </SheetContent>
    </Sheet>
  )
}

function LoanDetail({ view, accountName, onPay, onPrepay, onSimulate }: { view: LoanView; accountName: (id: string) => string; onPay: (view: LoanView) => void; onPrepay: (view: LoanView) => void; onSimulate: (view: LoanView) => void }) {
  const money = useFormatMoney()
  const { loan } = view
  const payments = useLoanPayments(loan.id)
  const closed = view.status === "closed"
  return (
    <>
      <SheetHeader className="gap-3 border-b p-5">
        <div className="flex items-center gap-3 pr-8">
          <IconChip icon={loanIcon[loan.type]} size="lg" />
          <div className="flex min-w-0 flex-col">
            <SheetTitle className="truncate text-h2">{loan.lender}</SheetTitle>
            <SheetDescription className="truncate">
              {loan.type} · {formatPercent(loan.rate, { decimals: 2 })} APR
            </SheetDescription>
          </div>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col">
            <span className="text-caption text-muted-foreground">Outstanding</span>
            <Money value={view.outstanding} size="display" />
          </div>
          <span className="flex flex-wrap items-center gap-1.5 pb-1.5">
            <StatusBadge status={view.status} />
            {loan.autopay && !closed && <StatusBadge status="auto-pay" />}
          </span>
        </div>
      </SheetHeader>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5">
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => onPay(view)} disabled={closed}>
            Pay EMI {money(loan.emi)}
          </Button>
          <Button variant="secondary" onClick={() => onPrepay(view)} disabled={closed}>
            Prepay
          </Button>
          <Button variant="ghost" onClick={() => onSimulate(view)} disabled={closed}>
            <Calculator strokeWidth={1.75} />
            Simulate
          </Button>
        </div>
        <div className="flex flex-col gap-4">
          <Meter value={view.paidShare} tone="goal" label="Principal repaid" valueLabel={`${formatPercent(view.paidShare, { decimals: 0 })} · ${money(view.outstanding, { compact: true })} left`} ticks={[25, 50, 75].map((at) => ({ at, label: `${at}%` }))} />
          <Meter value={view.tenureShare} tone="muted" label="Tenure" valueLabel={tenureText(view)} />
        </div>
        <dl className="divide-y">
          <Fact label="Instalment (EMI)">
            <Money value={loan.emi} /> a month
          </Fact>
          <Fact label="Borrowed">
            <Money value={loan.principal} />
          </Fact>
          <Fact label={view.status === "overdue" ? "Instalment due" : "Next instalment"}>{closed ? "—" : `${formatDate(loan.nextDue, "medium")} · ${formatDate(loan.nextDue, "relative", { past: "overdue", within: 400 })}`}</Fact>
          <Fact label="Payoff">{view.payoffDate ? `${formatDate(view.payoffDate, "medium")} · ${monthsText(view.remainingMonths)}` : "Paid off"}</Fact>
          <Fact label="Interest still to pay">
            <Money value={view.remainingInterest} />
          </Fact>
          {view.prepaid > 0 && (
            <Fact label="Prepaid">
              <Money value={view.prepaid} />
            </Fact>
          )}
          <Fact label="Paid from">{accountName(loan.accountId)}{loan.autopay ? " · autopay" : ""}</Fact>
        </dl>
        <section aria-labelledby="loan-payments" className="flex flex-col gap-2">
          <h3 id="loan-payments" className="text-card-title">
            Payments
          </h3>
          {payments.isPending ? (
            <SkeletonLines lines={3} />
          ) : !payments.data?.length ? (
            <EmptyState title="No payments yet" className="py-4" />
          ) : (
            <ul className="divide-y">
              {payments.data.slice(0, 8).map((row) => (
                <li key={row.id} className="flex items-baseline justify-between gap-3 py-2 text-small">
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate">{row.description}</span>
                    <span className="text-caption text-muted-foreground tabular-nums">{formatDate(row.date, "medium")}</span>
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

/**
 * The prepayment simulator (§12.16): pick a loan, an extra amount every month (slider, $0–$1,000) or one payment now;
 * see the interest saved, the months saved, the new payoff date and the balance before / after on one axis.
 */
export function SimulatorSheet({ open, onOpenChange, loans, initialLoanId, onPrepay }: { open: boolean; onOpenChange: (open: boolean) => void; loans: LoanView[]; initialLoanId?: string | null; onPrepay: (view: LoanView, amount: number) => void }) {
  const money = useFormatMoney()
  const mobile = useIsMobile()
  const [loanId, setLoanId] = React.useState<string>("")
  const [mode, setMode] = React.useState<"monthly" | "once">("monthly")
  const [extra, setExtra] = React.useState(200)
  const [once, setOnce] = React.useState<number | null>(5000)
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setLoanId(initialLoanId && loans.some((view) => view.loan.id === initialLoanId) ? initialLoanId : (loans[0]?.loan.id ?? ""))
      setMode("monthly")
      setExtra(200)
      setOnce(5000)
    }
  }
  const view = loans.find((candidate) => candidate.loan.id === loanId) ?? loans[0]
  const oneTime = Math.min(once ?? 0, view?.outstanding ?? 0)
  const result = view ? simulatePrepayment(view, mode === "monthly" ? { extraMonthly: extra, oneTime: 0 } : { extraMonthly: 0, oneTime }) : null

  // one point a month, thinned to at most ~60 so the line stays smooth on a phone
  const rows: ChartRow[] = React.useMemo(() => {
    if (!result || !view) return []
    const length = Math.max(result.beforePath.length, result.afterPath.length)
    const step = Math.max(1, Math.ceil(length / 60))
    const points: ChartRow[] = []
    for (let index = 0; index < length; index += step) points.push({ label: index === 0 ? "Today" : formatMonthYear(addMonths(view.loan.nextDue, index - 1)), before: result.beforePath[index] ?? 0, after: result.afterPath[index] ?? 0 })
    if ((length - 1) % step) points.push({ label: "Paid off", before: 0, after: 0 })
    return points
  }, [result, view])

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side={mobile ? "bottom" : "right"} className="w-full gap-0 bg-popover p-0 max-sm:h-[calc(100dvh-1.5rem)] sm:max-w-140" data-slot="simulator">
        <SheetHeader className="border-b px-5 py-4">
          <SheetTitle className="text-h2">Prepayment simulator</SheetTitle>
          <SheetDescription>What paying a little more does to the interest and the payoff date.</SheetDescription>
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5">
          {!view || !result ? (
            <EmptyState title="No open loans to simulate" />
          ) : (
            <>
              <div className="flex flex-col gap-2">
                <Label htmlFor="simulator-loan">Loan</Label>
                <Select value={view.loan.id} onValueChange={setLoanId}>
                  <SelectTrigger id="simulator-loan" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {loans.map((candidate) => (
                      <SelectItem key={candidate.loan.id} value={candidate.loan.id}>
                        <span className="flex w-full items-center justify-between gap-4">
                          <span className="truncate">
                            {candidate.loan.lender} <span className="text-caption text-muted-foreground max-sm:hidden">· {candidate.loan.type}</span>
                          </span>
                          <Money value={candidate.outstanding} compact className="text-muted-foreground max-sm:hidden" />
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-caption text-muted-foreground">
                  <Money value={view.outstanding} /> left at {formatPercent(view.loan.rate, { decimals: 2 })} · EMI <Money value={view.loan.emi} />
                </p>
              </div>

              <SegmentedControl ariaLabel="Prepay" fullWidth value={mode} onChange={setMode} options={[{ value: "monthly", label: "Extra every month" }, { value: "once", label: "One payment now" }]} />

              {mode === "monthly" ? (
                <div className="flex flex-col gap-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <Label htmlFor="simulator-extra">Extra per month</Label>
                    <Money value={extra} className="text-h2" />
                  </div>
                  <Slider id="simulator-extra" min={0} max={1000} step={25} value={[extra]} onValueChange={([next]) => setExtra(next)} thumbLabels={["Extra per month"]} />
                  <div className="flex justify-between text-caption text-muted-foreground tabular-nums">
                    <span>{money(0, { precision: 0 })}</span>
                    <span>{money(1000, { precision: 0 })}</span>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <Label htmlFor="simulator-once">One-time amount</Label>
                  <MoneyInput id="simulator-once" value={once} onChange={setOnce} placeholder="0.00" />
                  <p className="text-caption text-muted-foreground">{(once ?? 0) > view.outstanding ? <>Capped at the balance, <Money value={view.outstanding} />.</> : "Paid off the balance today; the EMI stays the same."}</p>
                </div>
              )}

              <dl className="grid grid-cols-2 gap-3" data-slot="simulator-results">
                <div className="flex flex-col gap-1 rounded-lg border bg-positive-soft/40 p-3">
                  <dt className="text-caption text-muted-foreground">Interest saved</dt>
                  <dd>
                    <Money value={result.interestSaved} size="kpi" showCents={false} tone={result.interestSaved > 0 ? "positive" : "default"} className="max-sm:text-h2" />
                  </dd>
                </div>
                <div className="flex flex-col gap-1 rounded-lg border p-3">
                  <dt className="text-caption text-muted-foreground">Time saved</dt>
                  <dd className="text-kpi tabular-nums max-sm:text-h2">{result.monthsSaved ? monthsText(result.monthsSaved) : "—"}</dd>
                </div>
                <div className="flex flex-col gap-1 rounded-lg border p-3">
                  <dt className="text-caption text-muted-foreground">Paid off now</dt>
                  <dd className="text-body-strong tabular-nums">{result.before.payoffDate ? formatDate(result.before.payoffDate, "medium") : "—"}</dd>
                  <dd className="text-caption text-muted-foreground">
                    <Money value={result.before.interest} /> interest
                  </dd>
                </div>
                <div className="flex flex-col gap-1 rounded-lg border p-3">
                  <dt className="text-caption text-muted-foreground">With the prepayment</dt>
                  <dd className="text-body-strong tabular-nums">{result.after.payoffDate ? formatDate(result.after.payoffDate, "medium") : "Paid off today"}</dd>
                  <dd className="text-caption text-muted-foreground">
                    <Money value={result.after.interest} /> interest
                  </dd>
                </div>
              </dl>

              <div className="flex flex-col gap-3">
                <ChartLegend
                  items={[
                    { key: "before", label: "As it is", color: "var(--chart-other)", dashed: true },
                    { key: "after", label: "With the prepayment", color: chartSlots[0] },
                  ]}
                />
                <div className="h-48" data-slot="simulator-chart">
                  <MultiLine
                    data={rows}
                    series={[
                      { key: "after", label: "With the prepayment", color: chartSlots[0] },
                      { key: "before", label: "As it is", color: "var(--chart-other)", dashed: true },
                    ]}
                    kind="money"
                    endLabels={false}
                    maxXTicks={mobile ? 3 : 5}
                    label={`${view.loan.lender} balance, as it is and with the prepayment`}
                  />
                </div>
              </div>
            </>
          )}
        </div>
        {view && result && (
          <SheetFooter className="flex-row justify-end gap-2 border-t bg-popover px-5 py-4">
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              Close
            </Button>
            <Button onClick={() => onPrepay(view, mode === "monthly" ? extra : oneTime)} disabled={(mode === "monthly" ? extra : oneTime) <= 0}>
              {mode === "monthly" ? `Pay ${money(extra)} extra now` : `Prepay ${money(oneTime)}`}
            </Button>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  )
}

const loanSchema = z.object({
  type: z.enum(loanTypes as [LoanType, ...LoanType[]]),
  lender: z.string().trim().min(2, "Name the lender"),
  amount: z.number().nullable().refine((value) => value !== null && value >= 100, "Borrowed amount: at least 100"),
  rate: z.number().nullable().refine((value) => value !== null && value >= 0 && value <= 40, "An APR between 0 and 40%"),
  term: z.number().nullable().refine((value) => value !== null && value >= 1 && value <= 480, "1 to 480 months"),
  firstDue: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  accountId: z.string().min(1, "Choose an account"),
  autopay: z.boolean(),
})

type LoanValues = z.infer<typeof loanSchema>

/** "Add loan" (§12.16): amount, APR and term give the EMI (annuity); the first instalment's date and how it is paid. */
export function AddLoanSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const money = useFormatMoney()
  const { entityId } = useWorkspace()
  const { accounts, primaryId } = usePayingAccounts()
  const day = workspaceDay(today())
  const defaults = (): LoanValues => ({ type: "Personal loan", lender: "", amount: null, rate: null, term: 36, firstDue: addMonths(day, 1), accountId: primaryId, autopay: true })
  const form = useForm<LoanValues>({ resolver: zodResolver(loanSchema), defaultValues: defaults() })
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) form.reset(defaults())
  }
  React.useEffect(() => {
    if (open && primaryId && !form.getValues("accountId")) form.setValue("accountId", primaryId)
  }, [open, primaryId, form])
  const [amount, rate, term] = useWatch({ control: form.control, name: ["amount", "rate", "term"] })
  const emi = amount && term && rate !== null ? emiFor(amount, rate, term) : 0

  return (
    <FormSheet open={open} onOpenChange={onOpenChange} title="Add loan" description="Instalments are worked out from the amount, rate and term." formId="add-loan" submitLabel="Add loan">
      <Form {...form}>
        <form
          id="add-loan"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={form.handleSubmit((values) => {
            const loan = dataActions.addLoan(entityId, { type: values.type, lender: values.lender.trim(), rate: values.rate!, termMonths: values.term!, emi: emiFor(values.amount!, values.rate!, values.term!), nextDue: values.firstDue, accountId: values.accountId, autopay: values.autopay })
            onOpenChange(false)
            toast(`${loan.lender} added`, { description: `${money(loan.emi)} a month for ${monthsText(loan.termMonths)}, first on ${formatDate(loan.nextDue, "medium")}` })
          })}
        >
          <FormField
            control={form.control}
            name="type"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Type</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {loanTypes.map((type) => (
                      <SelectItem key={type} value={type}>
                        {type}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="lender"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Lender</FormLabel>
                <FormControl>
                  <Input placeholder="Bank or finance company" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="amount"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>Amount borrowed</FormLabel>
                <FormControl>
                  <MoneyInput size="lg" value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} placeholder="0.00" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="rate"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Interest rate</FormLabel>
                  <FormControl>
                    <NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} decimals={2} unit="% APR" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="term"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Term</FormLabel>
                  <FormControl>
                    <NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} decimals={0} unit="months" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="firstDue"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>First instalment</FormLabel>
                <FormControl>
                  <DatePicker value={field.value} onChange={field.onChange} min={day} invalid={Boolean(fieldState.error)} />
                </FormControl>
                <FormMessage />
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
                    <FormDescription>Each instalment is taken on its due date.</FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </div>
              </FormItem>
            )}
          />
          <div className="flex flex-col gap-1 rounded-lg border bg-muted/40 px-4 py-3" data-slot="emi-preview">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-small text-muted-foreground">Monthly instalment</span>
              <Money value={emi} className="text-h2" />
            </div>
            <p className="text-caption text-muted-foreground">{emi > 0 && term ? <>Total repaid <Money value={emi * term} />, of which interest <Money value={Math.max(0, emi * term - (amount ?? 0))} /></> : "Enter the amount, rate and term"}</p>
          </div>
        </form>
      </Form>
    </FormSheet>
  )
}
