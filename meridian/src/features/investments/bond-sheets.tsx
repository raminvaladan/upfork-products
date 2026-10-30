"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import * as React from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { ConfirmDialog } from "@/components/kit/confirm-dialog"
import { DatePicker, datePresets } from "@/components/kit/date-picker"
import { EntityLogo } from "@/components/kit/entity-logo"
import { FormSheet } from "@/components/kit/form-sheet"
import { Money } from "@/components/kit/money"
import { MoneyInput } from "@/components/kit/money-input"
import { Button } from "@/components/ui/button"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { QuantityInput } from "@/features/investments/trade-sheet"
import { useWorkspace } from "@/hooks/use-workspace"
import { ordinalSteps } from "@/lib/colors"
import { couponsPerYear } from "@/lib/data/build/investments"
import { today } from "@/lib/data/clock"
import { addDays, addMonths, workspaceDay } from "@/lib/data/dates"
import { couponAmount, pastCoupons, ratingOrder } from "@/lib/data/selectors"
import { dataActions } from "@/lib/data/store"
import { formatDate, formatMoney, formatPercent, maskAccount } from "@/lib/format"
import { useAccounts } from "@/lib/queries/accounts"
import { cn } from "@/lib/utils"
import type { BondHolding, BondRating, BondType, PayoutType } from "@/types/finance"

/**
 * Bonds & T-Bills sheets (§12.14): Add investment (react-hook-form + zod; the price is per 100 of face value, the cost is
 * paid from an account), the bond detail sheet a row opens, and Sell (at the market value, into an account).
 */

const types: BondType[] = ["Treasury bill", "Government bond", "Municipal bond", "Corporate bond", "Inflation-linked", "Zero-coupon"]
const payouts: PayoutType[] = ["Half-yearly", "Quarterly", "Yearly", "At maturity"]

/** A rating's colour: its fixed step on the ordinal ramp, AAA strongest (§8.3, D22). The same in every chart and chip. */
export const ratingColor = (rating: BondRating) => ordinalSteps[ordinalSteps.length - 1 - ratingOrder.indexOf(rating)]

export function RatingChip({ rating, className }: { rating: BondRating; className?: string }) {
  return (
    <span className={cn("inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-caption font-medium whitespace-nowrap", className)}>
      <span aria-hidden className="size-2 rounded-full" style={{ background: ratingColor(rating) }} />
      {rating}
    </span>
  )
}

export function PayoutChip({ payout }: { payout: PayoutType }) {
  return <span className="inline-flex h-6 items-center rounded-full bg-muted px-2.5 text-caption whitespace-nowrap text-muted-foreground">{payout}</span>
}

const isDiscount = (type: BondType) => type === "Treasury bill" || type === "Zero-coupon"

const makeSchema = (earliest: string) =>
  z.object({
    name: z.string().trim().min(3, "Name the security"),
    issuer: z.string().trim().min(2, "Name the issuer"),
    type: z.enum(["Treasury bill", "Government bond", "Municipal bond", "Corporate bond", "Inflation-linked", "Zero-coupon"]),
    rating: z.enum(["AAA", "AA", "A", "BBB", "BB"]),
    face: z.number().nullable().refine((value) => value !== null && value >= 100, "Enter a face value of at least 100"),
    price: z.number().nullable().refine((value) => value !== null && value > 0 && value <= 200, "Enter a price per 100, e.g. 98.75"),
    coupon: z.number().nullable(),
    yieldPct: z.number().nullable().refine((value) => value !== null && value > 0 && value < 40, "Enter the yield to maturity"),
    payout: z.enum(["Half-yearly", "Quarterly", "Yearly", "At maturity"]),
    maturity: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date")
      .refine((value) => value >= earliest, "Maturity is after today"),
    accountId: z.string().min(1, "Choose the account that pays"),
  })

type Values = z.infer<ReturnType<typeof makeSchema>>

