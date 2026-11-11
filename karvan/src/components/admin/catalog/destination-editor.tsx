"use client"

import { ArrowDown, ArrowUp, ImagePlus, Star, Trash2 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useMemo, useState } from "react"
import { Controller, useForm, useWatch, type FieldErrors, type Resolver } from "react-hook-form"
import { toast } from "sonner"

import { useConsoleFormat } from "@/components/admin/dashboard/format"
import { PageHeader } from "@/components/admin/page-header"
import { ClimateChart } from "@/components/charts/climate-chart"
import { KarvanImage } from "@/components/media/karvan-image"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { hrefFor, routeById } from "@/config/routes"
import { catalogOpsApi, type DestinationEdit } from "@/lib/api/catalog-ops"
import { useApiMutation, useApiQuery } from "@/lib/api/hooks"
import { toLatinDigits } from "@/lib/digits"
import { bestMonthName, formatNumber, monthOrder } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { destinationPhotoId } from "@/lib/mock/photos"
import { DESTINATION_PHOTO_SLOTS } from "@/lib/schemas/vocabulary"
import { cn } from "@/lib/utils"

import { ChipGroup, ErrorLine, PairField, TextBox, type Form } from "./builder/fields"
import { useLibrary } from "./builder/step-media"
import type { BuilderValues } from "./builder/values"
import { CatalogNotFound, useCatalogProblem, useStaffId } from "./shared"

type Pair = { en: string; fa: string }
export type DestinationValues = {
  name: Pair
  tagline: Pair
  bestMonths: number[]
  currency: string
  language: Pair
  timezone: string
  cost: string
  hero: string
  gallery: string[]
  description: Pair
  visaNote: Pair
  moneyNote: Pair
  high: string[]
  low: string[]
  rain: string[]
  seoTitle: Pair
  seoDescription: Pair
}

const num = (text: string) => {
  const plain = toLatinDigits(String(text)).trim().replace("−", "-").replace("٫", ".")
  return /^-?\d+(\.\d)?$/.test(plain) ? Number(plain) : Number.NaN
}

const valuesOf = (data: DestinationEdit): DestinationValues => {
  const { destination, body } = data
  const slots = DESTINATION_PHOTO_SLOTS.map((slot) => destinationPhotoId(destination.slug, slot))
  return {
    name: { ...destination.name },
    tagline: { ...destination.tagline },
    bestMonths: [...destination.bestMonths],
    currency: destination.currency,
    language: { ...destination.language },
    timezone: destination.timezone,
    cost: String(destination.costPerDayUsd),
    hero: destination.photos?.hero ?? (slots[0] as string),
    gallery: destination.photos?.gallery ?? slots.slice(1),
    description: { ...(body?.description ?? { en: "", fa: "" }) },
    visaNote: { ...(body?.visaNote ?? { en: "", fa: "" }) },
    moneyNote: { ...(body?.moneyNote ?? { en: "", fa: "" }) },
    high: (body?.climate.high ?? Array(12).fill(0)).map(String),
    low: (body?.climate.low ?? Array(12).fill(0)).map(String),
    rain: (body?.climate.rainMm ?? Array(12).fill(0)).map(String),
    seoTitle: { ...(body?.seo?.title ?? destination.name) },
    seoDescription: { ...(body?.seo?.description ?? destination.tagline) },
  }
}

/** §10.8, row 55: one destination's editor. A malformed id is the server's 404; a well-formed one the book lacks gets the designed answer. */
export function DestinationEditorPage({ id }: { id: string }) {
  const t = useTranslations("adminCatalog.destination")
  const { data, status, refetch } = useApiQuery(["catalog", "destination", id], () => catalogOpsApi.destination(id))
  if (status === "pending")
    return (
      <div className="console-page" aria-hidden="true" data-destination-state="pending">
        <Skeleton className="h-16 w-1/2" />
        <div className="mt-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_20rem]">
          <Skeleton className="h-[40rem]" />
          <Skeleton className="h-80" />
        </div>
      </div>
    )
  if (status === "error")
    return (
      <div className="console-page">
        <div className="dt-state" role="alert" data-destination-state="error">
          <p className="text-sm font-semibold">{t("errorTitle")}</p>
          <p className="max-w-sm text-[0.8125rem] text-muted-foreground">{t("errorBody")}</p>
          <Button size="sm" variant="outline" onClick={() => void refetch()}>
            {t("retry")}
          </Button>
        </div>
      </div>
    )
  if (!data)
    return (
      <div className="console-page">
        <CatalogNotFound kind="destination" id={id} />
      </div>
    )
  return <Editor key={data.destination.id} data={data} />
}

