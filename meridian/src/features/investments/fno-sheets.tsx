"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowDownRight, ArrowUpRight, CalendarSync, ShieldAlert } from "lucide-react"
import * as React from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { TimeSeriesArea, type ChartRow } from "@/components/charts/cartesian"
import { ChartCard } from "@/components/charts/chart-card"
import { Combobox, type ComboboxOption } from "@/components/kit/combobox"
import { ConfirmDialog } from "@/components/kit/confirm-dialog"
import { DatePicker, datePresets } from "@/components/kit/date-picker"
import { EntityLogo } from "@/components/kit/entity-logo"
import { FormSheet } from "@/components/kit/form-sheet"
import { Money } from "@/components/kit/money"
import { MoneyInput } from "@/components/kit/money-input"
import { SegmentedControl } from "@/components/kit/segmented-control"
import { StatusBadge } from "@/components/kit/status-badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { LiveFlash, useLiveFno } from "@/features/investments/live"
import { QuantityInput } from "@/features/investments/trade-sheet"
import { useIsMobile } from "@/hooks/use-mobile"
import { useWorkspace } from "@/hooks/use-workspace"
import { chartSlots } from "@/lib/colors"
import { today } from "@/lib/data/clock"
import { addDays, workspaceDay } from "@/lib/data/dates"
import { intradayPath, type FnoView } from "@/lib/data/selectors"
import { dataActions } from "@/lib/data/store"
import { formatDate, formatMoney, formatNumber, formatPercent, formatPrice, maskAccount } from "@/lib/format"
import { useAccounts } from "@/lib/queries/accounts"
import type { FnoSegment } from "@/types/finance"

/**
 * F&O sheets (§12.11): Add position (react-hook-form + zod: the contract is built from underlying, type, strike and
 * expiry; the premium or the 12% margin is paid from an account), the position detail sheet a row opens, and the row
 * actions — Edit, Square off (the money comes back with the P&L), Roll over, Set stop-loss.
 */

const segments: FnoSegment[] = ["Index", "Stock", "Commodity", "Currency"]
const MARGIN = 0.12

export const contractName = (underlying: string, instrument: "option" | "future", optionType: "CE" | "PE", strike: number | null) =>
  instrument === "future" ? `${underlying} FUT` : `${underlying} ${formatNumber(strike ?? 0, { decimals: strike !== null && !Number.isInteger(strike) ? 1 : 0 }).replace(/,/g, "")} ${optionType}`

const describe = (view: FnoView) =>
  `${view.position.segment} ${view.position.instrument === "future" ? "future" : view.position.optionType === "CE" ? "call" : "put"}${view.position.strike ? ` · strike ${formatNumber(view.position.strike)}` : ""}`

const makeSchema = (earliest: string) =>
  z.object({
    segment: z.enum(["Index", "Stock", "Commodity", "Currency"]),
    underlying: z.string().trim().min(2, "Choose an underlying, or type a new one"),
    instrument: z.enum(["option", "future"]),
    optionType: z.enum(["CE", "PE"]),
    strike: z.number().nullable(),
    expiry: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date")
      .refine((value) => value >= earliest, "Pick an expiry after today"),
    direction: z.enum(["long", "short"]),
    lots: z.number().nullable().refine((value) => value !== null && value >= 1 && Number.isInteger(value), "At least 1 lot"),
    lotSize: z.number().nullable().refine((value) => value !== null && value >= 1 && Number.isInteger(value), "A whole number of units"),
    price: z.number().nullable().refine((value) => value !== null && value > 0, "Enter a price above zero"),
    accountId: z.string().min(1, "Choose the account that pays"),
  })

type Values = z.infer<ReturnType<typeof makeSchema>>