export function AddBondSheet({ open, onOpenChange, onDone }: { open: boolean; onOpenChange: (open: boolean) => void; onDone?: (id: string) => void }) {
  const { entityId } = useWorkspace()
  const accounts = useAccounts()
  const active = (accounts.data?.accounts ?? []).filter((account) => account.status === "active")
  const primaryId = (active.find((account) => account.primary) ?? active[0])?.id ?? ""
  const latest = workspaceDay(today())
  const earliest = addDays(latest, 1)
  const schema = makeSchema(earliest)
  const defaults = (): Values => ({ name: "", issuer: "", type: "Treasury bill", rating: "AAA", face: null, price: null, coupon: null, yieldPct: null, payout: "At maturity", maturity: addDays(latest, 91), accountId: primaryId })
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaults() })
  const [type, face, price, accountId] = useWatch({ control: form.control, name: ["type", "face", "price", "accountId"] })
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) form.reset(defaults())
  }
  // opened from ?sheet=new before the accounts arrived: the primary account fills in once they do
  React.useEffect(() => {
    if (open && primaryId && !form.getValues("accountId")) form.setValue("accountId", primaryId)
  }, [open, primaryId, form])

  const cost = ((face ?? 0) * (price ?? 0)) / 100
  const account = active.find((candidate) => candidate.id === accountId)
  const discount = isDiscount(type)

  function onSubmit(values: Values) {
    const coupon = isDiscount(values.type) ? 0 : (values.coupon ?? 0)
    if (!isDiscount(values.type) && coupon <= 0) return form.setError("coupon", { message: "Enter the annual coupon" })
    const payout = isDiscount(values.type) ? "At maturity" : values.payout
    const invested = Math.round(values.face! * values.price!) / 100
    const source = active.find((candidate) => candidate.id === values.accountId)
    if (source && invested > source.balance) return form.setError("accountId", { message: `${source.name} has ${formatMoney(source.balance)} available` })
    const perYear = couponsPerYear[payout]
    const next = perYear === 0 ? values.maturity : addMonths(latest, 12 / perYear)
    const { bond, undo } = dataActions.addBond(
      entityId,
      {
        name: values.name.trim(),
        issuer: values.issuer.trim(),
        type: values.type,
        rating: values.rating,
        face: values.face!,
        invested,
        coupon,
        yield: values.yieldPct!,
        payout,
        maturity: values.maturity,
        nextPayout: next < values.maturity ? next : values.maturity,
        purchasedOn: latest,
      },
      values.accountId,
    )
    onOpenChange(false)
    onDone?.(bond.id)
    toast(`Bought ${bond.name}`, { description: `${formatMoney(invested)} from ${source?.name ?? "the account"}`, action: { label: "Undo", onClick: undo } })
  }

  return (
    <FormSheet open={open} onOpenChange={onOpenChange} title="Add investment" description="Buy a bond or a bill and pay from an account." formId="add-bond" submitLabel="Buy">
      <Form {...form}>
        <form id="add-bond" onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
          <FormField
            control={form.control}
            name="name"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>Security</FormLabel>
                <FormControl>
                  <Input {...field} placeholder="Name of the bond or bill" aria-invalid={Boolean(fieldState.error) || undefined} autoComplete="off" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="issuer"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Issuer</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Issuer" aria-invalid={Boolean(fieldState.error) || undefined} autoComplete="off" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <SelectField control={form.control} name="type" label="Type" options={types} />
            <SelectField control={form.control} name="rating" label="Rating" options={ratingOrder} />
            {!discount && <SelectField control={form.control} name="payout" label="Coupon paid" options={payouts.filter((value) => value !== "At maturity")} />}
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="face"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Face value</FormLabel>
                  <FormControl>
                    <MoneyInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} placeholder="0.00" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="price"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Price per 100</FormLabel>
                  <FormControl>
                    <QuantityInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} decimals={3} unit="of 100" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            {!discount && (
              <FormField
                control={form.control}
                name="coupon"
                render={({ field, fieldState }) => (
                  <FormItem>
                    <FormLabel>Coupon</FormLabel>
                    <FormControl>
                      <QuantityInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} decimals={3} unit="% a year" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            )}
            <FormField
              control={form.control}
              name="yieldPct"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Yield to maturity</FormLabel>
                  <FormControl>
                    <QuantityInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} decimals={3} unit="%" />
                  </FormControl>
                  {discount && <FormDescription>Implied by the discount.</FormDescription>}
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="maturity"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>Maturity</FormLabel>
                <FormControl>
                  <DatePicker value={field.value} onChange={field.onChange} min={earliest} presets={datePresets.terms} invalid={Boolean(fieldState.error)} />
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
                <FormLabel>Pay from</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="w-full" aria-invalid={Boolean(fieldState.error) || undefined}>
                      <SelectValue placeholder="Choose an account" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {active.map((candidate) => (
                      <SelectItem key={candidate.id} value={candidate.id}>
                        <span className="flex w-full items-center justify-between gap-4">
                          <span>
                            {candidate.name} <span className="font-mono text-caption text-muted-foreground">{candidate.group === "bank" ? maskAccount(candidate.number) : ""}</span>
                          </span>
                          <Money value={candidate.balance} compact className="text-muted-foreground" />
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="flex flex-col gap-1 rounded-lg border bg-muted/40 px-4 py-3" data-slot="trade-total">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-small text-muted-foreground">You pay</span>
              <Money value={cost} className="text-h2" />
            </div>
            <p className="text-caption text-muted-foreground">
              {face ? <Money value={face} /> : "No"} face value
              {account && cost > 0 && (
                <>
                  {" "}
                  · {account.name} falls to <Money value={account.balance - cost} />
                </>
              )}
            </p>
          </div>
        </form>
      </Form>
    </FormSheet>
  )
}

function SelectField<N extends "type" | "rating" | "payout">({ control, name, label, options }: { control: ReturnType<typeof useForm<Values>>["control"]; name: N; label: string; options: readonly string[] }) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem>
          <FormLabel>{label}</FormLabel>
          <Select value={field.value} onValueChange={field.onChange}>
            <FormControl>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormItem>
      )}
    />
  )
}

// ---------------------------------------------------------------------------------------------------------------

