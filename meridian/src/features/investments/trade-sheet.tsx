"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import * as React from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { Combobox, type ComboboxOption } from "@/components/kit/combobox"
import { DatePicker } from "@/components/kit/date-picker"
import { FormSheet } from "@/components/kit/form-sheet"
import { Money } from "@/components/kit/money"
import { MoneyInput } from "@/components/kit/money-input"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { livePrice } from "@/hooks/use-live-quotes"
import { useWorkspace } from "@/hooks/use-workspace"
import { watchlists } from "@/lib/data/build/investments"
import { today } from "@/lib/data/clock"
import { workspaceDay } from "@/lib/data/dates"
import { countryNames, type Position } from "@/lib/data/selectors"
import { dataActions, type HoldingBook, type NewHolding } from "@/lib/data/store"
import { formatMoney, formatPrice, formatQuantity, maskAccount } from "@/lib/format"
import { useAccounts } from "@/lib/queries/accounts"
import { cn } from "@/lib/utils"
import type { CryptoCategory, EquitySector, FundCategory, FundSector } from "@/types/finance"

/**
 * The add sheet of Equities, Crypto and Mutual funds (§12.9 "Add investment", §11.5) and the row actions that trade:
 * Buy more, Sell (Redeem for funds) and Edit. A buy pays from an account and a sell pays into one — both booked with
 * dataActions.trade, so the account's balance, the book and net worth move together. react-hook-form + zod, themed
 * pickers, inline errors, a toast with Undo.
 */

export type TradeMode = "new" | "buy" | "sell" | "edit"

const sectors: Record<"equities" | "crypto", string[]> = {
  equities: ["Technology", "Telecommunication", "ETF", "Healthcare", "Other"] satisfies EquitySector[],
  crypto: ["Blue chip", "Alt coins", "DeFi", "Meme coins"] satisfies CryptoCategory[],
}
const fundCategories: FundCategory[] = ["Equity", "Hybrid", "Index", "International", "Debt"]
const fundSectors: FundSector[] = ["Technology", "Financial services", "FMCG", "Corporate debt", "Other"]
const countries = [...Object.keys(countryNames), "DE", "JP", "SE", "IE", "NL", "CN"]
const countryLabel = (code: string) => countryNames[code] ?? new Intl.DisplayNames(["en"], { type: "region" }).of(code) ?? code

const words = {
  equities: { thing: "investment", unit: "shares", symbol: "Ticker", group: "Sector" },
  crypto: { thing: "investment", unit: "coins", symbol: "Symbol", group: "Category" },
  funds: { thing: "fund", unit: "units", symbol: "Fund house", group: "Category" },
} as const

type Picked = { id?: string; name: string; symbol: string; price: number; held: number }

const makeSchema = (latest: string) =>
  z.object({
    instrument: z.string().min(1, "Choose what to buy, or type a new name"),
    symbol: z.string().trim(),
    group: z.string(),
    sector: z.string(),
    country: z.string(),
    quantity: z.number().nullable().refine((value) => value !== null && value > 0, "Enter a quantity above zero"),
    price: z.number().nullable().refine((value) => value !== null && value > 0, "Enter a price above zero"),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date")
      .refine((value) => value <= latest, "Pick today or an earlier day"),
    accountId: z.string(),
  })

type Values = z.infer<ReturnType<typeof makeSchema>>

