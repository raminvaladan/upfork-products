"use client"

import { Check, Search, UserPlus } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useRouter } from "@/lib/i18n/navigation"
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { Controller, useForm, useWatch, type FieldErrors, type Resolver, type UseFormReturn } from "react-hook-form"
import { toast } from "sonner"

import { useConsoleFormat } from "@/components/admin/dashboard/format"
import { PageHeader } from "@/components/admin/page-header"
import { StatusChip } from "@/components/data-table/columns"
import { DiffReview, diffValues, type Change } from "@/components/forms/diff-review"
import { KitCountry, KitPhone, KitSelect, KitText, KitTextarea, problemOf } from "@/components/forms/kit"
import { Wizard, type WizardStep } from "@/components/forms/wizard"
import { PersonAvatar } from "@/components/media/person-avatar"
import { FieldError, FieldLabel } from "@/components/site/checkout/fields"
import { Stepper } from "@/components/site/tours/stepper"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { hrefFor, routeById } from "@/config/routes"
import { consoleAdjustments, NO_PRICING } from "@/lib/admin/console-price"
import { useApiQuery } from "@/lib/api/hooks"
import { opsApi, type OpsBooking, type WizardBase } from "@/lib/api/ops"
import { isEmail, isPhone } from "@/lib/digits"
import type { Locale } from "@/lib/i18n/locales"
import { couponProblem, paymentSchedule, quote, type Quote } from "@/lib/pricing"
import type { BookingPricing, PaymentMethod } from "@/lib/schemas/commerce"
import { CHANNELS } from "@/lib/schemas/vocabulary"
import { nowMs } from "@/lib/clock"
import { foldText } from "@/lib/site/text-search"
import { cn } from "@/lib/utils"

import { parseMoney, RECORD_METHODS } from "./actions"
import { NotFound } from "./not-found"
import { useProblem, useStaffId } from "./shared"

type Pay = "deposit" | "full" | "link" | "none"
export type WizardValues = {
  customerMode: "existing" | "new"
  customerId: string
  newName: string
  newEmail: string
  newPhone: string
  newPhoneCountry: string
  newCountry: string
  tourId: string
  departureId: string
  adults: number
  children: number
  infants: number
  singleRooms: number
  travelerIds: string[]
  extraIds: string[]
  unitPrice: string
  discountPct: string
  couponCode: string
  adjustment: string
  reason: string
  pay: Pay
  method: PaymentMethod
  channel: (typeof CHANNELS)[number]
  agentId: string
  assigneeId: string
  note: string
}

type Dates = NonNullable<Awaited<ReturnType<typeof opsApi.tourDates>>>
type CouponView = Awaited<ReturnType<typeof opsApi.coupon>>

const parsePct = (text: string) => {
  const plain = text.trim().replace(/[٪%]/g, "").replace(/[۰-۹]/g, (digit) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(digit)))
  if (!plain) return null
  return /^\d{1,2}$/.test(plain) ? Number(plain) : Number.NaN
}
/** "-50", "+120.5", "۵۰-": cents with a sign, or null when empty, NaN when not an amount. */
const parseSigned = (text: string) => {
  const plain = text.trim()
  if (!plain) return null
  const negative = /^[-−]|[-−]$/.test(plain)
  const cents = parseMoney(plain.replace(/^[-−+]|[-−+]$/g, ""))
  return cents === null ? Number.NaN : negative ? -cents : cents
}

/** The typed pricing inputs as the book keeps them (`BookingPricing`), or null where one doesn't parse. */
function pricingOf(values: Pick<WizardValues, "unitPrice" | "discountPct" | "adjustment" | "reason">): BookingPricing | null {
  const unit = values.unitPrice.trim() ? parseMoney(values.unitPrice) : null
  const pct = parsePct(values.discountPct)
  const adjustment = parseSigned(values.adjustment)
  if ((values.unitPrice.trim() && unit === null) || Number.isNaN(pct) || Number.isNaN(adjustment as number)) return null
  return { unitPriceCents: unit, discountPct: pct || null, adjustmentCents: adjustment || null, reason: values.reason.trim() || null }
}

/**
 * Checks across fields beside the schema, never in an object-level refine, which zod skips while any field fails (LESSONS P5b.5). Problems are
 * codes under `admin.form.errors`.
 */
function makeResolver(context: { dates: () => Dates; base: () => WizardBase | undefined; coupon: (code: string) => Promise<CouponView>; today: string; editing: OpsBooking | null }): Resolver<WizardValues> {
  return async (values) => {
    const errors: Record<string, { type: string; message: string }> = {}
    const fail = (name: string, message: string) => (errors[name] = { type: "validate", message })
    if (!context.editing) {
      if (values.customerMode === "existing" && !values.customerId) fail("customerId", "pickCustomer")
      if (values.customerMode === "new") {
        if (values.newName.trim().length < 2) fail("newName", "required")
        if (!isEmail(values.newEmail)) fail("newEmail", values.newEmail.trim() ? "email" : "required")
        if (values.newPhone.trim() && !isPhone(values.newPhone)) fail("newPhone", "phone")
        if (!values.newCountry) fail("newCountry", "required")
      }
    }
    if (!values.tourId) fail("tourId", "required")
    const departure = context.dates().find((item) => item.id === values.departureId)
    if (!values.departureId || !departure) fail("departureId", "pickDate")
    const seats = values.adults + values.children + values.infants
    const own = context.editing && context.editing.booking.departureId === values.departureId ? context.editing.booking.adults + context.editing.booking.children + context.editing.booking.infants : 0
    if (values.adults < 1) fail("adults", "noAdult")
    else if (values.infants > values.adults) fail("infants", "infants")
    else if (departure && seats > departure.seatsLeft + own) fail("adults", `seats:${departure.seatsLeft + own}`)
    if (values.travelerIds.length > seats) fail("travelerIds", `named:${seats}`)
    const pricing = pricingOf(values)
    if (values.unitPrice.trim() && parseMoney(values.unitPrice) === null) fail("unitPrice", "invalid")
    if (Number.isNaN(parsePct(values.discountPct))) fail("discountPct", "pct")
    else if ((parsePct(values.discountPct) ?? 0) > 50) fail("discountPct", "pct")
    if (Number.isNaN(parseSigned(values.adjustment) as number)) fail("adjustment", "invalid")
    if (pricing && (pricing.unitPriceCents !== null || pricing.discountPct || pricing.adjustmentCents) && !values.reason.trim()) fail("reason", "reasonNeeded")
    if (values.couponCode.trim() && !context.editing) {
      const view = await context.coupon(values.couponCode)
      if (!view) fail("couponCode", "couponUnknown")
      else if (view.status === "exhausted" || view.endsAt < context.today || view.startsAt > context.today) fail("couponCode", "couponUnusable")
    }
    return Object.keys(errors).length > 0 ? { values: {}, errors: errors as unknown as FieldErrors<WizardValues> } : { values, errors: {} }
  }
}