/** The bond detail sheet (§12.14): market value, the security's terms, the coupons received so far, and Sell. */
export function BondSheet({ bond, onOpenChange, onSell }: { bond: BondHolding | null; onOpenChange: (open: boolean) => void; onSell: (bond: BondHolding) => void }) {
  const [shown, setShown] = React.useState(bond)
  if (bond && bond !== shown) setShown(bond)
  const current = bond ?? shown
  return (
    <Sheet open={Boolean(bond)} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 bg-popover p-0 sm:max-w-120" data-slot="bond-sheet">
        {current && <BondDetail key={current.id} bond={current} onSell={onSell} />}
      </SheetContent>
    </Sheet>
  )
}

function BondDetail({ bond, onSell }: { bond: BondHolding; onSell: (bond: BondHolding) => void }) {
  const latest = workspaceDay(today())
  const received = pastCoupons(bond, latest).reverse()
  const coupon = couponAmount(bond)
  const discount = isDiscount(bond.type)
  const stats: { label: string; value: React.ReactNode }[] = [
    { label: "Face value", value: <Money value={bond.face} /> },
    { label: "Invested", value: <Money value={bond.invested} /> },
    { label: "Unrealised", value: <Money value={bond.value - bond.invested} sign tone={bond.value < bond.invested ? "negative" : "positive"} /> },
    { label: "Units", value: bond.units },
    { label: "Coupon", value: discount ? "None · sold at a discount" : `${formatPercent(bond.coupon, { decimals: 2 })} a year` },
    { label: discount ? "Implied yield" : "Yield to maturity", value: formatPercent(bond.yield, { decimals: 2 }) },
    { label: "Next payout", value: `${formatDate(bond.nextPayout, "medium")} · ${formatDate(bond.nextPayout, "relative", { within: 400 })}` },
    { label: "Maturity", value: formatDate(bond.maturity, "medium") },
    { label: "Bought", value: formatDate(bond.purchasedOn, "medium") },
    { label: "Coupon per payment", value: coupon ? <Money value={coupon} /> : "—" },
  ]
  return (
    <>
      <SheetHeader className="gap-3 border-b p-5">
        <div className="flex items-center gap-3 pr-8">
          <EntityLogo name={bond.issuer} size="md" />
          <div className="flex min-w-0 flex-col">
            <SheetTitle className="truncate text-h2">{bond.name}</SheetTitle>
            <SheetDescription className="truncate">
              {bond.issuer} · {bond.type}
            </SheetDescription>
          </div>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-caption text-muted-foreground">Market value</span>
            <Money value={bond.value} size="display" />
          </div>
          <span className="flex flex-wrap items-center gap-1.5 pb-1.5">
            <RatingChip rating={bond.rating} />
            <PayoutChip payout={bond.payout} />
          </span>
        </div>
      </SheetHeader>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          {stats.map((stat) => (
            <div key={stat.label} className="flex min-w-0 flex-col gap-0.5">
              <dt className="text-caption text-muted-foreground">{stat.label}</dt>
              <dd className="truncate text-body-strong tabular-nums">{stat.value}</dd>
            </div>
          ))}
        </dl>
        <section aria-labelledby="bond-coupons" className="flex flex-col gap-2">
          <h3 id="bond-coupons" className="text-card-title">
            Coupons received
          </h3>
          {received.length === 0 ? (
            <p className="text-small text-muted-foreground">{discount ? "A discount instrument pays face value at maturity, no coupons." : "None yet: the first coupon is the next payout."}</p>
          ) : (
            <ul className="flex flex-col divide-y">
              {received.map((date) => (
                <li key={date} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-small">{formatDate(date, "medium")}</span>
                  <Money value={coupon} sign tone="positive" className="text-body-strong" />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <div className="flex items-center justify-end gap-2 border-t bg-popover px-5 py-4">
        <Button variant="secondary" onClick={() => onSell(bond)}>
          Sell
        </Button>
      </div>
    </>
  )
}

/** Sell a bond at its market value into the primary account. */
export function SellBondDialog({ bond, onOpenChange }: { bond: BondHolding | null; onOpenChange: (open: boolean) => void }) {
  const { entityId } = useWorkspace()
  const accounts = useAccounts()
  const account = (accounts.data?.accounts ?? []).find((candidate) => candidate.primary && candidate.status === "active") ?? accounts.data?.accounts.find((candidate) => candidate.status === "active")
  return (
    <ConfirmDialog
      open={Boolean(bond)}
      onOpenChange={onOpenChange}
      title={`Sell ${bond?.name ?? "this bond"}?`}
      description={bond && `It sells at its market value, ${formatMoney(bond.value)}, into ${account?.name ?? "the primary account"}.`}
      confirmLabel="Sell"
      tone="default"
      onConfirm={() => {
        if (!bond || !account) return
        const undo = dataActions.sellBond(entityId, bond.id, account.id)
        toast(`Sold ${bond.name}`, { description: `${formatMoney(bond.value)} into ${account.name}`, action: { label: "Undo", onClick: undo } })
      }}
    />
  )
}