export function TradeSheet<P extends Position>({
  book,
  mode,
  open,
  onOpenChange,
  positions,
  position,
  preset,
  onDone,
}: {
  book: HoldingBook
  mode: TradeMode
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The book's live positions (the instrument picker, current prices). */
  positions: P[]
  /** The holding a row action trades. */
  position?: P | null
  /** A watchlist symbol to start from ("Buy" from the watchlist). */
  preset?: { symbol: string; name: string; price: number } | null
  /** The holding the trade landed on (the table highlights it). */
  onDone?: (id: string | null) => void
}) {
  const { entityId } = useWorkspace()
  const accounts = useAccounts()
  const latest = workspaceDay(today())
  const funds = book === "funds"
  const text = words[book]
  const active = (accounts.data?.accounts ?? []).filter((account) => account.status === "active")
  const primaryId = (active.find((account) => account.primary) ?? active[0])?.id ?? ""
  const watch = watchlists[book === "equities" ? "equity" : book === "crypto" ? "crypto" : "fund"]

  // what can be picked: holdings, then followed symbols, then anything typed
  const [created, setCreated] = React.useState<string[]>([])
  const options: ComboboxOption[] = [
    ...positions.map((item) => ({ value: `held:${item.id}`, label: item.name, description: `${item.symbol} · held` })),
    ...watch.filter((item) => !positions.some((held) => held.symbol === item.symbol)).map((item) => ({ value: `watch:${item.symbol}`, label: item.name, description: `${item.symbol} · watchlist` })),
    ...created.map((name) => ({ value: `new:${name}`, label: name, description: "New" })),
  ]
  const pickedOf = (value: string): Picked | null => {
    if (value.startsWith("held:")) {
      const item = positions.find((candidate) => candidate.id === value.slice(5))
      return item ? { id: item.id, name: item.name, symbol: item.symbol, price: livePrice(item.id, item.price), held: item.quantity } : null
    }
    if (value.startsWith("watch:")) {
      const item = watch.find((candidate) => candidate.symbol === value.slice(6))
      return item ? { name: item.name, symbol: item.symbol, price: livePrice(`watch-${book === "equities" ? "equity" : book === "crypto" ? "crypto" : "fund"}-${item.symbol}`, item.price), held: 0 } : null
    }
    if (value.startsWith("new:")) return { name: value.slice(4), symbol: "", price: 0, held: 0 }
    return null
  }

  const defaults = (): Values => {
    const base: Values = { instrument: "", symbol: "", group: sectors.equities[0], sector: fundSectors[0], country: "US", quantity: null, price: null, date: workspaceDay(today()), accountId: primaryId }
    if (book === "crypto") base.group = sectors.crypto[1]
    if (funds) base.group = fundCategories[0]
    if (position) {
      const price = livePrice(position.id, position.price)
      if (mode === "edit") return { ...base, instrument: `held:${position.id}`, quantity: position.quantity, price: position.avgPrice, date: position.purchasedOn }
      return { ...base, instrument: `held:${position.id}`, price, quantity: null }
    }
    if (preset) return { ...base, instrument: `watch:${preset.symbol}`, price: preset.price }
    return base
  }

  const schema = React.useMemo(() => makeSchema(latest), [latest])
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaults() })
  const [instrument, quantity, price, accountId] = useWatch({ control: form.control, name: ["instrument", "quantity", "price", "accountId"] })
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setCreated([])
      form.reset(defaults())
    }
  }

  // opened from ?sheet=new before the accounts arrived: the primary account fills in once they do
  React.useEffect(() => {
    if (open && primaryId && !form.getValues("accountId")) form.setValue("accountId", primaryId)
  }, [open, primaryId, form])

  const picked = pickedOf(instrument)
  const isNew = Boolean(picked && !picked.id)
  const selling = mode === "sell"
  // funds trade an amount at the NAV: the quantity field holds the amount
  const units = funds && mode !== "edit" ? (quantity && price ? quantity / price : 0) : (quantity ?? 0)
  const total = funds && mode !== "edit" ? (quantity ?? 0) : (quantity ?? 0) * (price ?? 0)
  const account = active.find((candidate) => candidate.id === accountId)
  const title = mode === "edit" ? `Edit ${position?.name ?? "holding"}` : selling ? `${funds ? "Redeem" : "Sell"} ${position?.name ?? ""}` : mode === "buy" ? `Buy more ${position?.name ?? ""}` : funds ? "Add new fund" : "Add investment"

  function onSubmit(values: Values) {
    const chosen = pickedOf(values.instrument)
    if (!chosen) return form.setError("instrument", { message: "Choose what to buy, or type a new name" })
    if (mode === "edit" && position) {
      const undo = dataActions.editHolding(entityId, book, position.id, { quantity: values.quantity!, avgPrice: values.price!, purchasedOn: values.date })
      onOpenChange(false)
      onDone?.(position.id)
      toast(`${position.name} updated`, { description: `${formatQuantity(values.quantity!)} ${text.unit} at ${formatPrice(values.price!)}`, action: { label: "Undo", onClick: undo } })
      return
    }
    if (!values.accountId) return form.setError("accountId", { message: selling ? "Choose the account the money goes to" : "Choose the account that pays" })
    const tradeUnits = funds ? values.quantity! / values.price! : values.quantity!
    const amount = funds ? values.quantity! : values.quantity! * values.price!
    if (selling && tradeUnits > chosen.held + 1e-9) {
      return form.setError("quantity", { message: funds ? `You hold ${formatMoney(chosen.held * values.price!)} of this fund` : `You hold ${formatQuantity(chosen.held)} ${text.unit}` })
    }
    const source = active.find((candidate) => candidate.id === values.accountId)
    if (!selling && source && amount > source.balance) return form.setError("accountId", { message: `${source.name} has ${formatMoney(source.balance)} available` })
    if (!chosen.id && (book === "equities" || book === "crypto") && !/^[A-Z0-9.]{2,10}$/.test(values.symbol.trim().toUpperCase())) {
      return form.setError("symbol", { message: `Enter a ${text.symbol.toLowerCase()} of 2–10 letters` })
    }
    if (!chosen.id && funds && values.symbol.trim().length < 2) return form.setError("symbol", { message: "Name the fund house" })
    const create: NewHolding | undefined = chosen.id
      ? undefined
      : book === "equities"
        ? { book, name: chosen.name, ticker: (values.symbol || chosen.symbol).trim().toUpperCase(), sector: values.group as EquitySector, country: values.country }
        : book === "crypto"
          ? { book, name: chosen.name, symbol: (values.symbol || chosen.symbol).trim().toUpperCase(), category: values.group as CryptoCategory }
          : { book, name: chosen.name, amc: values.symbol.trim(), category: values.group as FundCategory, sector: values.sector as FundSector }
    const result = dataActions.trade(entityId, { book, holdingId: chosen.id, create, side: selling ? "sell" : "buy", quantity: tradeUnits, price: values.price!, date: values.date, accountId: values.accountId })
    onOpenChange(false)
    onDone?.(result.soldOut ? null : result.id)
    toast(selling ? `${funds ? "Redeemed" : "Sold"} ${chosen.name}` : `Bought ${chosen.name}`, {
      description: `${formatQuantity(tradeUnits)} ${text.unit} at ${formatPrice(values.price!)} · ${formatMoney(amount)} ${selling ? "to" : "from"} ${source?.name ?? "the account"}`,
      action: { label: "Undo", onClick: result.undo },
    })
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description={
        mode === "edit"
          ? "Correct the quantity, average cost or purchase date. No money moves."
          : selling
            ? "The proceeds are paid into an account at today's price."
            : `Buy ${funds ? "into a fund" : "shares or coins"} and pay from an account.`
      }
      formId={`trade-${book}`}
      submitLabel={mode === "edit" ? "Save" : selling ? (funds ? "Redeem" : "Sell") : "Buy"}
    >
      <Form {...form}>
        <form id={`trade-${book}`} onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
          <FormField
            control={form.control}
            name="instrument"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>{funds ? "Fund" : book === "crypto" ? "Coin" : "Company or ETF"}</FormLabel>
                <FormControl>
                  <Combobox
                    options={options}
                    value={field.value || null}
                    onChange={(value) => {
                      field.onChange(value)
                      const next = pickedOf(value)
                      if (next?.price) form.setValue("price", Number(next.price.toPrecision(8)))
                      if (next && !next.id) form.setValue("symbol", next.symbol)
                    }}
                    disabled={Boolean(position)}
                    placeholder={funds ? "Choose a fund" : "Choose a holding or symbol"}
                    searchPlaceholder="Search or type a new name"
                    onCreate={(name) => {
                      setCreated((current) => [name, ...current])
                      field.onChange(`new:${name}`)
                      form.setValue("symbol", "")
                    }}
                    invalid={Boolean(fieldState.error)}
                  />
                </FormControl>
                {picked?.id && mode !== "edit" && (
                  <FormDescription>
                    You hold {funds ? <Money value={picked.held * picked.price} /> : `${formatQuantity(picked.held)} ${text.unit}`} · last price {formatPrice(picked.price)}
                  </FormDescription>
                )}
                <FormMessage />
              </FormItem>
            )}
          />

          {isNew && mode === "new" && (
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="symbol"
                render={({ field, fieldState }) => (
                  <FormItem>
                    <FormLabel>{text.symbol}</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        onChange={(event) => field.onChange(funds ? event.target.value : event.target.value.toUpperCase())}
                        placeholder={funds ? "Fund house" : text.symbol}
                        className={funds ? undefined : "font-mono uppercase"}
                        aria-invalid={Boolean(fieldState.error) || undefined}
                        autoComplete="off"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <ThemedSelect control={form.control} name="group" label={text.group} options={(funds ? fundCategories : sectors[book as "equities" | "crypto"]).map((value) => ({ value, label: value }))} />
              {book === "equities" && <ThemedSelect control={form.control} name="country" label="Listed in" options={countries.map((code) => ({ value: code, label: `${countryLabel(code)} · ${code}` }))} />}
              {funds && <ThemedSelect control={form.control} name="sector" label="Sector" options={fundSectors.map((value) => ({ value, label: value }))} />}
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="quantity"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>{funds && mode !== "edit" ? (selling ? "Amount to redeem" : "Amount") : "Quantity"}</FormLabel>
                  <FormControl>
                    {funds && mode !== "edit" ? (
                      <MoneyInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} placeholder="0.00" />
                    ) : (
                      <QuantityInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} decimals={book === "equities" ? 0 : 6} unit={text.unit} />
                    )}
                  </FormControl>
                  {selling && picked && (
                    <button
                      type="button"
                      className="self-start text-caption text-primary hover:underline dark:text-primary-soft-foreground"
                      onClick={() => form.setValue("quantity", funds ? Math.floor(picked.held * (price ?? picked.price) * 100) / 100 : picked.held, { shouldValidate: true })}
                    >
                      {funds ? "Redeem all" : `Sell all ${formatQuantity(picked.held)}`}
                    </button>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="price"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>{mode === "edit" ? (funds ? "Average NAV" : "Average cost") : funds ? "NAV" : "Price"}</FormLabel>
                  <FormControl>
                    <MoneyInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} placeholder="0.00" decimals={book === "crypto" ? 8 : 4} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="date"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>{mode === "edit" ? "Purchase date" : "Trade date"}</FormLabel>
                <FormControl>
                  <DatePicker value={field.value} onChange={field.onChange} max={latest} invalid={Boolean(fieldState.error)} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {mode !== "edit" && (
            <FormField
              control={form.control}
              name="accountId"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>{selling ? "Pay into" : "Pay from"}</FormLabel>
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
          )}

          {mode !== "edit" && (
            <div className="flex flex-col gap-1 rounded-lg border bg-muted/40 px-4 py-3" data-slot="trade-total">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-small text-muted-foreground">{selling ? "You receive" : "You pay"}</span>
                <Money value={total} className="text-h2" />
              </div>
              <p className="text-caption text-muted-foreground">
                {units > 0 ? `${formatQuantity(units)} ${text.unit}` : `No ${text.unit} yet`}
                {account && total > 0 && (
                  <>
                    {" "}
                    · {account.name} {selling ? "rises" : "falls"} to <Money value={account.balance + (selling ? total : -total)} />
                  </>
                )}
              </p>
            </div>
          )}
        </form>
      </Form>
    </FormSheet>
  )
}

/** A whole-or-decimal quantity field ("12", "0.0834"), grouped while typing, with the unit after it. */
export function QuantityInput({
  value,
  onChange,
  onBlur,
  invalid,
  decimals,
  unit,
  className,
  ...props
}: Omit<React.ComponentProps<"input">, "value" | "onChange" | "onBlur"> & { value: number | null; onChange: (value: number | null) => void; onBlur: () => void; invalid: boolean; decimals: number; unit: string }) {
  const [raw, setRaw] = React.useState(value === null ? "" : String(value))
  const [last, setLast] = React.useState(value)
  if (value !== last) {
    setLast(value)
    if ((raw === "" ? null : Number(raw)) !== value) setRaw(value === null ? "" : String(value))
  }
  return (
    <div
      className={cn(
        "flex h-9 w-full min-w-0 items-center gap-1.5 rounded-md border border-input bg-card px-3 shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/40",
        invalid && "border-negative",
        className,
      )}
    >
      {/* the form's id, aria-describedby and aria-invalid (FormControl) land on the input, so its label is its name */}
      <input
        {...props}
        inputMode="decimal"
        autoComplete="off"
        value={raw}
        placeholder="0"
        onBlur={onBlur}
        aria-invalid={invalid || undefined}
        onChange={(event) => {
          const digits = event.target.value.replace(/[^\d.]/g, "")
          const [whole = "", ...rest] = digits.split(".")
          const next = decimals === 0 || !rest.length ? whole : `${whole || "0"}.${rest.join("").slice(0, decimals)}`
          setRaw(next)
          onChange(next === "" ? null : Number(next))
        }}
        className="w-full min-w-0 bg-transparent text-sm tabular-nums outline-none placeholder:text-muted-foreground"
      />
      <span aria-hidden className="shrink-0 text-caption text-muted-foreground">
        {unit}
      </span>
    </div>
  )
}

function ThemedSelect({ control, name, label, options }: { control: ReturnType<typeof useForm<Values>>["control"]; name: "group" | "sector" | "country"; label: string; options: { value: string; label: string }[] }) {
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
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormItem>
      )}
    />
  )
}