export function AddPositionSheet({ open, onOpenChange, positions, onDone }: { open: boolean; onOpenChange: (open: boolean) => void; positions: FnoView[]; onDone?: (id: string) => void }) {
  const { entityId } = useWorkspace()
  const accounts = useAccounts()
  const active = (accounts.data?.accounts ?? []).filter((account) => account.status === "active")
  const primaryId = (active.find((account) => account.primary) ?? active[0])?.id ?? ""
  const latest = workspaceDay(today())
  const earliest = addDays(latest, 1)
  const schema = makeSchema(earliest)
  const [created, setCreated] = React.useState<string[]>([])
  const underlyings = [...new Map(positions.map((view) => [view.position.underlying, view.position])).values()]
  const defaults = (): Values => ({ segment: "Index", underlying: "", instrument: "option", optionType: "CE", strike: null, expiry: addDays(latest, 29), direction: "long", lots: 1, lotSize: null, price: null, accountId: primaryId })
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaults() })
  const [instrument, optionType, underlying, strike, lots, lotSize, price, accountId] = useWatch({ control: form.control, name: ["instrument", "optionType", "underlying", "strike", "lots", "lotSize", "price", "accountId"] })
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

  const options: ComboboxOption[] = [
    ...underlyings.map((position) => ({ value: position.underlying, label: position.underlying, description: `${position.segment} · lot ${formatNumber(position.lotSize)}` })),
    ...created.filter((name) => !underlyings.some((position) => position.underlying === name)).map((name) => ({ value: name, label: name, description: "New" })),
  ]
  const quantity = (lots ?? 0) * (lotSize ?? 0)
  const cost = instrument === "option" ? quantity * (price ?? 0) : quantity * (price ?? 0) * MARGIN
  const account = active.find((candidate) => candidate.id === accountId)
  const contract = underlying ? contractName(underlying.toUpperCase(), instrument, optionType, strike) : "—"

  function onSubmit(values: Values) {
    if (values.instrument === "option" && !(values.strike && values.strike > 0)) return form.setError("strike", { message: "Enter the strike price" })
    const source = active.find((candidate) => candidate.id === values.accountId)
    const total = (values.instrument === "option" ? 1 : MARGIN) * values.lots! * values.lotSize! * values.price!
    if (source && total > source.balance) return form.setError("accountId", { message: `${source.name} has ${formatMoney(source.balance)} available` })
    const name = values.underlying.trim().toUpperCase()
    const { position, undo } = dataActions.addPosition(
      entityId,
      {
        contract: contractName(name, values.instrument, values.optionType, values.strike),
        underlying: name,
        segment: values.segment,
        instrument: values.instrument,
        optionType: values.instrument === "option" ? values.optionType : undefined,
        strike: values.instrument === "option" ? values.strike! : undefined,
        direction: values.direction,
        lots: values.lots!,
        lotSize: values.lotSize!,
        avgPrice: values.price!,
        expiry: values.expiry,
        openedOn: latest,
      },
      values.accountId,
    )
    onOpenChange(false)
    onDone?.(position.id)
    toast(`${position.contract} opened`, { description: `${values.direction === "long" ? "Long" : "Short"} ${values.lots} ${values.lots === 1 ? "lot" : "lots"} · ${formatMoney(total)} from ${source?.name ?? "the account"}`, action: { label: "Undo", onClick: undo } })
  }

  return (
    <FormSheet open={open} onOpenChange={onOpenChange} title="Add position" description="Open a futures or options position." formId="add-position" submitLabel="Open position">
      <Form {...form}>
        <form id="add-position" onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="underlying"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Underlying</FormLabel>
                  <FormControl>
                    <Combobox
                      options={options}
                      value={field.value || null}
                      onChange={(value) => {
                        field.onChange(value)
                        const known = underlyings.find((position) => position.underlying === value)
                        if (known) {
                          form.setValue("segment", known.segment)
                          form.setValue("lotSize", known.lotSize)
                        }
                      }}
                      placeholder="Index, stock or commodity"
                      searchPlaceholder="Search or type a new one"
                      onCreate={(name) => {
                        const code = name.trim().toUpperCase()
                        setCreated((current) => [code, ...current])
                        field.onChange(code)
                      }}
                      invalid={Boolean(fieldState.error)}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="segment"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Segment</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {segments.map((segment) => (
                        <SelectItem key={segment} value={segment}>
                          {segment}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="instrument"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="sr-only">Instrument</FormLabel>
                <SegmentedControl ariaLabel="Instrument" fullWidth value={field.value} onChange={field.onChange} options={[{ value: "option", label: "Option" }, { value: "future", label: "Future" }]} />
              </FormItem>
            )}
          />
          {instrument === "option" && (
            <div className="grid gap-5 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="optionType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Type</FormLabel>
                    <SegmentedControl ariaLabel="Option type" fullWidth value={field.value} onChange={field.onChange} options={[{ value: "CE", label: "Call · CE" }, { value: "PE", label: "Put · PE" }]} />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="strike"
                render={({ field, fieldState }) => (
                  <FormItem>
                    <FormLabel>Strike</FormLabel>
                    <FormControl>
                      <MoneyInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} placeholder="0.00" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          )}
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="expiry"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Expiry</FormLabel>
                  <FormControl>
                    <DatePicker value={field.value} onChange={field.onChange} min={earliest} presets={datePresets.terms} invalid={Boolean(fieldState.error)} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="direction"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Direction</FormLabel>
                  <SegmentedControl
                    ariaLabel="Direction"
                    fullWidth
                    value={field.value}
                    onChange={field.onChange}
                    options={[
                      { value: "long", label: <><ArrowUpRight strokeWidth={1.75} />Long</> },
                      { value: "short", label: <><ArrowDownRight strokeWidth={1.75} />Short</> },
                    ]}
                  />
                </FormItem>
              )}
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-3">
            <FormField
              control={form.control}
              name="lots"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Lots</FormLabel>
                  <FormControl>
                    <QuantityInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} decimals={0} unit="lots" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="lotSize"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Lot size</FormLabel>
                  <FormControl>
                    <QuantityInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} decimals={0} unit="units" />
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
                  <FormLabel>{instrument === "option" ? "Premium" : "Price"}</FormLabel>
                  <FormControl>
                    <MoneyInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} placeholder="0.00" decimals={4} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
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
              <span className="font-mono text-small">{contract}</span>
              <Money value={cost} className="text-h2" />
            </div>
            <p className="text-caption text-muted-foreground">
              {instrument === "option" ? "Premium" : `Margin, ${formatPercent(MARGIN * 100, { decimals: 0 })} of the contract value`} · {formatNumber(quantity)} units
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