function Editor({ data }: { data: DestinationEdit }) {
  const t = useTranslations("adminCatalog.destination")
  const tk = useTranslations("tour.know")
  const locale = useLocale() as Locale
  const f = useConsoleFormat()
  const staffId = useStaffId()
  const problem = useCatalogProblem()
  const initial = useMemo(() => valuesOf(data), [data])
  const resolver: Resolver<DestinationValues> = async (values) => {
    const errors: Record<string, unknown> = {}
    const fail = (path: string, code: string) => {
      const parts = path.split(".")
      let at = errors
      parts.forEach((part, index) => {
        if (index === parts.length - 1) at[part] = { type: code, message: code }
        else at = (at[part] ??= {}) as Record<string, unknown>
      })
    }
    if (values.name.en.trim().length < 2) fail("name.en", "required")
    if (values.name.fa.trim().length < 2) fail("name.fa", "required")
    if (values.bestMonths.length === 0) fail("bestMonths", "required")
    if (!/^[A-Z]{3}$/.test(values.currency.trim())) fail("currency", "currency")
    if (!Number.isFinite(num(values.cost)) || num(values.cost) < 60 || num(values.cost) > 900) fail("cost", "cost")
    for (let month = 0; month < 12; month += 1) {
      const high = num(values.high[month] ?? "")
      const low = num(values.low[month] ?? "")
      if (!Number.isFinite(high)) fail(`high.${month}`, "invalid")
      if (!Number.isFinite(low)) fail(`low.${month}`, "invalid")
      if (Number.isFinite(high) && Number.isFinite(low) && high < low) fail(`high.${month}`, "climate")
      if (!Number.isFinite(num(values.rain[month] ?? "")) || num(values.rain[month] ?? "") < 0) fail(`rain.${month}`, "invalid")
    }
    return Object.keys(errors).length ? { values: {}, errors: errors as FieldErrors<DestinationValues> } : { values, errors: {} }
  }
  const form = useForm<DestinationValues>({ defaultValues: initial, mode: "onTouched", resolver })
  const values = useWatch({ control: form.control }) as DestinationValues
  const save = useApiMutation((input: DestinationValues) =>
    catalogOpsApi.updateDestination(
      data.destination.id,
      {
        core: { name: input.name, tagline: input.tagline, bestMonths: [...input.bestMonths].sort((a, b) => a - b), currency: input.currency.trim().toUpperCase(), language: input.language, timezone: input.timezone.trim(), costPerDayUsd: Math.round(num(input.cost)), photos: { hero: input.hero, gallery: input.gallery } },
        body: {
          description: input.description,
          visaNote: input.visaNote,
          moneyNote: input.moneyNote,
          climate: { high: input.high.map(num), low: input.low.map(num), rainMm: input.rain.map(num) },
          seo: { title: input.seoTitle, description: input.seoDescription },
        },
      },
      staffId,
    ),
  )
  const climate = { high: values.high.map((value) => (Number.isFinite(num(value)) ? num(value) : 0)), low: values.low.map((value) => (Number.isFinite(num(value)) ? num(value) : 0)), rainMm: values.rain.map((value) => (Number.isFinite(num(value)) ? num(value) : 0)) }
  const formAsBuilder = form as unknown as Form
  return (
    <div className="console-page cat-destination" data-destination-editor={data.destination.id}>
      <PageHeader title={data.destination.name[locale]} description={t("description", { region: data.region?.[locale] ?? "", tours: f.number(data.tours.length) })} />
      <form
        className="cat-editor"
        noValidate
        onSubmit={form.handleSubmit(async (input) => {
          try {
            await save.mutateAsync(input)
            form.reset(input)
            toast.success(t("saved", { name: input.name[locale] }))
          } catch (error) {
            problem(error)
          }
        })}
      >
        <div className="cat-editor-main">
          <section className="tb-box" aria-labelledby="cat-dest-photos">
            <h2 id="cat-dest-photos" className="cat-panel-title">
              {t("photos")}
            </h2>
            <Photos form={form as never} slug={data.destination.slug} />
          </section>
          <section className="tb-box" aria-labelledby="cat-dest-facts">
            <h2 id="cat-dest-facts" className="cat-panel-title">
              {t("facts")}
            </h2>
            <PairField form={formAsBuilder} name="name" label={t("name")} />
            <PairField form={formAsBuilder} name="tagline" label={t("tagline")} counter={{ max: 90 }} />
            <PairField form={formAsBuilder} name="description" label={t("descriptionField")} multiline rows={4} />
            <div className="tb-three">
              <TextBox form={formAsBuilder} name="currency" label={t("currency")} ltr placeholder="EUR" hint={t("currencyHint")} />
              <TextBox form={formAsBuilder} name="timezone" label={t("timezone")} ltr placeholder="Europe/Rome" />
              <TextBox form={formAsBuilder} name="cost" label={t("cost")} ltr inputMode="numeric" suffix="USD" hint={t("costHint")} />
            </div>
            <PairField form={formAsBuilder} name="language" label={t("language")} />
          </section>
          <section className="tb-box" aria-labelledby="cat-dest-climate" data-climate-editor="">
            <h2 id="cat-dest-climate" className="cat-panel-title">
              {t("climate")}
            </h2>
            <p className="checkout-hint">{locale === "fa" ? t("climateJalali") : t("climateHint")}</p>
            <ChipGroup form={formAsBuilder} name="bestMonths" label={t("best")} options={monthOrder(locale).map((month) => ({ value: month, label: bestMonthName(locale, month) }))} hint={t("bestHint")} />
            <div className="cat-climate-scroll">
              <table className="cat-climate" data-climate-table="">
                <caption className="sr-only">{t("climateCaption", { name: values.name[locale] })}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t("measure")}</th>
                    {monthOrder(locale).map((month) => (
                      <th key={month} scope="col" data-climate-month={month}>
                        {bestMonthName(locale, month)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(["high", "low", "rain"] as const).map((row) => (
                    <tr key={row}>
                      <th scope="row">{t(`rows.${row}`)}</th>
                      {monthOrder(locale).map((month) => (
                        <td key={month}>
                          <Controller
                            control={form.control}
                            name={`${row}.${month - 1}` as `high.${number}`}
                            render={({ field, fieldState }) => (
                              <input
                                className={cn("cat-climate-input", fieldState.error && "is-wrong")}
                                value={field.value ?? ""}
                                onChange={(event) => field.onChange(event.target.value)}
                                onBlur={field.onBlur}
                                inputMode="decimal"
                                dir="ltr"
                                aria-label={t("cell", { measure: t(`rows.${row}`), month: bestMonthName(locale, month) })}
                                aria-invalid={fieldState.error ? true : undefined}
                                data-climate-cell={`${row}-${month}`}
                              />
                            )}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {form.formState.errors.high || form.formState.errors.low || form.formState.errors.rain ? <ErrorLine id="cat-climate-error" problem={{ code: "climate" }} /> : null}
            <div className="cat-climate-chart">
              <ClimateChart climate={climate} locale={locale} bestMonths={values.bestMonths} labels={{ title: tk("climateTitle", { place: values.name[locale] }), high: tk("high"), low: tk("low"), rain: tk("rain"), best: tk("bestMonths"), degrees: (value) => tk("degrees", { value }), rainValue: (value) => tk("rainValue", { value }) }} />
            </div>
          </section>
          <section className="tb-box" aria-labelledby="cat-dest-notes">
            <h2 id="cat-dest-notes" className="cat-panel-title">
              {t("notes")}
            </h2>
            <PairField form={formAsBuilder} name="visaNote" label={t("visa")} multiline rows={3} hint={t("visaHint")} />
            <PairField form={formAsBuilder} name="moneyNote" label={t("money")} multiline rows={3} />
          </section>
          <section className="tb-box" aria-labelledby="cat-dest-seo">
            <h2 id="cat-dest-seo" className="cat-panel-title">
              {t("seo")}
            </h2>
            <PairField form={formAsBuilder} name="seoTitle" label={t("seoTitle")} counter={{ max: 60 }} />
            <PairField form={formAsBuilder} name="seoDescription" label={t("seoDescription")} multiline rows={2} counter={{ max: 160, min: 70 }} />
          </section>
          <div className="cat-editor-foot">
            <p className="text-xs text-muted-foreground">{t("reach")}</p>
            <Button type="submit" disabled={save.isPending} data-destination-save="">
              {t("save")}
            </Button>
          </div>
        </div>
        <aside className="cat-editor-aside">
          <div className="cat-panel">
            <KarvanImage id={values.hero} alt="" sizes="20rem" ratio="4 / 3" className="rounded-control" />
            <p className="mt-2 font-semibold" dir="auto">
              {values.name[locale]}
            </p>
            <p className="text-[0.8125rem] text-muted-foreground" dir="auto">
              {values.tagline[locale]}
            </p>
          </div>
          <div className="cat-panel">
            <h2 className="cat-panel-title">{t("toursHere", { count: f.number(data.tours.length) })}</h2>
            <ul className="cat-list">
              {data.tours.map((tour) => (
                <li key={tour.id}>
                  <IntentLink href={hrefFor(routeById("admin.tours.detail"), { params: { id: tour.id } }) as never} className="cat-list-row" data-destination-tour={tour.id}>
                    {tour.photoId ? <KarvanImage id={tour.photoId} alt="" sizes="40px" ratio="1 / 1" className="cat-thumb" /> : null}
                    <bdi dir="auto" className="block min-w-0 flex-1 truncate text-[0.8125rem]">
                      {tour.title[locale]}
                    </bdi>
                  </IntentLink>
                </li>
              ))}
            </ul>
          </div>
          <div className="cat-panel">
            <h2 className="cat-panel-title">{t("staysHere", { count: f.number(data.stays.length) })}</h2>
            <ul className="cat-list">
              {data.stays.map((stay) => (
                <li key={stay.id}>
                  <IntentLink href={hrefFor(routeById("admin.stays"), { query: { peek: stay.id } }) as never} className="cat-list-row" data-destination-stay={stay.id}>
                    <bdi dir="auto" className="block min-w-0 flex-1 truncate text-[0.8125rem]">
                      {stay.name[locale]}
                    </bdi>
                    <span className="text-xs text-muted-foreground">{"★".repeat(stay.stars)}</span>
                  </IntentLink>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </form>
    </div>
  )
}

/** The hero and the gallery's order, from the site's photographs of this place and any other. */
function Photos({ form, slug }: { form: ReturnType<typeof useForm<DestinationValues>>; slug: string }) {
  const t = useTranslations("adminCatalog.destination")
  const locale = useLocale() as Locale
  const [hero, gallery] = useWatch({ control: form.control, name: ["hero", "gallery"] }) as [string, string[]]
  const [picking, setPicking] = useState(false)
  const library = useLibrary(picking)
  const set = (next: string[]) => form.setValue("gallery", next, { shouldDirty: true })
  const own = (library.data ?? []).filter((photo) => photo.id.startsWith(`dest-${slug}-`) || photo.category === "destinations")
  return (
    <div className="grid gap-3">
      <div className="cat-hero-pick">
        <KarvanImage id={hero} alt="" sizes="(min-width: 1024px) 28rem, 90vw" ratio="16 / 9" className="rounded-control" />
        <span className="tb-cover-badge">
          <Star aria-hidden="true" className="size-3" />
          {t("hero")}
        </span>
      </div>
      <ul className="tb-sort-grid" aria-label={t("gallery")}>
        {gallery.map((id, index) => (
          <li key={id} className="tb-sort-item">
            <div className="tb-tile" data-destination-photo={id}>
              <KarvanImage id={id} alt="" sizes="10rem" ratio="4 / 3" />
              <div className="tb-tile-bar">
                <button type="button" className="tb-icon" disabled={index === 0} onClick={() => set(gallery.map((item, at) => (at === index - 1 ? id : at === index ? (gallery[index - 1] as string) : item)))} aria-label={t("earlier", { at: formatNumber(locale, index + 1) })}>
                  <ArrowUp aria-hidden="true" className="size-4" />
                </button>
                <button type="button" className="tb-icon" disabled={index === gallery.length - 1} onClick={() => set(gallery.map((item, at) => (at === index + 1 ? id : at === index ? (gallery[index + 1] as string) : item)))} aria-label={t("later", { at: formatNumber(locale, index + 1) })}>
                  <ArrowDown aria-hidden="true" className="size-4" />
                </button>
                <button
                  type="button"
                  className="tb-icon"
                  onClick={() => {
                    form.setValue("gallery", [hero, ...gallery.filter((item) => item !== id)], { shouldDirty: true })
                    form.setValue("hero", id, { shouldDirty: true })
                  }}
                  aria-label={t("makeHero", { at: formatNumber(locale, index + 1) })}
                  data-make-hero={id}
                >
                  <Star aria-hidden="true" className="size-4" />
                </button>
                <button type="button" className="tb-icon ms-auto" onClick={() => set(gallery.filter((item) => item !== id))} aria-label={t("remove", { at: formatNumber(locale, index + 1) })}>
                  <Trash2 aria-hidden="true" className="size-4" />
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <Button type="button" variant="outline" onClick={() => setPicking(true)} className="justify-self-start" data-destination-add-photo="">
        <ImagePlus aria-hidden="true" className="size-4" />
        {t("addPhoto")}
      </Button>
      <Dialog open={picking} onOpenChange={setPicking}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{t("pickTitle")}</DialogTitle>
            <DialogDescription>{t("pickBody")}</DialogDescription>
          </DialogHeader>
          {library.data ? (
            <ul className="tb-picker-grid">
              {own.slice(0, 36).map((photo) => {
                const taken = photo.id === hero || gallery.includes(photo.id)
                return (
                  <li key={photo.id}>
                    <button type="button" className={cn("tb-pick", taken && "is-taken")} disabled={taken} onClick={() => { set([...gallery, photo.id]); setPicking(false) }} aria-label={photo.alt[locale]}>
                      <KarvanImage id={photo.id} alt="" sizes="10rem" ratio="4 / 3" />
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="tb-picker-grid" aria-hidden="true">
              {Array.from({ length: 9 }, (_, index) => (
                <Skeleton key={index} className="aspect-4/3" />
              ))}
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setPicking(false)}>
              {t("close")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

export type { BuilderValues }