/** What the live summary shows: the site's own `quote` (the checkout's, P5a) with staff's inputs, and the schedule `paymentSchedule` makes. */
export function wizardQuote(input: { departure: Dates[number] | undefined; tour: WizardBase["tours"][number] | undefined; extras: WizardBase["extras"]; values: WizardValues; coupon: CouponView | null; pricing: BookingPricing | null; today: string }): Quote | null {
  const { departure, tour, values } = input
  if (!departure || !tour) return null
  const extras = values.extraIds.flatMap((id) => input.extras.filter((extra) => extra.id === id).map((extra) => ({ id: extra.id, name: extra.name, priceCents: extra.priceCents, unit: extra.unit })))
  const pricing = input.pricing ?? NO_PRICING
  const seats = { adults: values.adults, children: values.children, infants: values.infants, singleRooms: values.singleRooms }
  const base = { unitPriceCents: pricing.unitPriceCents ?? departure.salePriceCents ?? departure.priceCents, singleSupplementCents: tour.singleSupplementCents, ...seats, extras }
  const subtotal = quote(base).subtotalCents
  const coupon = input.coupon && !couponProblem(input.coupon, subtotal, input.today) ? input.coupon : null
  return quote({ ...base, coupon, adjustments: consoleAdjustments(pricing) })
}

const emptyValues = (staffId: string): WizardValues => ({
  customerMode: "existing",
  customerId: "",
  newName: "",
  newEmail: "",
  newPhone: "",
  newPhoneCountry: "gb",
  newCountry: "",
  tourId: "",
  departureId: "",
  adults: 2,
  children: 0,
  infants: 0,
  singleRooms: 0,
  travelerIds: [],
  extraIds: [],
  unitPrice: "",
  discountPct: "",
  couponCode: "",
  adjustment: "",
  reason: "",
  pay: "deposit",
  method: "card",
  channel: "direct",
  agentId: "none",
  assigneeId: staffId,
  note: "",
})

const valuesFrom = (source: OpsBooking, staffId: string, keepDate: boolean): WizardValues => {
  const pricing = source.booking.pricing ?? NO_PRICING
  return {
    ...emptyValues(staffId),
    customerId: source.booking.customerId,
    tourId: source.booking.tourId,
    departureId: keepDate ? source.booking.departureId : "",
    adults: source.booking.adults,
    children: source.booking.children,
    infants: source.booking.infants,
    singleRooms: source.booking.singleRooms,
    travelerIds: keepDate ? source.booking.travelerIds : [],
    extraIds: source.booking.lines.flatMap((line) => (line.kind === "extra" && line.extraId ? [line.extraId] : [])),
    unitPrice: pricing.unitPriceCents !== null ? (pricing.unitPriceCents / 100).toFixed(2) : "",
    discountPct: pricing.discountPct ? String(pricing.discountPct) : "",
    adjustment: pricing.adjustmentCents ? (pricing.adjustmentCents / 100).toFixed(2) : "",
    reason: pricing.reason ?? "",
    channel: source.booking.channel,
    agentId: source.booking.agentId ?? "none",
    assigneeId: keepDate ? source.booking.assigneeId : staffId,
  }
}

/** New, duplicate (`?from=`) and edit (row 51): one form. A new booking is written once per wizard (`draftId`); an edit opens the diff review first. */
export function BookingWizardPage({ mode, reference }: { mode: "new" | "edit"; reference: string | null }) {
  const t = useTranslations("adminWizard")
  const staffId = useStaffId()
  const base = useApiQuery(["ops", "wizardBase"], () => opsApi.wizardBase(), { staleTime: 60_000 })
  const source = useApiQuery(["ops", "booking", reference], () => opsApi.booking(reference as string), { enabled: Boolean(reference) })
  const title = mode === "edit" ? t("editTitle", { ref: reference ?? "" }) : reference ? t("duplicateTitle", { ref: reference }) : t("newTitle")
  const ready = base.data && (!reference || source.data !== undefined)
  return (
    <div className="console-page ops-wizard" data-booking-wizard={mode} data-wizard-from={reference ?? undefined}>
      <PageHeader title={title} description={mode === "edit" ? t("editDescription") : t("newDescription")} />
      {base.isError || source.isError ? (
        <div className="dt-state" role="alert" data-wizard-state="error">
          <p className="text-sm font-semibold">{t("errorTitle")}</p>
          <p className="max-w-sm text-[0.8125rem] text-muted-foreground">{t("errorBody")}</p>
          <Button size="sm" variant="outline" onClick={() => void Promise.all([base.refetch(), source.refetch()])} data-wizard-retry="">
            {t("retry")}
          </Button>
        </div>
      ) : !ready ? (
        <div className="grid gap-3" aria-hidden="true" data-wizard-state="pending">
          <Skeleton className="h-11 w-full" />
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_19rem]">
            <Skeleton className="h-96 w-full" />
            <Skeleton className="h-72 w-full" />
          </div>
        </div>
      ) : reference && !source.data ? (
        <NotFound reference={reference} />
      ) : mode === "edit" && source.data && (source.data.booking.status === "cancelled" || source.data.booking.status === "completed") ? (
        <div className="dt-state" data-wizard-state="closed">
          <p className="text-sm font-semibold">{t("closedTitle")}</p>
          <p className="max-w-sm text-[0.8125rem] text-muted-foreground">{t("closedBody")}</p>
          <Button size="sm" variant="outline" render={<IntentLink href={hrefFor(routeById("admin.bookings.detail"), { params: { ref: source.data.booking.id } }) as never} />} nativeButton={false}>
            {t("backToBooking")}
          </Button>
        </div>
      ) : (
        <WizardForm key={`${mode}-${reference ?? "new"}`} base={base.data as WizardBase} source={source.data ?? null} mode={mode} staffId={staffId} />
      )}
    </div>
  )
}

