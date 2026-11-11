"use client"

import { Plus, Trash2 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useMemo, useState } from "react"
import { Controller, useFieldArray, useForm, useWatch, type FieldErrors, type Resolver } from "react-hook-form"
import { toast } from "sonner"

import { useConsoleFormat } from "@/components/admin/dashboard/format"
import { PageHeader } from "@/components/admin/page-header"
import { col } from "@/components/data-table/columns"
import { DataTable } from "@/components/data-table/data-table"
import type { ColumnSpec } from "@/components/data-table/types"
import { KarvanImage } from "@/components/media/karvan-image"
import { FieldLabel } from "@/components/site/checkout/fields"
import { DateField } from "@/components/site/checkout/date-field"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { catalogOpsApi, type ExtraRowView, type StayRowView } from "@/lib/api/catalog-ops"
import { useApiMutation, useApiQuery } from "@/lib/api/hooks"
import { addMonths, nowMs } from "@/lib/clock"
import { formatDay, formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { Extra } from "@/lib/schemas/catalog"
import { AMENITIES, EXTRA_TYPES, PAYMENT_TERMS, STAY_TYPES } from "@/lib/schemas/vocabulary"

import { ChipGroup, ErrorLine, PairField, TextBox, type Form } from "./builder/fields"
import { centsOf } from "./builder/values"
import { useCatalogProblem, useStaffId } from "./shared"

type Pair = { en: string; fa: string }
const money = (cents: number) => (cents / 100).toFixed(2).replace(/\.00$/, "")

function Themed({ id, label, value, onValue, options }: { id: string; label: string; value: string; onValue: (value: string) => void; options: readonly { value: string; label: string }[] }) {
  return (
    <div className="min-w-0">
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select value={value} onValueChange={(next) => next !== null && onValue(String(next))} items={Object.fromEntries(options.map((option) => [option.value, option.label]))}>
        <SelectTrigger id={id} className="w-full" data-select={id}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function setError(errors: Record<string, unknown>, path: string, code: string) {
  const parts = path.split(".")
  let at = errors
  parts.forEach((part, index) => {
    if (index === parts.length - 1) at[part] = { type: code, message: code }
    else at = (at[part] ??= {}) as Record<string, unknown>
  })
}

// ---- Extras -------------------------------------------------------------------------------------------------------------------------------

type ExtraValues = { type: Extra["type"]; name: Pair; description: Pair; price: string; unit: Extra["unit"]; destinationIds: string[]; paused: boolean; photoId: string }

/** §10.8: insurance, transfers and activities, with the rules the checkout charges: a price per traveler or per booking, where it's offered, on sale or not. */
export function ExtrasPage() {
  const t = useTranslations("adminCatalog.extras")
  const tt = useTranslations("checkout.extras.groups")
  const tu = useTranslations("account.trip.addons.units")
  const locale = useLocale() as Locale
  const f = useConsoleFormat()
  const { data, status, refetch, dataUpdatedAt, isFetching } = useApiQuery(["catalog", "extraRows"], () => catalogOpsApi.extraRows())
  const [creating, setCreating] = useState(false)
  const columns = useMemo<ColumnSpec<ExtraRowView>[]>(
    () => [
      col.text<ExtraRowView>("name", {
        header: t("name"),
        value: (row) => row.extra.name[locale],
        primary: true,
        pin: "start",
        size: 280,
        search: (row) => `${row.extra.name.en} ${row.extra.name.fa} ${row.extra.id}`,
        cell: (row) => (
          <span className="cat-name">
            <KarvanImage id={row.extra.photoId} alt="" sizes="48px" ratio="1 / 1" className="cat-thumb" />
            <bdi dir="auto" className="min-w-0 truncate font-medium">
              {row.extra.name[locale]}
            </bdi>
          </span>
        ),
      }),
      col.status<ExtraRowView>("type", { header: t("type"), value: (row) => row.extra.type, label: (value) => tt(value as "insurance"), tone: () => "neutral", facet: { label: (value) => tt(value as "insurance"), order: EXTRA_TYPES }, size: 140, card: true }),
      col.money<ExtraRowView>("price", { header: t("price"), value: (row) => row.extra.priceCents, size: 120, card: true }),
      col.status<ExtraRowView>("unit", { header: t("unit"), value: (row) => row.extra.unit, label: (value) => tu(value as "per_person"), tone: () => "lapis", facet: { label: (value) => tu(value as "per_person") }, size: 150 }),
      col.text<ExtraRowView>("where", { header: t("where"), value: (row) => (row.places.length ? row.places.map((name) => name.en).join(", ") : "*"), cell: (row) => <span className="text-[0.8125rem]">{row.places.length ? row.places.map((name) => name[locale]).join(locale === "fa" ? "، " : ", ") : t("anywhere")}</span>, size: 220 }),
      col.number<ExtraRowView>("tours", { header: t("tours"), value: (row) => row.tours, size: 100 }),
      col.number<ExtraRowView>("sold", { header: t("sold"), value: (row) => row.sold, size: 100 }),
      col.status<ExtraRowView>("state", { header: t("state"), value: (row) => (row.extra.paused ? "paused" : "on"), label: (value) => t(`states.${value}` as "states.on"), tone: (value) => (value === "paused" ? "warning" : "success"), facet: { label: (value) => t(`states.${value}` as "states.on") }, size: 120 }),
    ],
    [locale, t, tt, tu],
  )
  return (
    <div className="console-page" data-extras-page="">
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <Button onClick={() => setCreating(true)} data-new-extra="">
            <Plus aria-hidden="true" className="size-4" />
            {t("new")}
          </Button>
        }
        updatedAt={dataUpdatedAt || undefined}
        onRefresh={() => void refetch()}
        refreshing={isFetching}
      />
      <p className="cat-rule-note" data-extras-rule="">{t("rule")}</p>
      <DataTable<ExtraRowView>
        id="extras"
        label={t("title")}
        rows={data}
        status={status}
        onRetry={() => void refetch()}
        columns={columns}
        getRowId={(row) => row.extra.id}
        peek={(row) => <ExtraForm key={row.extra.id} extra={row.extra} />}
        peekTitle={(row) => row.extra.name[locale]}
        searchPlaceholder={t("search")}
        countLabel={(shown, total) => (shown === total ? t("count", { count: total }) : t("countOf", { shown, total }))}
        rowActions={() => []}
      />
      <Dialog open={creating} onOpenChange={setCreating}>
        <DialogContent className="sm:max-w-xl" data-extra-create="">
          <DialogHeader>
            <DialogTitle>{t("newTitle")}</DialogTitle>
            <DialogDescription>{t("newBody", { price: f.money(0) })}</DialogDescription>
          </DialogHeader>
          <ExtraForm extra={null} onDone={() => setCreating(false)} />
        </DialogContent>
      </Dialog>
    </div>
  )
}

function ExtraForm({ extra, onDone }: { extra: Extra | null; onDone?: () => void }) {
  const t = useTranslations("adminCatalog.extras")
  const tt = useTranslations("checkout.extras.groups")
  const tu = useTranslations("account.trip.addons.units")
  const locale = useLocale() as Locale
  const staffId = useStaffId()
  const problem = useCatalogProblem()
  const base = useApiQuery(["catalog", "builderBase"], () => catalogOpsApi.builderBase(), { staleTime: 60_000 })
  const initial: ExtraValues = extra
    ? { type: extra.type, name: { ...extra.name }, description: { ...extra.description }, price: money(extra.priceCents), unit: extra.unit, destinationIds: [...extra.destinationIds], paused: Boolean(extra.paused), photoId: extra.photoId }
    : { type: "activity", name: { en: "", fa: "" }, description: { en: "", fa: "" }, price: "", unit: "per_person", destinationIds: [], paused: false, photoId: "activity-1" }
  const resolver: Resolver<ExtraValues> = async (values) => {
    const errors: Record<string, unknown> = {}
    if (!values.name.en.trim()) setError(errors, "name.en", "required")
    if (!values.name.fa.trim()) setError(errors, "name.fa", "required")
    const cents = centsOf(values.price)
    if (!Number.isFinite(cents) || cents > 2_000_000) setError(errors, "price", "price")
    return Object.keys(errors).length ? { values: {}, errors: errors as FieldErrors<ExtraValues> } : { values, errors: {} }
  }
  const form = useForm<ExtraValues>({ defaultValues: initial, mode: "onTouched", resolver })
  const [type, unit, paused] = useWatch({ control: form.control, name: ["type", "unit", "paused"] })
  const save = useApiMutation((values: ExtraValues) => {
    const input = { type: values.type, name: values.name, description: { en: values.description.en.trim() || values.name.en, fa: values.description.fa.trim() || values.name.fa }, priceCents: centsOf(values.price), unit: values.unit, destinationIds: values.destinationIds, photoId: values.photoId, paused: values.paused }
    return extra ? catalogOpsApi.updateExtra(extra.id, input, staffId) : catalogOpsApi.createExtra(input, staffId)
  })
  const asForm = form as unknown as Form
  return (
    <form
      className="grid gap-4"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        try {
          await save.mutateAsync(values)
          form.reset(values)
          toast.success(t(extra ? "saved" : "created", { name: values.name[locale] }))
          onDone?.()
        } catch (error) {
          problem(error)
        }
      })}
      data-extra-form={extra?.id ?? "new"}
    >
      <div className="tb-two">
        <Themed id="ext-type" label={t("type")} value={type} onValue={(value) => form.setValue("type", value as Extra["type"], { shouldDirty: true })} options={EXTRA_TYPES.map((value) => ({ value, label: tt(value) }))} />
        <Themed id="ext-unit" label={t("unit")} value={unit} onValue={(value) => form.setValue("unit", value as Extra["unit"], { shouldDirty: true })} options={(["per_person", "per_booking"] as const).map((value) => ({ value, label: tu(value) }))} />
      </div>
      <PairField form={asForm} name="name" label={t("name")} />
      <PairField form={asForm} name="description" label={t("descriptionField")} multiline rows={2} />
      <TextBox form={asForm} name="price" label={t("price")} ltr inputMode="decimal" suffix="USD" hint={unit === "per_person" ? t("perPersonHint") : t("perBookingHint")} />
      {base.data ? <ChipGroup form={asForm} name="destinationIds" label={t("where")} options={base.data.destinations.map((item) => ({ value: item.id, label: item.name[locale] }))} hint={t("whereHint")} /> : null}
      <label className="kit-switch">
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">{t("onSale")}</span>
          <span className="block text-xs text-muted-foreground">{t("onSaleHint")}</span>
        </span>
        <Switch checked={!paused} onCheckedChange={(value) => form.setValue("paused", !value, { shouldDirty: true })} data-extra-on-sale="" />
      </label>
      <div className="flex justify-end">
        <Button type="submit" disabled={save.isPending} data-extra-save="">
          {extra ? t("save") : t("create")}
        </Button>
      </div>
    </form>
  )
}