// ---------------------------------------------------------------------------------------------------------------

export type PositionAction = "edit" | "square-off" | "roll" | "stop-loss"

/** The position detail sheet (§12.11): live LTP, P&L, today's path, the position's figures and its actions. */
export function PositionSheet({ id, views, onOpenChange, onAction }: { id: string | null; views: FnoView[] | undefined; onOpenChange: (open: boolean) => void; onAction: (action: PositionAction, view: FnoView) => void }) {
  const live = useLiveFno(views)
  const view = id ? (live?.positions.find((candidate) => candidate.id === id) ?? null) : null
  const [shown, setShown] = React.useState(view)
  if (view && view !== shown) setShown(view)
  const current = view ?? shown
  return (
    <Sheet open={Boolean(view)} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 bg-popover p-0 sm:max-w-120" data-slot="position-sheet">
        {current && <PositionDetail key={current.id} view={current} onAction={onAction} />}
      </SheetContent>
    </Sheet>
  )
}

function PositionDetail({ view, onAction }: { view: FnoView; onAction: (action: PositionAction, view: FnoView) => void }) {
  const position = view.position
  const mobile = useIsMobile()
  const points = React.useMemo(() => {
    const path = intradayPath(`fno-${position.contract}`, position.prevClose, view.ltp, 27, 0.004)
    return path.map((value, index) => ({ label: index === 26 ? "Now" : `${9 + Math.floor((30 + index * 15) / 60)}:${String((30 + index * 15) % 60).padStart(2, "0")}`, ltp: index === 26 ? view.ltp : Math.max(0.01, value) })) as ChartRow[]
  }, [position.contract, position.prevClose, view.ltp])
  const stats: { label: string; value: React.ReactNode }[] = [
    { label: "Lots", value: `${formatNumber(position.lots)} × ${formatNumber(position.lotSize)} = ${formatNumber(view.quantity)} units` },
    { label: "Average price", value: <Money value={position.avgPrice} precision="auto" /> },
    { label: "Last traded price", value: <LiveFlash id={view.id}><Money value={view.ltp} precision="auto" /></LiveFlash> },
    { label: position.instrument === "option" ? "Premium paid" : "Margin", value: <Money value={view.invested} /> },
    { label: "Day's P&L", value: <Money value={view.dayPnl} sign tone={view.dayPnl < 0 ? "negative" : "positive"} /> },
    { label: "Overall P&L", value: <Money value={view.pnl} sign tone={view.pnl < 0 ? "negative" : "positive"} /> },
    { label: "Expiry", value: `${formatDate(position.expiry, "medium")} · ${formatDate(position.expiry, "relative")}` },
    { label: "Opened", value: formatDate(position.openedOn, "medium") },
    { label: "Stop-loss", value: position.stopLoss ? formatPrice(position.stopLoss) : "None" },
  ]
  return (
    <>
      <SheetHeader className="gap-3 border-b p-5">
        <div className="flex items-center gap-3 pr-8">
          <EntityLogo name={position.underlying} size="md" />
          <div className="flex min-w-0 flex-col">
            <SheetTitle className="truncate font-mono text-h2">{position.contract}</SheetTitle>
            <SheetDescription className="truncate">{describe(view)}</SheetDescription>
          </div>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-caption text-muted-foreground">Overall P&L</span>
            <Money value={view.pnl} sign size="display" tone={view.pnl < 0 ? "negative" : "positive"} />
          </div>
          <span className="flex flex-wrap items-center gap-1.5 pb-1.5">
            <StatusBadge status={position.direction} />
            {view.expiresIn <= 2 && <StatusBadge status="expiring" label={`Expires ${formatDate(position.expiry, "relative").toLowerCase()}`} />}
          </span>
        </div>
      </SheetHeader>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5">
        <ChartCard
          title="Last traded price · today"
          skeleton="line"
          height={168}
          table={{ columns: [{ key: "label", label: "Time", kind: "text" }, { key: "ltp", label: "LTP", kind: "price" }], rows: points.map((row) => ({ label: row.label, ltp: Number(row.ltp) })) }}
        >
          <TimeSeriesArea data={points} series={{ key: "ltp", label: "LTP", color: chartSlots[0], kind: "price" }} kind="price" maxXTicks={mobile ? 3 : 5} label={`${position.contract} today`} />
        </ChartCard>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          {stats.map((stat) => (
            <div key={stat.label} className="flex min-w-0 flex-col gap-0.5">
              <dt className="text-caption text-muted-foreground">{stat.label}</dt>
              <dd className="truncate text-body-strong tabular-nums">{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t bg-popover px-5 py-4">
        <Button variant="ghost" onClick={() => onAction("stop-loss", view)} className="mr-auto">
          <ShieldAlert strokeWidth={1.75} />
          {position.stopLoss ? "Edit stop-loss" : "Set stop-loss"}
        </Button>
        <Button variant="secondary" onClick={() => onAction("roll", view)}>
          <CalendarSync strokeWidth={1.75} />
          Roll over
        </Button>
        <Button onClick={() => onAction("square-off", view)}>Square off</Button>
      </div>
    </>
  )
}

// ---------------------------------------------------------------------------------------------------------------

/** Square off: confirm, then the premium or margin comes back with the P&L into the primary account. */
export function SquareOffDialog({ view, onOpenChange }: { view: FnoView | null; onOpenChange: (open: boolean) => void }) {
  const { entityId } = useWorkspace()
  const accounts = useAccounts()
  const account = (accounts.data?.accounts ?? []).find((candidate) => candidate.primary && candidate.status === "active") ?? accounts.data?.accounts.find((candidate) => candidate.status === "active")
  const back = view ? view.invested + view.pnl : 0
  return (
    <ConfirmDialog
      open={Boolean(view)}
      onOpenChange={onOpenChange}
      title={`Square off ${view?.position.contract ?? ""}?`}
      description={
        view && (
          <>
            The position closes at {formatPrice(view.ltp)}: {formatMoney(view.invested)} {view.position.instrument === "option" ? "premium" : "margin"} {view.pnl >= 0 ? "plus" : "minus"} {formatMoney(Math.abs(view.pnl))} P&L, {formatMoney(back)} into {account?.name ?? "the primary account"}.
          </>
        )
      }
      confirmLabel="Square off"
      tone="default"
      onConfirm={() => {
        if (!view || !account) return
        const undo = dataActions.squareOff(entityId, view.id, account.id, { invested: view.invested, pnl: view.pnl })
        toast(`${view.position.contract} squared off`, { description: `${formatMoney(back)} into ${account.name}`, action: { label: "Undo", onClick: undo } })
      }}
    />
  )
}

/** Set stop-loss: below the LTP for a long position, above it for a short one. */
export function StopLossDialog({ view, onOpenChange }: { view: FnoView | null; onOpenChange: (open: boolean) => void }) {
  const { entityId } = useWorkspace()
  const [price, setPrice] = React.useState<number | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [wasOpen, setWasOpen] = React.useState(view)
  if (view !== wasOpen) {
    setWasOpen(view)
    if (view) {
      setPrice(view.position.stopLoss ?? Number((view.ltp * (view.position.direction === "long" ? 0.9 : 1.1)).toPrecision(4)))
      setError(null)
    }
  }
  const long = view?.position.direction === "long"
  function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!view) return
    if (!price || price <= 0) return setError("Enter a price above zero")
    if (long ? price >= view.ltp : price <= view.ltp) return setError(`For a ${long ? "long" : "short"} position the stop sits ${long ? "below" : "above"} the last price, ${formatPrice(view.ltp)}`)
    const undo = dataActions.setStopLoss(entityId, view.id, price)
    onOpenChange(false)
    toast(`Stop-loss on ${view.position.contract}`, { description: `Squares off at ${formatPrice(price)}`, action: { label: "Undo", onClick: undo } })
  }
  return (
    <Dialog open={Boolean(view)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Set stop-loss</DialogTitle>
          <DialogDescription>{view && `${view.position.contract} is at ${formatPrice(view.ltp)}. The position squares off when it trades at this price.`}</DialogDescription>
        </DialogHeader>
        <form id="stop-loss" onSubmit={submit} className="flex flex-col gap-2" noValidate>
          <Label htmlFor="stop-loss-price">Stop price</Label>
          <MoneyInput id="stop-loss-price" value={price} onChange={setPrice} decimals={4} invalid={Boolean(error)} placeholder="0.00" />
          {error && <p className="text-caption text-negative-text">{error}</p>}
        </form>
        <DialogFooter className="gap-2">
          {view?.position.stopLoss && (
            <Button
              type="button"
              variant="ghost"
              className="sm:mr-auto"
              onClick={() => {
                const undo = dataActions.setStopLoss(entityId, view.id, undefined)
                onOpenChange(false)
                toast(`Stop-loss on ${view.position.contract} removed`, { action: { label: "Undo", onClick: undo } })
              }}
            >
              Remove stop-loss
            </Button>
          )}
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="stop-loss">
            Save stop-loss
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const editSchema = z.object({
  lots: z.number().nullable().refine((value) => value !== null && value >= 1 && Number.isInteger(value), "At least 1 lot"),
  avgPrice: z.number().nullable().refine((value) => value !== null && value > 0, "Enter a price above zero"),
})

/** Edit a position: correct its lots and average price (no money moves). */
export function EditPositionSheet({ view, onOpenChange }: { view: FnoView | null; onOpenChange: (open: boolean) => void }) {
  const { entityId } = useWorkspace()
  const form = useForm<z.infer<typeof editSchema>>({ resolver: zodResolver(editSchema), defaultValues: { lots: view?.position.lots ?? null, avgPrice: view?.position.avgPrice ?? null } })
  const [wasOpen, setWasOpen] = React.useState(view)
  if (view !== wasOpen) {
    setWasOpen(view)
    if (view) form.reset({ lots: view.position.lots, avgPrice: view.position.avgPrice })
  }
  return (
    <FormSheet open={Boolean(view)} onOpenChange={onOpenChange} title={`Edit ${view?.position.contract ?? "position"}`} description="Correct the lots or the average price. No money moves." formId="edit-position">
      <Form {...form}>
        <form
          id="edit-position"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={form.handleSubmit((values) => {
            if (!view) return
            const undo = dataActions.editPosition(entityId, view.id, { lots: values.lots!, avgPrice: values.avgPrice! })
            onOpenChange(false)
            toast(`${view.position.contract} updated`, { action: { label: "Undo", onClick: undo } })
          })}
        >
          <FormField
            control={form.control}
            name="lots"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>Lots</FormLabel>
                <FormControl>
                  <QuantityInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} decimals={0} unit="lots" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="avgPrice"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>Average price</FormLabel>
                <FormControl>
                  <MoneyInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} decimals={4} placeholder="0.00" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </form>
      </Form>
    </FormSheet>
  )
}