function WizardForm({ base, source, mode, staffId }: { base: WizardBase; source: OpsBooking | null; mode: "new" | "edit"; staffId: string }) {
  const t = useTranslations("adminWizard")
  const locale = useLocale() as Locale
  const router = useRouter()
  const problem = useProblem()
  const editing = mode === "edit" ? source : null
  // Made at the first press of Create, in the event, and kept: a second press finds the booking the first made (P5a's rule).
  const draftId = useRef<string | null>(null)
  const datesRef = useRef<Dates>([])
  const coupons = useRef(new Map<string, Promise<CouponView>>())
  const lookupCoupon = (code: string) => {
    const key = code.trim().toUpperCase()
    let found = coupons.current.get(key)
    if (!found) {
      found = opsApi.coupon(key)
      coupons.current.set(key, found)
    }
    return found
  }
  const initial = useMemo(() => (source ? valuesFrom(source, staffId, mode === "edit") : emptyValues(staffId)), [source, staffId, mode])
  // eslint-disable-next-line react-hooks/refs -- the resolver reads the dates when the form validates, in an event, never while rendering
  const form = useForm<WizardValues>({ defaultValues: initial, mode: "onTouched", resolver: makeResolver({ dates: () => datesRef.current, base: () => base, coupon: lookupCoupon, today: base.today, editing }) })
  const values = useWatch({ control: form.control }) as WizardValues
  const dates = useApiQuery(["ops", "tourDates", values.tourId], () => opsApi.tourDates(values.tourId), { enabled: Boolean(values.tourId) })
  // The booking's own date stays offered on an edit, even when it is full: its seats are its own.
  const offered = useMemo(() => {
    const list = dates.data ?? []
    if (editing?.departure && !list.some((item) => item.id === editing.booking.departureId)) return [editing.departure as unknown as Dates[number], ...list]
    return list
  }, [dates.data, editing])
  useEffect(() => {
    datesRef.current = offered
  }, [offered])
  const tour = base.tours.find((item) => item.id === values.tourId)
  const departure = offered.find((item) => item.id === values.departureId)
  const couponView = useApiQuery(["ops", "coupon", values.couponCode.trim().toUpperCase()], () => lookupCoupon(values.couponCode), { enabled: Boolean(values.couponCode.trim()) && !editing })
  const pricing = pricingOf(values)
  const localQuote = wizardQuote({ departure, tour, extras: base.extras, values, coupon: couponView.data ?? null, pricing, today: base.today })
  const editInput = editing && departure && pricing ? { departureId: values.departureId, adults: values.adults, children: values.children, infants: values.infants, singleRooms: values.singleRooms, extraIds: values.extraIds, travelerIds: values.travelerIds, pricing, assigneeId: values.assigneeId, channel: values.channel, agentId: values.agentId === "none" ? null : values.agentId } : null
  const preview = useApiQuery(["ops", "previewEdit", editing?.booking.id, JSON.stringify(editInput)], () => opsApi.previewEdit(editing?.booking.id as string, editInput as never), { enabled: Boolean(editInput), retry: false, placeholderData: (previous) => previous })
  const [changes, setChanges] = useState<Change[] | null>(null)
  const [saving, setSaving] = useState(false)
  const travelers = useApiQuery(["ops", "customerTravelers", values.customerId], () => opsApi.customerTravelers(values.customerId), { enabled: values.customerMode === "existing" && Boolean(values.customerId) })

  // Until the first preview comes back, an edit shows the booking's own lines and total, which an unchanged preview repeats: the summary
  // doesn't grow under the reader (CLS 0).
  const total = editing ? (preview.data?.totalAfter ?? editing.booking.totalCents) : (localQuote?.totalCents ?? null)
  const schedule = localQuote && departure && !editing ? paymentSchedule(localQuote.totalCents, base.today, departure.startDate, values.pay === "full" ? "full" : "deposit") : null

  const create = async (input: WizardValues) => {
    const priced = pricingOf(input) ?? NO_PRICING
    const booking = await opsApi.create(
      {
        draftId: (draftId.current ??= `adm-${nowMs().toString(36)}${Math.floor(performance.now() * 1000).toString(36)}`),
        customerId: input.customerMode === "existing" ? input.customerId : null,
        newCustomer: input.customerMode === "new" ? { name: input.newName, email: input.newEmail, phone: input.newPhone, countryCode: input.newCountry, locale } : null,
        departureId: input.departureId,
        adults: input.adults,
        children: input.children,
        infants: input.infants,
        singleRooms: input.singleRooms,
        travelerIds: input.travelerIds,
        extraIds: input.extraIds,
        couponCode: input.couponCode.trim() ? input.couponCode.trim().toUpperCase() : null,
        pricing: priced,
        pay: input.pay,
        method: input.method,
        channel: input.channel,
        agentId: input.agentId === "none" ? null : input.agentId,
        assigneeId: input.assigneeId,
        duplicatedFrom: source?.booking.id ?? null,
        note: input.note.trim() || null,
      },
      staffId,
      input.pay === "link",
    )
    toast.success(t("created", { ref: booking.id }), { description: input.pay === "link" ? t("createdLink") : undefined })
    router.push(hrefFor(routeById("admin.bookings.detail"), { params: { ref: booking.id } }) as never)
  }

  const label = (path: string) => t(`diff.${path}` as "diff.adults")
  const format = (path: string, value: unknown) => {
    if (path === "departureId") return offered.find((item) => item.id === value)?.startDate ? (offered.find((item) => item.id === value) as Dates[number]).startDate : String(value ?? "")
    if (path === "extraIds") return (value as string[] | undefined)?.map((id) => base.extras.find((extra) => extra.id === id)?.name[locale] ?? id).join(locale === "fa" ? "، " : ", ") ?? ""
    if (path === "travelerIds") return String((value as string[] | undefined)?.length ?? 0)
    if (path === "assigneeId") return base.staff.find((person) => person.id === value)?.name[locale] ?? String(value ?? "")
    if (path === "agentId") return value === "none" ? t("noAgent") : (base.agents.find((agent) => agent.id === value)?.company[locale] ?? "")
    if (path === "channel") return t(`channels.${String(value)}` as "channels.direct")
    return value === null || value === undefined ? "" : String(value)
  }
  const editable = (input: WizardValues) => ({ departureId: input.departureId, adults: input.adults, children: input.children, infants: input.infants, singleRooms: input.singleRooms, extraIds: [...input.extraIds].sort(), travelerIds: input.travelerIds, unitPrice: input.unitPrice.trim(), discountPct: input.discountPct.trim(), adjustment: input.adjustment.trim(), reason: input.reason.trim(), channel: input.channel, agentId: input.agentId, assigneeId: input.assigneeId })

  const steps: WizardStep<WizardValues>[] = [
    { id: "customer", title: t("steps.customer"), description: editing ? t("customerLocked") : t("customerHint"), fields: ["customerMode", "customerId", "newName", "newEmail", "newPhone", "newCountry"], render: () => <CustomerStep form={form} base={base} editing={editing} /> },
    { id: "trip", title: t("steps.trip"), description: t("tripHint"), fields: ["tourId", "departureId"], render: () => <TripStep form={form} base={base} dates={offered} pending={dates.isPending && Boolean(values.tourId)} editing={editing} /> },
    { id: "travelers", title: t("steps.travelers"), description: t("travelersHint"), fields: ["adults", "children", "infants", "singleRooms", "travelerIds"], render: () => <TravelersStep form={form} tour={tour} departure={departure} saved={travelers.data ?? []} editing={editing} /> },
    { id: "extras", title: t("steps.extras"), description: t("extrasHint"), fields: ["extraIds"], render: () => <ExtrasStep form={form} base={base} tour={tour} /> },
    { id: "pricing", title: t("steps.pricing"), description: t("pricingHint"), fields: ["unitPrice", "discountPct", "couponCode", "adjustment", "reason"], render: () => <PricingStep form={form} departure={departure} editing={editing} /> },
    { id: "payment", title: t("steps.payment"), description: editing ? t("paymentEditHint") : t("paymentHint"), fields: ["pay", "method", "channel", "agentId", "assigneeId"], render: () => <PaymentStep form={form} base={base} schedule={schedule} editing={editing} /> },
    { id: "review", title: t("steps.review"), description: editing ? t("reviewEditHint") : t("reviewHint"), fields: ["note"], render: () => <ReviewStep form={form} base={base} departure={departure} quote={editing ? null : localQuote} preview={editing ? (preview.data ?? null) : null} schedule={schedule} editing={editing} /> },
  ]

  return (
    <>
      <Wizard
        form={form}
        steps={steps}
        submitLabel={editing ? t("reviewChanges") : values.pay === "link" ? t("createAndLink") : t("create")}
        aside={<Summary base={base} departure={departure} quote={editing ? null : localQuote} preview={editing ? (preview.data ?? null) : null} total={total} schedule={schedule} values={values} editing={editing} />}
        onSubmit={async (input) => {
          if (editing) {
            setChanges(diffValues(editable(initial), editable(input), label, format))
            return
          }
          try {
            await create(input)
          } catch (error) {
            toast.error(problem(error))
          }
        }}
      />
      {editing && changes ? (
        <DiffReview
          open
          onOpenChange={(open) => !open && setChanges(null)}
          changes={changes}
          saving={saving}
          onConfirm={() => {
            if (!editInput || changes.length === 0) return setChanges(null)
            setSaving(true)
            void opsApi
              .edit(editing.booking.id, editInput, staffId)
              .then((result) => {
                toast.success(t("saved", { ref: editing.booking.id }), { description: result.refund ? t("savedRefund") : undefined })
                router.push(hrefFor(routeById("admin.bookings.detail"), { params: { ref: editing.booking.id } }) as never)
              })
              .catch((error: unknown) => toast.error(problem(error)))
              .finally(() => setSaving(false))
          }}
        />
      ) : null}
    </>
  )
}