// ---- Stays --------------------------------------------------------------------------------------------------------------------------------

type StayValues = {
  name: Pair
  type: string
  stars: string
  summary: Pair
  rooms: { id: string; name: Pair; sleeps: string; supplement: string }[]
  amenities: string[]
  photoIds: string[]
  contractFrom: string
  contractTo: string
  allotment: string
  releaseDays: string
  terms: string
}

/** §10.8: hotels, camps and riads with their photos, stars, room types and the contract; the itinerary's nights link here. */
export function StaysPage() {
  const t = useTranslations("adminCatalog.stays")
  const ty = useTranslations("tour.stays.types")
  const locale = useLocale() as Locale
  const f = useConsoleFormat()
  const { data, status, refetch, dataUpdatedAt, isFetching } = useApiQuery(["catalog", "stayRows"], () => catalogOpsApi.stayRows())
  const columns = useMemo<ColumnSpec<StayRowView>[]>(
    () => [
      col.text<StayRowView>("name", {
        header: t("name"),
        value: (row) => row.stay.name[locale],
        primary: true,
        pin: "start",
        size: 280,
        search: (row) => `${row.stay.name.en} ${row.stay.name.fa} ${row.destination.name.en} ${row.destination.name.fa}`,
        cell: (row) => (
          <span className="cat-name">
            <KarvanImage id={row.stay.photoIds[0] as string} alt="" sizes="48px" ratio="1 / 1" className="cat-thumb" />
            <span className="min-w-0">
              <bdi dir="auto" className="block truncate font-medium">
                {row.stay.name[locale]}
              </bdi>
              <bdi dir="auto" className="block truncate text-[0.75rem] text-muted-foreground">
                {row.destination.name[locale]}
              </bdi>
            </span>
          </span>
        ),
      }),
      col.status<StayRowView>("type", { header: t("type"), value: (row) => row.stay.type, label: (value) => ty(value as "hotel"), tone: () => "neutral", facet: { label: (value) => ty(value as "hotel"), order: STAY_TYPES }, size: 140, card: true }),
      col.custom<StayRowView>("stars", { header: t("stars"), value: (row) => row.stay.stars, cell: (row) => <span aria-label={t("starsLabel", { count: row.stay.stars })}>{"★".repeat(row.stay.stars)}</span>, size: 110, card: true }),
      col.number<StayRowView>("rooms", { header: t("rooms"), value: (row) => row.rooms, size: 100 }),
      col.money<StayRowView>("supplement", { header: t("supplement"), value: (row) => (Number.isFinite(row.fromSupplement) ? row.fromSupplement : 0), size: 140 }),
      col.date<StayRowView>("contractTo", { header: t("contractTo"), value: (row) => row.contract.to, size: 140 }),
      col.status<StayRowView>("terms", { header: t("terms"), value: (row) => row.contract.terms, label: (value) => t(`termsNames.${value}` as "termsNames.prepaid"), tone: () => "lapis", facet: { label: (value) => t(`termsNames.${value}` as "termsNames.prepaid"), order: PAYMENT_TERMS }, size: 150 }),
      col.number<StayRowView>("tours", { header: t("tours"), value: (row) => row.tours, size: 110 }),
    ],
    [locale, t, ty],
  )
  return (
    <div className="console-page" data-stays-page="">
      <PageHeader title={t("title")} description={t("description", { count: f.number(data?.length ?? 0) })} updatedAt={dataUpdatedAt || undefined} onRefresh={() => void refetch()} refreshing={isFetching} />
      <DataTable<StayRowView>
        id="stays"
        label={t("title")}
        rows={data}
        status={status}
        onRetry={() => void refetch()}
        columns={columns}
        getRowId={(row) => row.stay.id}
        peek={(row) => <StayForm key={row.stay.id} row={row} />}
        peekTitle={(row) => row.stay.name[locale]}
        searchPlaceholder={t("search")}
        countLabel={(shown, total) => (shown === total ? t("count", { count: total }) : t("countOf", { shown, total }))}
        rowActions={() => []}
      />
    </div>
  )
}

function StayForm({ row }: { row: StayRowView }) {
  const t = useTranslations("adminCatalog.stays")
  const ty = useTranslations("tour.stays.types")
  const ta = useTranslations("tour.stays.amenities")
  const locale = useLocale() as Locale
  const staffId = useStaffId()
  const problem = useCatalogProblem()
  const { stay, contract } = row
  const initial: StayValues = {
    name: { ...stay.name },
    type: stay.type,
    stars: String(stay.stars),
    summary: { ...stay.summary },
    rooms: stay.roomTypes.map((room) => ({ id: room.id, name: { ...room.name }, sleeps: String(room.sleeps), supplement: money(room.supplementCents) })),
    amenities: [...stay.amenities],
    photoIds: [...stay.photoIds],
    contractFrom: contract.from,
    contractTo: contract.to,
    allotment: String(contract.allotment),
    releaseDays: String(contract.releaseDays),
    terms: contract.terms,
  }
  const resolver: Resolver<StayValues> = async (values) => {
    const errors: Record<string, unknown> = {}
    if (!values.name.en.trim()) setError(errors, "name.en", "required")
    if (!values.name.fa.trim()) setError(errors, "name.fa", "required")
    values.rooms.forEach((room, index) => {
      if (!room.name.en.trim()) setError(errors, `rooms.${index}.name.en`, "required")
      if (!/^\d+$/.test(room.sleeps) || Number(room.sleeps) < 1 || Number(room.sleeps) > 6) setError(errors, `rooms.${index}.sleeps`, "sleeps")
      if (!Number.isFinite(centsOf(room.supplement))) setError(errors, `rooms.${index}.supplement`, "price")
    })
    if (values.rooms.length === 0) setError(errors, "rooms", "rooms")
    if (!values.contractTo || values.contractTo < values.contractFrom) setError(errors, "contractTo", "order")
    if (!/^\d+$/.test(values.allotment)) setError(errors, "allotment", "invalid")
    if (!/^\d+$/.test(values.releaseDays)) setError(errors, "releaseDays", "invalid")
    return Object.keys(errors).length ? { values: {}, errors: errors as FieldErrors<StayValues> } : { values, errors: {} }
  }
  const form = useForm<StayValues>({ defaultValues: initial, mode: "onTouched", resolver })
  const rooms = useFieldArray({ control: form.control, name: "rooms", keyName: "_key" })
  const [type, stars, terms] = useWatch({ control: form.control, name: ["type", "stars", "terms"] })
  const save = useApiMutation((values: StayValues) =>
    catalogOpsApi.updateStay(
      stay.id,
      {
        name: values.name,
        type: values.type as typeof stay.type,
        stars: Number(values.stars),
        summary: values.summary,
        roomTypes: values.rooms.map((room, index) => ({ id: room.id || `room-${index + 1}`, name: { en: room.name.en.trim(), fa: room.name.fa.trim() || room.name.en.trim() }, sleeps: Number(room.sleeps), supplementCents: centsOf(room.supplement) })),
        amenities: values.amenities as typeof stay.amenities,
        photoIds: values.photoIds,
        contract: { from: values.contractFrom, to: values.contractTo, allotment: Number(values.allotment), releaseDays: Number(values.releaseDays), terms: values.terms as (typeof PAYMENT_TERMS)[number] },
      },
      staffId,
    ),
  )
  const asForm = form as unknown as Form
  return (
    <form
      className="grid gap-4"
      noValidate
      onSubmit={form.handleSubmit(async (values) => {
        try {
          await save.mutateAsync(values)
          form.reset(values)
          toast.success(t("saved", { name: values.name[locale] }))
        } catch (error) {
          problem(error)
        }
      })}
      data-stay-form={stay.id}
    >
      <ul className="cat-stay-photos" aria-label={t("photos")}>
        {stay.photoIds.slice(0, 3).map((id) => (
          <li key={id}>
            <KarvanImage id={id} alt="" sizes="9rem" ratio="4 / 3" className="rounded-control" />
          </li>
        ))}
      </ul>
      <PairField form={asForm} name="name" label={t("name")} />
      <div className="tb-two">
        <Themed id={`sty-type-${stay.id}`} label={t("type")} value={type} onValue={(value) => form.setValue("type", value, { shouldDirty: true })} options={STAY_TYPES.map((value) => ({ value, label: ty(value) }))} />
        <Themed id={`sty-stars-${stay.id}`} label={t("stars")} value={stars} onValue={(value) => form.setValue("stars", value, { shouldDirty: true })} options={[2, 3, 4, 5].map((value) => ({ value: String(value), label: t("starsLabel", { count: value }) }))} />
      </div>
      <PairField form={asForm} name="summary" label={t("summary")} multiline rows={2} />
      <fieldset className="tb-box" data-room-types={rooms.fields.length}>
        <legend className="checkout-label">{t("roomTypes")}</legend>
        {rooms.fields.map((field, index) => (
          <div key={field._key} className="cat-room" data-room={index}>
            <PairField form={asForm} name={`rooms.${index}.name`} label={t("roomName", { at: formatNumber(locale, index + 1) })} />
            <div className="tb-row">
              <TextBox form={asForm} name={`rooms.${index}.sleeps`} label={t("sleeps")} ltr inputMode="numeric" />
              <TextBox form={asForm} name={`rooms.${index}.supplement`} label={t("roomSupplement")} ltr inputMode="decimal" suffix="USD" hint={t("roomSupplementHint")} />
              <button type="button" className="tb-icon self-end" onClick={() => rooms.remove(index)} aria-label={t("removeRoom", { at: formatNumber(locale, index + 1) })} disabled={rooms.fields.length === 1}>
                <Trash2 aria-hidden="true" className="size-4" />
              </button>
            </div>
          </div>
        ))}
        <ErrorLine id={`sty-rooms-${stay.id}`} problem={form.formState.errors.rooms?.message ? { code: form.formState.errors.rooms.message } : undefined} />
        <Button type="button" variant="outline" size="sm" onClick={() => rooms.append({ id: `room-${nowMs().toString(36)}`, name: { en: "", fa: "" }, sleeps: "2", supplement: "0" })} data-add-room="">
          <Plus aria-hidden="true" className="size-4" />
          {t("addRoom")}
        </Button>
      </fieldset>
      <ChipGroup form={asForm} name="amenities" label={t("amenities")} options={AMENITIES.map((value) => ({ value, label: ta(value) }))} />
      <fieldset className="tb-box" data-contract={contract.own ? "own" : "supplier"}>
        <legend className="checkout-label">{t("contract")}</legend>
        <p className="checkout-hint -mt-1">{contract.own ? t("contractOwn") : t("contractSupplier", { supplier: contract.supplier ?? "—" })}</p>
        <div className="tb-two">
          <ContractDate form={form} name="contractFrom" label={t("from")} />
          <ContractDate form={form} name="contractTo" label={t("to")} />
        </div>
        <div className="tb-three">
          <TextBox form={asForm} name="allotment" label={t("allotment")} hint={t("allotmentHint")} ltr inputMode="numeric" />
          <TextBox form={asForm} name="releaseDays" label={t("release")} hint={t("releaseHint")} ltr inputMode="numeric" />
          <Themed id={`sty-terms-${stay.id}`} label={t("terms")} value={terms} onValue={(value) => form.setValue("terms", value, { shouldDirty: true })} options={PAYMENT_TERMS.map((value) => ({ value, label: t(`termsNames.${value}`) }))} />
        </div>
        <p className="text-xs text-muted-foreground">{t("contractSpan", { from: formatDay(locale, form.getValues("contractFrom"), "medium"), to: formatDay(locale, form.getValues("contractTo"), "medium") })}</p>
      </fieldset>
      <div className="flex justify-end">
        <Button type="submit" disabled={save.isPending} data-stay-save="">
          {t("save")}
        </Button>
      </div>
    </form>
  )
}

function ContractDate({ form, name, label }: { form: ReturnType<typeof useForm<StayValues>>; name: "contractFrom" | "contractTo"; label: string }) {
  const t = useTranslations("adminBuilder")
  const today = form.getValues("contractFrom")
  return (
    <Controller
      control={form.control}
      name={name}
      render={({ field, fieldState }) => (
        <div className="min-w-0">
          <DateField id={`sty-${name}`} label={label} value={field.value || null} onValue={(value) => field.onChange(value ?? "")} placeholder={t("pickDay")} from={addMonths(today, -36)} to={addMonths(today, 60)} defaultDay={field.value || today} errorScope="admin.form.errors" />
          {fieldState.error ? <ErrorLine id={`sty-${name}-error`} problem={{ code: fieldState.error.message ?? "invalid" }} /> : null}
        </div>
      )}
    />
  )
}