function ChoiceCard({ checked, onSelect, disabled, children, name, value }: { checked: boolean; onSelect: () => void; disabled?: boolean; children: ReactNode; name: string; value: string }) {
  return (
    <label className={cn("ops-choice", checked && "is-chosen", disabled && "is-disabled")} data-choice={`${name}:${value}`}>
      <input type="radio" name={name} value={value} checked={checked} disabled={disabled} onChange={onSelect} className="ops-radio" />
      <span className="min-w-0 flex-1">{children}</span>
    </label>
  )
}

function CustomerStep({ form, base, editing }: { form: UseFormReturn<WizardValues>; base: WizardBase; editing: OpsBooking | null }) {
  const t = useTranslations("adminWizard.customer")
  const locale = useLocale() as Locale
  const mode = useWatch({ control: form.control, name: "customerMode" })
  const chosen = useWatch({ control: form.control, name: "customerId" })
  const [query, setQuery] = useState("")
  const folded = foldText(query)
  const hits = useMemo(() => (folded ? base.customers.filter((customer) => foldText(customer.search).includes(folded)).slice(0, 8) : []), [base.customers, folded])
  const current = base.customers.find((customer) => customer.id === chosen)
  if (editing) {
    return current ? <CustomerLine customer={current} /> : null
  }
  return (
    <div className="grid gap-4">
      <div className="ops-segment" role="group" aria-label={t("mode")}>
        {(["existing", "new"] as const).map((value) => (
          <button key={value} type="button" className="ops-segment-item" aria-pressed={mode === value} onClick={() => form.setValue("customerMode", value, { shouldValidate: false })} data-customer-mode={value}>
            {value === "existing" ? <Search aria-hidden="true" className="size-4" /> : <UserPlus aria-hidden="true" className="size-4" />}
            {t(value)}
          </button>
        ))}
      </div>
      {mode === "existing" ? (
        <div className="grid gap-3">
          {current ? <CustomerLine customer={current} onClear={() => form.setValue("customerId", "")} /> : null}
          <div className="min-w-0">
            <FieldLabel htmlFor="wizard-customer-search">{t("search")}</FieldLabel>
            <Input id="wizard-customer-search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("searchPlaceholder")} dir="auto" autoComplete="off" aria-describedby="kit-customerId-error" data-customer-search="" />
            <FieldError id="kit-customerId-error" problem={problemOf(form.formState.errors, "customerId")} scope="admin.form.errors" />
          </div>
          {!folded && !current && base.recent.length > 0 ? (
            <div className="grid gap-2" data-customer-recent="">
              <p className="text-xs font-semibold text-muted-foreground">{t("recent")}</p>
              <ul className="grid gap-1.5 sm:grid-cols-2">
                {base.recent.flatMap((id) => base.customers.filter((customer) => customer.id === id)).map((customer) => (
                  <li key={customer.id}>
                    <button type="button" className="ops-pick" onClick={() => form.setValue("customerId", customer.id, { shouldValidate: true })} data-customer-hit={customer.id}>
                      <PersonAvatar seed={customer.avatarSeed} name={customer.name[locale]} size="sm" />
                      <span className="min-w-0 flex-1 truncate">
                        <bdi dir="auto">{customer.name[locale]}</bdi>
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        <bdi dir="auto">{customer.city[locale]}</bdi>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {folded ? (
            hits.length > 0 ? (
              <ul className="grid gap-1" aria-label={t("results")} data-customer-hits="">
                {hits.map((customer) => (
                  <li key={customer.id}>
                    <button
                      type="button"
                      className={cn("ops-pick", customer.id === chosen && "is-chosen")}
                      aria-pressed={customer.id === chosen}
                      onClick={() => {
                        form.setValue("customerId", customer.id, { shouldValidate: true })
                        form.setValue("travelerIds", [])
                        setQuery("")
                      }}
                      data-customer-hit={customer.id}
                    >
                      <PersonAvatar seed={customer.avatarSeed} name={customer.name[locale]} size="sm" />
                      <span className="min-w-0 flex-1 truncate">
                        <bdi dir="auto">{customer.name[locale]}</bdi>
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        <bdi dir="auto">{customer.city[locale]}</bdi>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[0.8125rem] text-muted-foreground" role="status" data-customer-none="">
                {t("none")}
              </p>
            )
          ) : null}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <KitText form={form} name="newName" label={t("name")} placeholder={t("namePlaceholder")} autoComplete="off" />
          <KitText form={form} name="newEmail" label={t("email")} placeholder="name@example.com" type="email" inputMode="email" ltr autoComplete="off" />
          <KitPhone form={form} name="newPhone" country="newPhoneCountry" label={t("phone")} countryLabel={t("phoneCountry")} placeholder="7700 900123" />
          <KitCountry form={form} name="newCountry" label={t("country")} placeholder={t("countryPlaceholder")} />
        </div>
      )}
    </div>
  )
}

function CustomerLine({ customer, onClear }: { customer: WizardBase["customers"][number]; onClear?: () => void }) {
  const t = useTranslations("adminWizard.customer")
  const locale = useLocale() as Locale
  return (
    <div className="ops-pick is-chosen" data-customer-chosen={customer.id}>
      <PersonAvatar seed={customer.avatarSeed} name={customer.name[locale]} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">
          <bdi dir="auto">{customer.name[locale]}</bdi>
        </span>
        <span className="block truncate text-xs text-muted-foreground">
          <bdi dir="auto">{customer.city[locale]}</bdi>
        </span>
      </span>
      {onClear ? (
        <Button type="button" size="sm" variant="ghost" onClick={onClear} data-customer-clear="">
          {t("change")}
        </Button>
      ) : null}
    </div>
  )
}

function TripStep({ form, base, dates, pending, editing }: { form: UseFormReturn<WizardValues>; base: WizardBase; dates: Dates; pending: boolean; editing: OpsBooking | null }) {
  const t = useTranslations("adminWizard.trip")
  const tStatus = useTranslations("adminWizard.dateStatus")
  const locale = useLocale() as Locale
  const f = useConsoleFormat()
  const tourId = useWatch({ control: form.control, name: "tourId" })
  const chosen = useWatch({ control: form.control, name: "departureId" })
  const seats = useWatch({ control: form.control, name: ["adults", "children", "infants"] }).reduce((sum, value) => sum + (value as number), 0)
  return (
    <div className="grid gap-4">
      {editing ? (
        <p className="text-sm font-medium">
          <bdi dir="auto">{base.tours.find((tour) => tour.id === tourId)?.title[locale]}</bdi>
        </p>
      ) : (
        <KitSelect
          form={form}
          name="tourId"
          label={t("tour")}
          placeholder={t("tourPlaceholder")}
          options={[...base.tours].sort((a, b) => a.title[locale].localeCompare(b.title[locale], locale)).map((tour) => ({ value: tour.id, label: tour.title[locale] }))}
        />
      )}
      {tourId ? (
        <fieldset className="grid gap-2" data-trip-dates="">
          <legend className="checkout-label">{t("date")}</legend>
          {pending ? (
            <Skeleton className="h-40 w-full" />
          ) : dates.length === 0 ? (
            <p className="text-[0.8125rem] text-muted-foreground">{t("noDates")}</p>
          ) : (
            <div className="ops-dates" role="radiogroup" aria-label={t("date")}>
              {dates.map((date) => {
                const own = editing?.booking.departureId === date.id
                const room = date.seatsLeft + (own ? seats : 0)
                const full = room < 1
                return (
                  <ChoiceCard key={date.id} name="departure" value={date.id} checked={chosen === date.id} disabled={full && !own} onSelect={() => form.setValue("departureId", date.id, { shouldValidate: true })}>
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span className="dt-num font-medium">{f.day(date.startDate, "medium")}</span>
                      <span className="dt-num text-sm font-semibold">
                        {date.salePriceCents !== null ? <del className="me-1.5 text-xs font-normal text-muted-foreground">{f.money(date.priceCents)}</del> : null}
                        {f.money(date.salePriceCents ?? date.priceCents)}
                      </span>
                    </span>
                    <span className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground" data-availability={date.seatsLeft}>
                      <span>{t("availability", { left: Math.max(0, date.seatsLeft), sold: date.sold, held: date.held, capacity: date.capacity })}</span>
                      <StatusChip tone={date.status === "guaranteed" ? "success" : date.status === "few_seats" ? "warning" : date.status === "sold_out" || date.status === "waitlist" ? "destructive" : "neutral"}>{tStatus(date.status as "available")}</StatusChip>
                      {own ? <span className="font-medium text-foreground">{t("current")}</span> : null}
                    </span>
                  </ChoiceCard>
                )
              })}
            </div>
          )}
          <FieldError id="kit-departureId-error" problem={problemOf(form.formState.errors, "departureId")} scope="admin.form.errors" />
        </fieldset>
      ) : null}
    </div>
  )
}

function TravelersStep({ form, tour, departure, saved, editing }: { form: UseFormReturn<WizardValues>; tour: WizardBase["tours"][number] | undefined; departure: Dates[number] | undefined; saved: { id: string; name: { en: string; fa: string }; kind: string }[]; editing: OpsBooking | null }) {
  const t = useTranslations("adminWizard.travelers")
  const locale = useLocale() as Locale
  const [adults, children, infants, singleRooms, named] = useWatch({ control: form.control, name: ["adults", "children", "infants", "singleRooms", "travelerIds"] })
  const own = editing && departure && editing.booking.departureId === departure.id ? editing.booking.adults + editing.booking.children + editing.booking.infants : 0
  const room = departure ? departure.seatsLeft + own : 16
  const seats = adults + children + infants
  const set = (name: "adults" | "children" | "infants" | "singleRooms", value: number) => form.setValue(name, value, { shouldValidate: form.formState.isSubmitted })
  const people = editing ? editing.travelers.map((traveler) => ({ id: traveler.id, name: traveler.name, kind: traveler.kind })) : saved
  return (
    <div className="grid gap-4">
      <div className="grid gap-1 rounded-control border p-3">
        <Stepper name="adults" label={t("adults")} value={adults} min={1} max={Math.max(1, room - children - infants)} onChange={(value) => set("adults", value)} lessLabel={t("less", { name: t("adults") })} moreLabel={t("more", { name: t("adults") })} limit={t("limit", { count: room })} />
        <Stepper name="children" label={t("children")} hint={t("childrenHint")} value={children} min={0} max={tour && tour.ageMin > 11 ? 0 : Math.max(0, room - adults - infants)} onChange={(value) => set("children", value)} lessLabel={t("less", { name: t("children") })} moreLabel={t("more", { name: t("children") })} />
        <Stepper name="infants" label={t("infants")} hint={t("infantsHint")} value={infants} min={0} max={tour && tour.ageMin > 1 ? 0 : Math.min(adults, Math.max(0, room - adults - children))} onChange={(value) => set("infants", value)} lessLabel={t("less", { name: t("infants") })} moreLabel={t("more", { name: t("infants") })} />
        <Stepper name="singleRooms" label={t("singles")} hint={t("singlesHint")} value={singleRooms} min={0} max={adults} onChange={(value) => set("singleRooms", value)} lessLabel={t("less", { name: t("singles") })} moreLabel={t("more", { name: t("singles") })} />
      </div>
      <FieldError id="kit-adults-error" problem={problemOf(form.formState.errors, "adults") ?? problemOf(form.formState.errors, "infants")} scope="admin.form.errors" />
      <fieldset className="grid gap-2" data-wizard-names="">
        <legend className="checkout-label">{t("names", { named: named.length, seats })}</legend>
        {people.length === 0 ? <p className="text-[0.8125rem] text-muted-foreground">{t("noSaved")}</p> : null}
        <Controller
          control={form.control}
          name="travelerIds"
          render={({ field }) => (
            <div className="grid gap-1.5 sm:grid-cols-2">
              {people.map((person) => {
                const on = field.value.includes(person.id)
                return (
                  <label key={person.id} className={cn("ops-filter-option rounded-control border px-3 py-2", on && "border-primary")}>
                    <Checkbox checked={on} disabled={!on && field.value.length >= seats} onCheckedChange={(checked) => field.onChange(checked ? [...field.value, person.id] : field.value.filter((id) => id !== person.id))} data-traveler-pick={person.id} />
                    <bdi dir="auto" className="min-w-0 flex-1 truncate">
                      {person.name[locale]}
                    </bdi>
                    <span className="text-xs text-muted-foreground">{t(`kind.${person.kind}` as "kind.adult")}</span>
                  </label>
                )
              })}
            </div>
          )}
        />
        <p className="text-xs text-muted-foreground">{t("namesLater")}</p>
      </fieldset>
    </div>
  )
}

function ExtrasStep({ form, base, tour }: { form: UseFormReturn<WizardValues>; base: WizardBase; tour: WizardBase["tours"][number] | undefined }) {
  const t = useTranslations("adminWizard.extras")
  const locale = useLocale() as Locale
  const f = useConsoleFormat()
  const offered = base.extras.filter((extra) => tour?.extraIds.includes(extra.id))
  if (!tour) return <p className="text-[0.8125rem] text-muted-foreground">{t("pickTour")}</p>
  return (
    <Controller
      control={form.control}
      name="extraIds"
      render={({ field }) => (
        <div className="grid gap-2 sm:grid-cols-2" data-wizard-extras="">
          {offered.map((extra) => {
            const on = field.value.includes(extra.id)
            return (
              <label key={extra.id} className={cn("ops-choice", on && "is-chosen")} data-extra={extra.id}>
                <Checkbox checked={on} onCheckedChange={(checked) => field.onChange(checked ? [...field.value, extra.id] : field.value.filter((id) => id !== extra.id))} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">
                    <bdi dir="auto">{extra.name[locale]}</bdi>
                  </span>
                  <span className="dt-num block text-xs text-muted-foreground">
                    {f.money(extra.priceCents)} {extra.unit === "per_person" ? t("perPerson") : t("perBooking")}
                  </span>
                </span>
              </label>
            )
          })}
          {offered.length === 0 ? <p className="text-[0.8125rem] text-muted-foreground">{t("none")}</p> : null}
        </div>
      )}
    />
  )
}

function PricingStep({ form, departure, editing }: { form: UseFormReturn<WizardValues>; departure: Dates[number] | undefined; editing: OpsBooking | null }) {
  const t = useTranslations("adminWizard.pricing")
  const f = useConsoleFormat()
  return (
    <div className="grid gap-4">
      <p className="text-[0.8125rem] text-muted-foreground">{t("note", { price: departure ? f.money(departure.salePriceCents ?? departure.priceCents) : "—" })}</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <KitText form={form} name="unitPrice" label={t("override")} hint={t("overrideHint")} optional={t("optional")} ltr inputMode="decimal" placeholder="2400.00" />
        <KitText form={form} name="discountPct" label={t("discount")} hint={t("discountHint")} optional={t("optional")} ltr inputMode="numeric" placeholder="10" />
        {editing ? (
          <div className="min-w-0">
            <FieldLabel>{t("coupon")}</FieldLabel>
            <p className="text-[0.8125rem] text-muted-foreground">{t("couponKept")}</p>
          </div>
        ) : (
          <KitText form={form} name="couponCode" label={t("coupon")} optional={t("optional")} ltr placeholder="WELCOME10" />
        )}
        <KitText form={form} name="adjustment" label={t("adjustment")} hint={t("adjustmentHint")} optional={t("optional")} ltr inputMode="decimal" placeholder="-50.00" />
      </div>
      <KitTextarea form={form} name="reason" label={t("reason")} hint={t("reasonHint")} placeholder={t("reasonPlaceholder")} rows={2} />
    </div>
  )
}

function PaymentStep({ form, base, schedule, editing }: { form: UseFormReturn<WizardValues>; base: WizardBase; schedule: ReturnType<typeof paymentSchedule> | null; editing: OpsBooking | null }) {
  const t = useTranslations("adminWizard.payment")
  const tm = useTranslations("adminBookings.actions.methods")
  const locale = useLocale() as Locale
  const f = useConsoleFormat()
  const pay = useWatch({ control: form.control, name: "pay" })
  const first = schedule?.[0]?.amountCents ?? 0
  const total = schedule?.reduce((sum, item) => sum + item.amountCents, 0) ?? 0
  const allAtOnce = schedule?.length === 1
  return (
    <div className="grid gap-4">
      {!editing ? (
        <fieldset className="grid gap-2" data-wizard-pay={pay}>
          <legend className="checkout-label">{t("what")}</legend>
          {(["deposit", "full", "link", "none"] as const).map((value) => (
            <ChoiceCard key={value} name="pay" value={value} checked={pay === value} disabled={value === "deposit" && allAtOnce} onSelect={() => form.setValue("pay", value)}>
              <span className="block text-sm font-medium">{t(`pay.${value}`, { amount: f.moneyExact(value === "full" ? total : first) })}</span>
              <span className="block text-xs text-muted-foreground">{value === "deposit" && allAtOnce ? t("allAtOnce") : t(`payHint.${value}`)}</span>
            </ChoiceCard>
          ))}
        </fieldset>
      ) : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {!editing && (pay === "deposit" || pay === "full") ? <KitSelect form={form} name="method" label={t("method")} placeholder={t("method")} options={RECORD_METHODS.map((value) => ({ value, label: tm(value) }))} /> : null}
        <KitSelect form={form} name="channel" label={t("channel")} placeholder={t("channel")} options={CHANNELS.map((value) => ({ value, label: t(`channels.${value}`) }))} />
        <KitSelect form={form} name="agentId" label={t("agent")} placeholder={t("agent")} options={[{ value: "none", label: t("noAgent") }, ...base.agents.map((agent) => ({ value: agent.id, label: agent.company[locale] }))]} />
        <KitSelect form={form} name="assigneeId" label={t("assignee")} placeholder={t("assignee")} options={base.staff.map((person) => ({ value: person.id, label: person.name[locale] }))} />
      </div>
    </div>
  )
}

function ReviewStep({ form, base, departure, quote: priced, preview, schedule, editing }: { form: UseFormReturn<WizardValues>; base: WizardBase; departure: Dates[number] | undefined; quote: Quote | null; preview: Awaited<ReturnType<typeof opsApi.previewEdit>> | null; schedule: ReturnType<typeof paymentSchedule> | null; editing: OpsBooking | null }) {
  const t = useTranslations("adminWizard.review")
  const f = useConsoleFormat()
  const values = useWatch({ control: form.control }) as WizardValues
  const lines = editing ? (preview?.lines ?? []) : (priced?.lines ?? [])
  const total = editing ? preview?.totalAfter : priced?.totalCents
  return (
    <div className="grid gap-4" data-wizard-review="">
      <Lines lines={lines} total={total ?? null} />
      {editing && preview ? (
        <p className="text-[0.8125rem]" data-review-outcome="">
          {preview.refundCents > 0 ? t("editRefund", { amount: f.moneyExact(preview.refundCents) }) : preview.totalAfter !== preview.totalBefore ? t("editChange", { before: f.moneyExact(preview.totalBefore), after: f.moneyExact(preview.totalAfter) }) : t("editSame")}
        </p>
      ) : null}
      {!editing && schedule ? (
        <ul className="grid gap-1 text-[0.8125rem]" data-review-schedule="">
          {schedule.map((item, index) => (
            <li key={index} className="flex justify-between gap-3">
              <span>{t(`part.${item.kind}`, { date: f.day(item.dueDate, "medium") })}</span>
              <span className="dt-num">{f.moneyExact(item.amountCents)}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {!editing ? <p className="text-[0.8125rem] text-muted-foreground" data-review-pay={values.pay}>{t(`outcome.${values.pay}`)}</p> : null}
      {departure ? null : <p className="kit-alert">{t("noDate")}</p>}
      {!editing ? <KitTextarea form={form} name="note" label={t("note")} hint={t("noteHint")} optional={t("optional")} placeholder={t("notePlaceholder")} rows={2} /> : null}
      <p className="sr-only">{base.today}</p>
    </div>
  )
}

function Lines({ lines, total }: { lines: Quote["lines"]; total: number | null }) {
  const t = useTranslations("adminWizard.summary")
  const f = useConsoleFormat()
  return (
    <dl className="ops-lines" data-summary-lines={lines.length}>
      {lines.map((line, index) => (
        <div key={index}>
          <dt>
            <bdi dir="auto">{line.label[f.locale]}</bdi>
            {line.quantity > 1 ? <span className="dt-num text-muted-foreground"> × {f.number(line.quantity)}</span> : null}
          </dt>
          <dd className={cn("dt-num", line.amountCents < 0 && "text-success-text")}>{line.amountCents < 0 ? `−${f.moneyExact(-line.amountCents)}` : f.moneyExact(line.amountCents)}</dd>
        </div>
      ))}
      <div className="ops-lines-total">
        <dt>{t("total")}</dt>
        <dd className="dt-num" data-summary-total={total ?? ""}>
          {total === null ? "—" : f.moneyExact(total)}
        </dd>
      </div>
    </dl>
  )
}

/**
 * The live summary (row 51): the wizard's choices and the site's own quote as they change. Beside the form on a wide screen; on a phone it
 * folds into one line with the total that opens it, so the steps keep the screen (LESSONS P7b, design).
 */
function Summary({ base, departure, quote: priced, preview, total, schedule, values, editing }: { base: WizardBase; departure: Dates[number] | undefined; quote: Quote | null; preview: Awaited<ReturnType<typeof opsApi.previewEdit>> | null; total: number | null; schedule: ReturnType<typeof paymentSchedule> | null; values: WizardValues; editing: OpsBooking | null }) {
  const t = useTranslations("adminWizard.summary")
  const locale = useLocale() as Locale
  const f = useConsoleFormat()
  const [open, setOpen] = useState(false)
  const customer = base.customers.find((item) => item.id === values.customerId)
  const tour = base.tours.find((item) => item.id === values.tourId)
  const seats = values.adults + values.children + values.infants
  return (
    <div className="ops-summary" data-wizard-summary="" data-open={open ? "" : undefined} aria-live="polite">
      <button type="button" className="ops-summary-toggle" aria-expanded={open} onClick={() => setOpen((value) => !value)} data-summary-toggle="">
        <span className="text-sm font-semibold">{t("title")}</span>
        <span className="dt-num text-sm font-semibold" data-summary-headline={total ?? ""}>
          {total === null ? "—" : f.moneyExact(total)}
        </span>
      </button>
      <div className="ops-summary-body">
        <dl className="ops-summary-facts">
          <div>
            <dt>{t("customer")}</dt>
            <dd>
              <bdi dir="auto">{values.customerMode === "new" ? values.newName || t("newCustomer") : (customer?.name[locale] ?? "—")}</bdi>
            </dd>
          </div>
          <div>
            <dt>{t("trip")}</dt>
            <dd>
              <bdi dir="auto">{tour?.title[locale] ?? "—"}</bdi>
            </dd>
          </div>
          <div>
            <dt>{t("date")}</dt>
            <dd className="dt-num">{departure ? f.day(departure.startDate, "medium") : "—"}</dd>
          </div>
          <div>
            <dt>{t("party")}</dt>
            <dd>{t("seats", { count: seats })}</dd>
          </div>
        </dl>
        <Lines lines={editing ? (preview?.lines ?? editing.booking.lines) : (priced?.lines ?? [])} total={total} />
        {editing && preview ? (
          <p className="text-xs text-muted-foreground" data-summary-paid={preview.paidCents}>
            {t("paidSoFar", { paid: f.moneyExact(preview.paidCents), due: f.moneyExact(preview.dueAfter) })}
          </p>
        ) : schedule ? (
          <p className="text-xs text-muted-foreground" data-summary-today={values.pay === "full" ? total : schedule[0]?.amountCents}>
            {values.pay === "link" || values.pay === "none" ? t("nothingToday") : t("today", { amount: f.moneyExact(values.pay === "full" ? (total ?? 0) : (schedule[0]?.amountCents ?? 0)) })}
          </p>
        ) : null}
        {values.reason.trim() ? (
          <p className="text-xs" data-summary-reason="">
            <Check aria-hidden="true" className="me-1 inline size-3.5 text-success-text" />
            <bdi dir="auto">{values.reason.trim()}</bdi>
          </p>
        ) : null}
      </div>
    </div>
  )
}
