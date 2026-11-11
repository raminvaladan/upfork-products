"use client"

import { CircleCheck, CircleAlert, ExternalLink, Plus, Trash2, Wand2 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useMemo, useState } from "react"
import { Controller, useFieldArray, useWatch, type FieldPath } from "react-hook-form"

import { useConsoleFormat } from "@/components/admin/dashboard/format"
import { FieldLabel } from "@/components/site/checkout/fields"
import { DateField } from "@/components/site/checkout/date-field"
import { KarvanImage } from "@/components/media/karvan-image"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { hrefFor, routeById } from "@/config/routes"
import { catalogOpsApi, type BuilderBase, type CatalogTour } from "@/lib/api/catalog-ops"
import { useApiQuery } from "@/lib/api/hooks"
import { addMonths, nowMs } from "@/lib/clock"
import { CURRENCIES, formatMoney } from "@/lib/currency"
import { bestMonthName, formatNumber, monthOrder } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { resolvePhoto } from "@/lib/mock/photos"
import { paymentSchedule, quote, refundTiers, seatPrice, BALANCE_DUE_DAYS } from "@/lib/pricing"
import { tourHead, tourJsonLd } from "@/lib/seo/tour-json-ld"
import { cn } from "@/lib/utils"

import { ChipGroup, CountField, ErrorLine, PairField, TextBox, useProblem, type Form } from "./fields"
import { centsOf, checklist, plainOf, rulesFrom, slugify, STEP_IDS, type BuilderValues, type CheckItem, type StepId } from "./values"

const STYLES = ["adventure", "cultural", "beach", "honeymoon", "wildlife", "family", "wellness", "luxury"] as const
const LANGUAGES = ["en", "fa", "ar", "tr", "de", "fr", "es", "it", "ja", "zh"] as const
const WEEKDAYS = [6, 0, 1, 2, 3, 4, 5] as const

function ThemedSelect({ id, label, value, onValue, options }: { id: string; label: string; value: string; onValue: (value: string) => void; options: readonly { value: string; label: string }[] }) {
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

function SwitchRow({ form, name, label, hint }: { form: Form; name: FieldPath<BuilderValues>; label: string; hint?: string }) {
  return (
    <Controller
      control={form.control}
      name={name}
      render={({ field }) => (
        <label className="kit-switch" data-switch={name}>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium">{label}</span>
            {hint ? <span className="block text-xs text-muted-foreground">{hint}</span> : null}
          </span>
          <Switch checked={Boolean(field.value)} onCheckedChange={field.onChange} />
        </label>
      )}
    />
  )
}

// ---- 1. Basics -------------------------------------------------------------------------------------------------------------------------

export function BasicsStep({ form, base, slugEdited, onSlugEdited }: { form: Form; base: BuilderBase; slugEdited: boolean; onSlugEdited: () => void }) {
  const t = useTranslations("adminBuilder.basics")
  const tf = useTranslations("tours.filters")
  const tstyle = useTranslations("adminCatalog.styles")
  const locale = useLocale() as Locale
  const [group, level, stay, designer] = useWatch({ control: form.control, name: ["groupType", "activityLevel", "accommodation", "designerId"] })
  const regions = useMemo(() => {
    const byRegion = new Map<string, typeof base.destinations>()
    for (const item of base.destinations) byRegion.set(item.region, [...(byRegion.get(item.region) ?? []), item])
    return byRegion
  }, [base])
  const destinationIds = useWatch({ control: form.control, name: "destinationIds" }) as string[]
  const problem = useProblem(form, "destinationIds")
  const [regionOpen, setRegionOpen] = useState<string | null>(null)
  return (
    <div className="tb-fields" data-step-basics="">
      <PairField form={form} name="title" label={t("name")} placeholder={{ en: t("namePlaceholder"), fa: t("namePlaceholderFa") }} hint={t("nameHint")} />
      <TextBox form={form} name="slug" label={t("slug")} ltr hint={t("slugHint", { url: `/tours/${form.getValues("slug") || "…"}` })} onValue={onSlugEdited} placeholder="silk-road-in-autumn" />
      {!slugEdited ? (
        <button type="button" className="tb-link -mt-2" onClick={() => form.setValue("slug", slugify(form.getValues("title.en")), { shouldDirty: true, shouldValidate: true })} data-slug-from-name="">
          {t("slugFromName")}
        </button>
      ) : null}
      <PairField form={form} name="summary" label={t("summary")} multiline rows={2} counter={{ max: 200 }} placeholder={{ en: t("summaryPlaceholder"), fa: t("summaryPlaceholderFa") }} />
      <fieldset className="min-w-0" data-destinations="" aria-describedby={problem ? "tb-destinationIds-error" : undefined}>
        <legend className="checkout-label">{t("destinations")}</legend>
        <p className="checkout-hint -mt-1 mb-2">{t("destinationsHint")}</p>
        {destinationIds.length ? (
          <ol className="tb-chosen" aria-label={t("chosen")}>
            {destinationIds.map((id, index) => {
              const item = base.destinations.find((place) => place.id === id)
              return (
                <li key={id} className="tb-chip is-on" data-chosen-destination={id}>
                  <span className="tb-order">{formatNumber(locale, index + 1)}</span>
                  <bdi dir="auto">{item?.name[locale]}</bdi>
                  <button type="button" className="tb-chip-x" aria-label={t("removeDestination", { name: item?.name[locale] ?? id })} onClick={() => form.setValue("destinationIds", destinationIds.filter((other) => other !== id), { shouldDirty: true, shouldValidate: true })}>
                    ×
                  </button>
                </li>
              )
            })}
          </ol>
        ) : null}
        <div className="tb-regions">
          {[...regions].map(([region, places]) => (
            <div key={region} className="tb-region">
              <button type="button" className="tb-region-head" aria-expanded={regionOpen === region} onClick={() => setRegionOpen(regionOpen === region ? null : region)} data-region={region}>
                {base.regions.find((item) => item.id === region)?.name[locale] ?? region}
                <span className="text-xs text-muted-foreground">{formatNumber(locale, places.filter((place) => destinationIds.includes(place.id)).length || places.length)}</span>
              </button>
              {regionOpen === region ? (
                <div className="tb-chips p-2">
                  {places.map((place) => {
                    const on = destinationIds.includes(place.id)
                    return (
                      <label key={place.id} className={cn("tb-chip", on && "is-on")} data-destination={place.id}>
                        <input type="checkbox" className="sr-only" checked={on} onChange={() => form.setValue("destinationIds", on ? destinationIds.filter((id) => id !== place.id) : [...destinationIds, place.id], { shouldDirty: true, shouldValidate: true })} />
                        <bdi dir="auto">{place.name[locale]}</bdi>
                      </label>
                    )
                  })}
                </div>
              ) : null}
            </div>
          ))}
        </div>
        <ErrorLine id="tb-destinationIds-error" problem={problem} />
      </fieldset>
      <ChipGroup form={form} name="styles" label={t("styles")} options={STYLES.map((value) => ({ value, label: tstyle(value) }))} max={3} hint={t("stylesHint")} />
      <div className="tb-two">
        <ThemedSelect id="tb-group" label={t("group")} value={group as string} onValue={(value) => form.setValue("groupType", value, { shouldDirty: true })} options={["small_group", "private", "family"].map((value) => ({ value, label: tf(`groups.${value}` as "groups.private") }))} />
        <ThemedSelect id="tb-stay" label={t("accommodation")} value={stay as string} onValue={(value) => form.setValue("accommodation", value, { shouldDirty: true })} options={["comfort", "superior", "luxury"].map((value) => ({ value, label: t(`stays.${value}` as "stays.comfort") }))} />
      </div>
      <ChipGroup form={form} name="activityLevel" single label={t("level")} options={[1, 2, 3, 4, 5].map((value) => ({ value, label: tf(`levels.${value}` as "levels.1") }))} hint={t("levelHint", { level: formatNumber(locale, Number(level)) })} />
      <ChipGroup form={form} name="languages" label={t("languages")} options={LANGUAGES.map((code) => ({ value: code, label: new Intl.DisplayNames(locale, { type: "language" }).of(code) ?? code }))} />
      <PairField form={form} name="startCity" label={t("start")} placeholder={{ en: "Istanbul", fa: "استانبول" }} />
      <PairField form={form} name="endCity" label={t("end")} placeholder={{ en: "Cappadocia", fa: "کاپادوکیا" }} />
      <div className="tb-two">
        <CountField form={form} name="maxPerBooking" label={t("perBooking")} hint={t("perBookingHint")} min={1} max={12} />
        <CountField form={form} name="ageMin" label={t("age")} hint={t("ageHint")} min={0} max={18} />
      </div>
      <SwitchRow form={form} name="signature" label={t("signature")} hint={t("signatureHint")} />
      <div className="tb-two">
        <SwitchRow form={form} name="includesGuide" label={t("guide")} />
        <SwitchRow form={form} name="includesFlights" label={t("flights")} />
      </div>
      <ThemedSelect id="tb-designer" label={t("designer")} value={designer as string} onValue={(value) => form.setValue("designerId", value, { shouldDirty: true })} options={base.designers.map((item) => ({ value: item.id, label: item.name[locale] }))} />
      <PairField form={form} name="designerNote" label={t("note")} multiline rows={3} optional={t("optional")} />
    </div>
  )
}

// ---- 4. Pricing ------------------------------------------------------------------------------------------------------------------------

export function PricingStep({ form, base, source }: { form: Form; base: BuilderBase; source: CatalogTour | null }) {
  const t = useTranslations("adminBuilder.pricing")
  const tb = useTranslations("adminDepartures.band")
  const locale = useLocale() as Locale
  const f = useConsoleFormat()
  const values = useWatch({ control: form.control }) as BuilderValues
  const groups = useFieldArray({ control: form.control, name: "groups", keyName: "_key" })
  const seasons = useFieldArray({ control: form.control, name: "seasons", keyName: "_key" })
  const rules = rulesFrom(values)
  const cents = centsOf(values.base)
  const home = base.destinations.find((item) => item.id === values.destinationIds[0])
  const next = source?.departures[0] ?? null
  const sampleDate = next?.startDate ?? addMonths(base.today, 2)
  const sampleBand = next?.band ?? home?.bands[Number(sampleDate.slice(5, 7)) - 1] ?? "shoulder"
  const sample = rules && Number.isFinite(cents) ? (() => {
    const unit = seatPrice(cents, rules, sampleDate, sampleBand)
    const offered = rules.discountPct > 0 ? Math.round((unit * (100 - rules.discountPct)) / 100 / 1000) * 1000 : unit
    const priced = quote({ unitPriceCents: offered, singleSupplementCents: Number.isFinite(centsOf(values.single)) ? centsOf(values.single) : 0, adults: 2, children: 1, infants: 0, singleRooms: 0, extras: [], rules })
    return { unit, offered, priced, schedule: paymentSchedule(priced.totalCents, base.today, sampleDate, "deposit", rules.depositPct) }
  })() : null
  const preview = useApiQuery(["catalog", "repricePreview", source?.tour.id ?? "new", values.base, JSON.stringify(rules)], () => catalogOpsApi.repricePreview(source?.tour.id ?? null, cents, rules as never), { enabled: Boolean(source && rules && Number.isFinite(cents)), placeholderData: (previous) => previous })
  const changed = (preview.data ?? []).filter((item) => item.before !== item.after || item.saleBefore !== item.saleAfter)
  const months = monthOrder(locale)
  return (
    <div className="tb-fields" data-step-pricing="">
      <div className="tb-two">
        <TextBox form={form} name="base" label={t("base")} hint={t("baseHint")} inputMode="decimal" ltr suffix="USD" placeholder="2,400" />
        <TextBox form={form} name="single" label={t("single")} hint={t("singleHint")} inputMode="decimal" ltr suffix="USD" placeholder="420" />
      </div>
      <div className="tb-three">
        <TextBox form={form} name="childPct" label={t("child")} hint={t("childHint")} inputMode="numeric" ltr suffix="%" />
        <TextBox form={form} name="infantPct" label={t("infant")} hint={t("infantHint")} inputMode="numeric" ltr suffix="%" />
        <TextBox form={form} name="discountPct" label={t("discount")} hint={t("discountHint")} inputMode="numeric" ltr suffix="%" />
      </div>
      <fieldset className="tb-box" data-groups="">
        <legend className="checkout-label">{t("groups")}</legend>
        <p className="checkout-hint -mt-1">{t("groupsHint")}</p>
        {groups.fields.map((field, index) => (
          <div key={field._key} className="tb-row">
            <TextBox form={form} name={`groups.${index}.min`} label={t("groupMin")} inputMode="numeric" ltr />
            <TextBox form={form} name={`groups.${index}.pct`} label={t("groupPct")} inputMode="numeric" ltr suffix="%" />
            <button type="button" className="tb-icon self-end" aria-label={t("removeGroup")} onClick={() => groups.remove(index)}>
              <Trash2 aria-hidden="true" className="size-4" />
            </button>
          </div>
        ))}
        {groups.fields.length < 3 ? (
          <Button type="button" variant="outline" size="sm" onClick={() => groups.append({ min: groups.fields.length ? "10" : "6", pct: groups.fields.length ? "8" : "5" })} data-add-group="">
            <Plus aria-hidden="true" className="size-4" />
            {t("addGroup")}
          </Button>
        ) : null}
      </fieldset>
      <fieldset className="tb-box" data-bands="">
        <legend className="checkout-label">{t("bands")}</legend>
        <p className="checkout-hint -mt-1">{t("bandsHint", { place: home?.name[locale] ?? "…" })}</p>
        <div className="tb-three">
          {(["low", "shoulder", "high"] as const).map((band) => (
            <TextBox key={band} form={form} name={`bands.${band}`} label={tb(band)} inputMode="numeric" ltr suffix="%" />
          ))}
        </div>
        {home ? (
          <ol className="tb-months" aria-label={t("monthsLabel")}>
            {months.map((month) => {
              const band = home.bands[month - 1] ?? "shoulder"
              const runs = values.seasonMonths.includes(month)
              return (
                <li key={month} className={cn("tb-month", `is-${band}`, !runs && "is-off")} data-month={month} data-band={band}>
                  <span className="block text-[0.6875rem]">{bestMonthName(locale, month)}</span>
                  <span className="block text-[0.625rem]">{tb(band)}</span>
                </li>
              )
            })}
          </ol>
        ) : null}
      </fieldset>
      <fieldset className="tb-box" data-seasons="">
        <legend className="checkout-label">{t("seasons")}</legend>
        <p className="checkout-hint -mt-1">{t("seasonsHint")}</p>
        {seasons.fields.map((field, index) => (
          <div key={field._key} className="tb-row">
            <SeasonDate form={form} name={`seasons.${index}.from`} label={t("from")} base={base} />
            <SeasonDate form={form} name={`seasons.${index}.to`} label={t("to")} base={base} />
            <TextBox form={form} name={`seasons.${index}.pct`} label={t("share")} inputMode="numeric" ltr suffix="%" />
            <button type="button" className="tb-icon self-end" aria-label={t("removeSeason")} onClick={() => seasons.remove(index)}>
              <Trash2 aria-hidden="true" className="size-4" />
            </button>
          </div>
        ))}
        {seasons.fields.length < 8 ? (
          <Button type="button" variant="outline" size="sm" onClick={() => seasons.append({ id: `ssn-${seasons.fields.length + 1}-${nowMs().toString(36)}`, from: addMonths(base.today, 1), to: addMonths(base.today, 2), pct: "10" })} data-add-season="">
            <Plus aria-hidden="true" className="size-4" />
            {t("addSeason")}
          </Button>
        ) : null}
      </fieldset>
      <TextBox form={form} name="depositPct" label={t("deposit")} hint={t("depositHint", { days: formatNumber(locale, BALANCE_DUE_DAYS) })} inputMode="numeric" ltr suffix="%" className="max-w-xs" />
      <section className="tb-box" aria-labelledby="tb-sample-title" data-price-sample={sample?.priced.totalCents ?? ""}>
        <h4 id="tb-sample-title" className="text-sm font-semibold">
          {t("sampleTitle")}
        </h4>
        {sample ? (
          <>
            <p className="text-[0.8125rem] text-muted-foreground">{t("sampleBody", { date: f.day(sampleDate, "medium"), band: tb(sampleBand), seat: f.money(sample.offered) })}</p>
            <ul className="tb-lines" aria-live="polite">
              {sample.priced.lines.map((line, index) => (
                <li key={`${line.kind}-${index}`} className="flex justify-between gap-3 text-[0.8125rem]" data-line={line.kind}>
                  <span className="min-w-0" dir="auto">
                    {line.label[locale]}
                    {line.quantity > 1 ? ` × ${formatNumber(locale, line.quantity)}` : ""}
                  </span>
                  <span className="dt-num shrink-0">{f.money(line.amountCents)}</span>
                </li>
              ))}
              <li className="flex justify-between gap-3 border-t border-border pt-1.5 text-sm font-semibold" data-sample-total={sample.priced.totalCents}>
                <span>{t("total")}</span>
                <span className="dt-num">{f.money(sample.priced.totalCents)}</span>
              </li>
            </ul>
            <p className="text-xs text-muted-foreground">{t("sampleDeposit", { now: f.money(sample.schedule[0]?.amountCents ?? 0), parts: formatNumber(locale, sample.schedule.length) })}</p>
            <div className="tb-currencies" aria-label={t("currencies")} role="group">
              {CURRENCIES.map((currency) => (
                <span key={currency} className="tb-currency" data-currency={currency}>
                  <span className="text-[0.6875rem] text-muted-foreground">{currency}</span>
                  <span className="dt-num text-[0.8125rem] font-medium">{formatMoney(locale, sample.priced.totalCents, { currency })}</span>
                </span>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">{t("currenciesNote")}</p>
          </>
        ) : (
          <p className="text-[0.8125rem] text-muted-foreground">{t("sampleEmpty")}</p>
        )}
      </section>
      {source ? (
        <section className="tb-box" aria-labelledby="tb-reprice-title" data-reprice={changed.length}>
          <h4 id="tb-reprice-title" className="text-sm font-semibold">
            {t("repriceTitle")}
          </h4>
          <p className="text-[0.8125rem] text-muted-foreground">{changed.length ? t("repriceBody", { count: changed.length }) : t("repriceNone")}</p>
          {changed.length ? (
            <ul className="tb-reprice">
              {changed.slice(0, 6).map((item) => (
                <li key={item.id} className="flex justify-between gap-3 text-[0.8125rem]" data-reprice-date={item.startDate}>
                  <span>{f.day(item.startDate, "medium")}</span>
                  <span className="dt-num">
                    <del className="me-1.5 text-muted-foreground">{f.money(item.saleBefore ?? item.before)}</del>
                    {f.money(item.saleAfter ?? item.after)}
                  </span>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ) : null}
    </div>
  )
}

function SeasonDate({ form, name, label, base }: { form: Form; name: string; label: string; base: BuilderBase }) {
  const t = useTranslations("adminBuilder")
  const problem = useProblem(form, name)
  return (
    <Controller
      control={form.control}
      name={name as FieldPath<BuilderValues>}
      render={({ field }) => (
        <div className="min-w-0">
          <DateField id={`tb-${name.replaceAll(".", "-")}`} label={label} value={(field.value as string) || null} onValue={(value) => field.onChange(value ?? "")} placeholder={t("pickDay")} from={base.today} to={addMonths(base.today, 24)} defaultDay={base.today} errorScope="admin.form.errors" />
          <ErrorLine id={`tb-${name.replaceAll(".", "-")}-error`} problem={problem} />
        </div>
      )}
    />
  )
}

// ---- 5. Departures (P7b's planner, not a second one) ------------------------------------------------------------------------------------

export function DeparturesStep({ form, base, source, code }: { form: Form; base: BuilderBase; source: CatalogTour | null; code: number }) {
  const t = useTranslations("adminBuilder.departures")
  const tw = useTranslations("adminDepartures.create")
  const locale = useLocale() as Locale
  const f = useConsoleFormat()
  const [plan, seasonMonths, destinationIds] = useWatch({ control: form.control, name: ["plan", "seasonMonths", "destinationIds"] }) as [BuilderValues["plan"], number[], string[]]
  const capacity = useWatch({ control: form.control, name: "maxGroup" }) as number
  const input = plan.on && plan.weekdays.length && plan.from && plan.to && plan.to >= plan.from ? { tourId: source?.tour.id ?? "tr-new", rule: { weekdays: plan.weekdays, from: plan.from, to: plan.to, every: plan.every as 1 | 2 | 3 | 4 }, capacity, guideId: plan.guideId || null, priceCents: null, draft: { id: source?.tour.id ?? "tr-new", code, seasonMonths } } : null
  const planned = useApiQuery(["catalog", "planDates", JSON.stringify(input)], () => catalogOpsApi.planDates(input as never), { enabled: Boolean(input), placeholderData: (previous) => previous })
  const states = planned.data ?? []
  const made = states.filter((item) => item.state === "new")
  const guides = base.guides.filter((guide) => guide.destinationIds.some((id) => destinationIds.includes(id)))
  return (
    <div className="tb-fields" data-step-departures="">
      <ChipGroup form={form} name="seasonMonths" label={t("season")} options={monthOrder(locale).map((month) => ({ value: month, label: bestMonthName(locale, month) }))} hint={t("seasonHint")} />
      <div className="tb-two">
        <CountField form={form} name="maxGroup" label={t("capacity")} hint={t("capacityHint")} min={8} max={24} />
        <CountField form={form} name="minGroup" label={t("threshold")} hint={t("thresholdHint")} min={1} max={24} />
      </div>
      {source ? (
        <section className="tb-box" aria-labelledby="tb-existing-title" data-existing-dates={source.departures.length}>
          <h4 id="tb-existing-title" className="text-sm font-semibold">
            {t("existing", { count: source.departures.length })}
          </h4>
          {source.departures.length ? (
            <ul className="tb-dates">
              {source.departures.slice(0, 8).map((view) => (
                <li key={view.id}>
                  <IntentLink href={hrefFor(routeById("admin.departures.detail"), { params: { id: view.id } }) as never} className="tb-date" data-existing-date={view.id}>
                    <span>{f.day(view.startDate, "medium")}</span>
                    <span className="text-xs text-muted-foreground">{t("seats", { sold: formatNumber(locale, view.sold), capacity: formatNumber(locale, view.capacity) })}</span>
                    <span className="dt-num text-xs">{f.money(view.effectivePriceCents)}</span>
                  </IntentLink>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[0.8125rem] text-muted-foreground">{t("noneYet")}</p>
          )}
        </section>
      ) : null}
      <fieldset className="tb-box" data-plan="">
        <legend className="checkout-label">{t("add")}</legend>
        <SwitchRow form={form} name="plan.on" label={t("addOn")} hint={t("addHint")} />
        {plan.on ? (
          <>
            <ChipGroup form={form} name="plan.weekdays" label={tw("weekdays")} options={WEEKDAYS.map((day) => ({ value: day, label: new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-GB", { weekday: "long", timeZone: "UTC" }).format(new Date(Date.UTC(2026, 0, 4 + day))) }))} />
            <div className="tb-three">
              <SeasonDate form={form} name="plan.from" label={tw("from")} base={base} />
              <SeasonDate form={form} name="plan.to" label={tw("to")} base={base} />
              <ThemedSelectField form={form} name="plan.every" label={tw("every")} options={[1, 2, 3, 4].map((value) => ({ value: String(value), label: tw("everyN", { count: value }) }))} />
            </div>
            <ThemedSelectField form={form} name="plan.guideId" label={t("guide")} options={[{ value: "", label: t("guideAuto") }, ...guides.map((guide) => ({ value: guide.id, label: guide.name[locale] }))]} />
            <div className="tb-plan" aria-live="polite" data-plan-new={made.length}>
              <p className="text-sm font-medium">{t("planned", { made: formatNumber(locale, made.length), count: formatNumber(locale, states.length) })}</p>
              <ul className="tb-plan-list">
                {states.slice(0, 40).map((item) => (
                  <li key={item.date} className={cn("tb-plan-date", `is-${item.state}`)} data-plan-state={item.state} data-plan-date={item.date}>
                    <span>{f.day(item.date, "dayMonth")}</span>
                    <span className="sr-only">{tw(`state.${item.state}` as "state.new")}</span>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-muted-foreground">{t("planLegend")}</p>
            </div>
          </>
        ) : null}
      </fieldset>
    </div>
  )
}

function ThemedSelectField({ form, name, label, options }: { form: Form; name: string; label: string; options: readonly { value: string; label: string }[] }) {
  return (
    <Controller
      control={form.control}
      name={name as FieldPath<BuilderValues>}
      // An empty choice ("as the roster gives") is "auto" in the list: a themed select can't hold an empty value.
      render={({ field }) => <ThemedSelect id={`tb-${name.replaceAll(".", "-")}`} label={label} value={String(field.value ?? "") || "auto"} onValue={(value) => field.onChange(name === "plan.every" ? Number(value) : value === "auto" ? "" : value)} options={options.map((option) => ({ ...option, value: option.value || "auto" }))} />}
    />
  )
}

// ---- 6. Inclusions, Know-before-you-go, Policies -----------------------------------------------------------------------------------------

type Pair = { en: string; fa: string }

function PairList({ form, name, label, hint, templates, min }: { form: Form; name: "inclusions" | "exclusions" | "packing" | "customs"; label: string; hint?: string; templates: Pair[]; min: number }) {
  const t = useTranslations("adminBuilder.content")
  const locale = useLocale() as Locale
  const list = useFieldArray({ control: form.control, name, keyName: "_key" })
  const values = useWatch({ control: form.control, name }) as Pair[]
  const unused = templates.filter((item) => !values.some((value) => value.en === item.en))
  return (
    <fieldset className="tb-box" data-list={name} data-count={values.length}>
      <legend className="checkout-label">{label}</legend>
      {hint ? <p className="checkout-hint -mt-1">{hint}</p> : null}
      {list.fields.map((field, index) => (
        <div key={field._key} className="tb-row">
          <PairField form={form} name={`${name}.${index}`} label={t("item", { at: formatNumber(locale, index + 1) })} />
          <button type="button" className="tb-icon self-start mt-7" aria-label={t("removeItem", { at: formatNumber(locale, index + 1) })} onClick={() => list.remove(index)}>
            <Trash2 aria-hidden="true" className="size-4" />
          </button>
        </div>
      ))}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => list.append({ en: "", fa: "" })} data-add-item={name}>
          <Plus aria-hidden="true" className="size-4" />
          {t("addItem")}
        </Button>
      </div>
      {unused.length ? (
        <div className="tb-templates" data-templates={name}>
          <p className="text-xs font-medium text-muted-foreground">{t("fromTemplates")}</p>
          <div className="tb-chips">
            {unused.map((item) => (
              <button key={item.en} type="button" className="tb-chip" onClick={() => list.append({ ...item })} data-template-item="">
                <Plus aria-hidden="true" className="size-3.5" />
                <bdi dir="auto">{item[locale]}</bdi>
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {values.length < min ? <p className="checkout-hint">{t("atLeast", { count: formatNumber(locale, min) })}</p> : null}
    </fieldset>
  )
}

export function ContentStep({ form, base }: { form: Form; base: BuilderBase }) {
  const t = useTranslations("adminBuilder.content")
  const locale = useLocale() as Locale
  const words = useApiQuery(["catalog", "templates"], () => import("@/lib/mock/content/tours/generated-words").then((module) => module.genericTourWords), { staleTime: Number.POSITIVE_INFINITY })
  const [destinationIds, styles, free, flights, guide] = useWatch({ control: form.control, name: ["destinationIds", "styles", "freeCancellation", "includesFlights", "includesGuide"] }) as [string[], string[], boolean, boolean, boolean]
  const region = base.destinations.find((item) => item.id === destinationIds[0])?.region ?? "europe"
  const w = words.data
  const packingKey = styles.includes("adventure") ? "adventure" : styles.includes("beach") ? "beach" : "default"
  const fill = () => {
    if (!w) return
    const health = w.health[region as keyof typeof w.health] as Pair | undefined
    if (!form.getValues("health.en") && health) form.setValue("health", { ...health }, { shouldDirty: true })
    if (!form.getValues("connectivity.en")) form.setValue("connectivity", { ...w.connectivity }, { shouldDirty: true })
    if (form.getValues("packing").length === 0) form.setValue("packing", w.packing[packingKey].map((item) => ({ ...item })), { shouldDirty: true })
    if (form.getValues("customs").length === 0) form.setValue("customs", w.customs.map((item) => ({ ...item })), { shouldDirty: true })
  }
  const tiers = refundTiers(free)
  return (
    <div className="tb-fields" data-step-content="">
      <PairList form={form} name="inclusions" label={t("inclusions")} templates={w ? [...w.inclusions.base, ...(guide ? [w.inclusions.guide] : []), ...(flights ? [w.inclusions.flights] : [])] : []} min={3} />
      <PairList form={form} name="exclusions" label={t("exclusions")} templates={w ? w.exclusions : []} min={2} />
      <section className="tb-box" aria-labelledby="tb-know-title" data-know="">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 id="tb-know-title" className="text-sm font-semibold">
            {t("know")}
          </h4>
          <Button type="button" variant="outline" size="sm" onClick={fill} disabled={!w} data-fill-know="">
            <Wand2 aria-hidden="true" className="size-4" />
            {t("fillKnow")}
          </Button>
        </div>
        <p className="checkout-hint">{t("knowHint")}</p>
        <PairField form={form} name="health" label={t("health")} multiline rows={3} />
        <PairField form={form} name="connectivity" label={t("connectivity")} multiline rows={2} />
      </section>
      <PairList form={form} name="packing" label={t("packing")} templates={w ? w.packing[packingKey] : []} min={3} />
      <PairList form={form} name="customs" label={t("customs")} templates={w ? w.customs : []} min={2} />
      <fieldset className="tb-box" data-policy={free ? "flexible" : "standard"}>
        <legend className="checkout-label">{t("policy")}</legend>
        <div className="tb-policies" role="radiogroup" aria-label={t("policy")}>
          {(["flexible", "standard"] as const).map((policy) => {
            const on = (policy === "flexible") === free
            return (
              <label key={policy} className={cn("tb-policy", on && "is-on")} data-policy-option={policy}>
                <input type="radio" name="tb-policy" className="sr-only" checked={on} onChange={() => form.setValue("freeCancellation", policy === "flexible", { shouldDirty: true })} />
                <span className="text-sm font-semibold">{t(`policies.${policy}.title`)}</span>
                <span className="text-xs text-muted-foreground">{t(`policies.${policy}.body`)}</span>
              </label>
            )
          })}
        </div>
        <ul className="tb-tiers" aria-label={t("tiers")}>
          {tiers.map((tier) => (
            <li key={tier.fromDays} className="flex justify-between gap-3 text-[0.8125rem]" data-tier={tier.fromDays}>
              <span>{tier.toDays === null ? t("tierFrom", { days: formatNumber(locale, tier.fromDays) }) : t("tierBetween", { from: formatNumber(locale, tier.fromDays), to: formatNumber(locale, tier.toDays) })}</span>
              <span className="dt-num font-medium">{t("tierRefund", { pct: formatNumber(locale, tier.refundPct) })}</span>
            </li>
          ))}
        </ul>
        <SwitchRow form={form} name="instantConfirmation" label={t("instant")} hint={t("instantHint")} />
      </fieldset>
    </div>
  )
}

// ---- 7. SEO and sharing -----------------------------------------------------------------------------------------------------------------

export function SeoStep({ form, source }: { form: Form; source: CatalogTour | null }) {
  const t = useTranslations("adminBuilder.seo")
  const tour = useTranslations("tour.breadcrumb")
  const locale = useLocale() as Locale
  const values = useWatch({ control: form.control }) as BuilderValues
  const [lang, setLang] = useState<Locale>(locale)
  const title = (values.seoTitle[lang] || values.title[lang] || values.title.en).trim()
  const description = (values.seoDescription[lang] || values.summary[lang] || values.summary.en).trim()
  const cover = values.photos[0]?.id
  const coverSrc = cover ? resolvePhoto(cover).src : "/og-default.png"
  const head = tourHead({ title, description }, values.slug || "your-tour", lang, coverSrc)
  const departures = (source?.departures ?? []).map((view) => ({ id: view.id, start: view.startDate, end: view.endDate, price: view.priceCents, sale: view.salePriceCents, status: view.status, seats: Math.max(0, view.seatsLeft), capacity: view.capacity }))
  // The page's own builder: the breadcrumbs in the page's own words, read from the tour page's messages in the preview's language.
  const crumbs = lang === locale ? { home: tour("home"), tours: tour("tours") } : lang === "fa" ? { home: "خانه", tours: "تورها" } : { home: "Home", tours: "Tours" }
  const ld = tourJsonLd(
    {
      slug: values.slug || "your-tour",
      title: (values.title[lang] || values.title.en).trim(),
      summary: (values.summary[lang] || values.summary.en).trim(),
      coverSrc,
      styles: values.styles as never,
      departures,
      itinerary: values.days.map((day, index) => ({ day: index + 1, title: (day.title[lang] || day.title.en).trim() })),
      summaryReviews: { count: source?.card.reviewCount ?? 0, average: source?.card.rating ?? 0 },
    },
    lang,
    crumbs,
  )
  return (
    <div className="tb-fields" data-step-seo="">
      <PairField form={form} name="seoTitle" label={t("title")} counter={{ max: 60 }} hint={t("titleHint")} placeholder={{ en: values.title.en || t("titlePlaceholder"), fa: values.title.fa || t("titlePlaceholderFa") }} />
      <PairField form={form} name="seoDescription" label={t("description")} multiline rows={3} counter={{ max: 160, min: 70 }} hint={t("descriptionHint")} placeholder={{ en: values.summary.en, fa: values.summary.fa }} />
      <div className="tb-chips" role="radiogroup" aria-label={t("previewLanguage")}>
        {(["en", "fa"] as const).map((item) => (
          <button key={item} type="button" role="radio" aria-checked={lang === item} className={cn("tb-chip", lang === item && "is-on")} onClick={() => setLang(item)} data-seo-lang={item}>
            {t(`lang.${item}`)}
          </button>
        ))}
      </div>
      <section className="tb-box" aria-labelledby="tb-serp-title" data-serp-preview="">
        <h4 id="tb-serp-title" className="text-sm font-semibold">
          {t("search")}
        </h4>
        <div className="tb-serp" dir={lang === "fa" ? "rtl" : "ltr"} lang={lang}>
          <p className="tb-serp-url" dir="ltr">
            {head.url}
          </p>
          <p className="tb-serp-title" data-serp-title={head.documentTitle}>
            {head.documentTitle}
          </p>
          <p className="tb-serp-text" data-serp-description={head.description}>
            {head.description}
          </p>
        </div>
      </section>
      <section className="tb-box" aria-labelledby="tb-og-title" data-og-preview="">
        <h4 id="tb-og-title" className="text-sm font-semibold">
          {t("share")}
        </h4>
        <div className="tb-og" dir={lang === "fa" ? "rtl" : "ltr"} lang={lang}>
          {cover ? <KarvanImage id={cover} alt="" sizes="(min-width: 768px) 30rem, 90vw" ratio="1.91 / 1" focal={values.photos[0] && values.photos[0].focal[0] >= 0 ? values.photos[0].focal : undefined} /> : <div className="tb-og-blank" aria-hidden="true" />}
          <div className="tb-og-words">
            <p className="text-[0.6875rem] tracking-wide text-muted-foreground uppercase" dir="ltr">
              {new URL(head.url).host}
            </p>
            <p className="text-sm font-semibold" data-og-title="">
              {head.title}
            </p>
            <p className="line-clamp-2 text-[0.8125rem] text-muted-foreground">{head.description}</p>
          </div>
        </div>
        <p className="checkout-hint">{t("shareHint")}</p>
      </section>
      <section className="tb-box" aria-labelledby="tb-ld-title">
        <h4 id="tb-ld-title" className="text-sm font-semibold">
          {t("schema")}
        </h4>
        <p className="checkout-hint">{t("schemaHint")}</p>
        <pre className="tb-ld" dir="ltr" tabIndex={0} aria-label={t("schema")} data-ld-preview="">
          {JSON.stringify(ld, null, 2)}
        </pre>
      </section>
    </div>
  )
}

// ---- 8. Review and publish --------------------------------------------------------------------------------------------------------------

export function ReviewStep({ form, base, items, onOpen, onPreview, previewing }: { form: Form; base: BuilderBase; items: CheckItem[]; onOpen: (step: StepId) => void; onPreview: () => void; previewing: boolean }) {
  const t = useTranslations("adminBuilder.review")
  const ts = useTranslations("adminBuilder.steps")
  const locale = useLocale() as Locale
  const publish = useWatch({ control: form.control, name: "publish" })
  const missing = items.filter((item) => !item.ok)
  const blocking = missing.filter((item) => item.required)
  return (
    <div className="tb-fields" data-step-review="">
      <section className="tb-box" aria-labelledby="tb-check-title" data-checklist={missing.length} data-blocking={blocking.length}>
        <h4 id="tb-check-title" className="text-sm font-semibold">
          {missing.length ? t("missing", { count: missing.length }) : t("complete")}
        </h4>
        <ul className="tb-check">
          {items.map((item) => (
            <li key={item.id} className={cn("tb-check-item", item.ok ? "is-ok" : item.required ? "is-blocking" : "is-advice")} data-check={item.id} data-check-ok={item.ok ? "" : undefined}>
              {item.ok ? <CircleCheck aria-hidden="true" className="size-4 shrink-0 text-success-text" /> : <CircleAlert aria-hidden="true" className={cn("size-4 shrink-0", item.required ? "text-destructive-text" : "text-warning-text")} />}
              <span className="min-w-0 flex-1">
                <span className="block text-[0.8125rem] font-medium">{t(`items.${item.id}.${item.ok ? "ok" : "missing"}` as "items.names.ok", { count: item.count ?? 0 } as never)}</span>
                {!item.ok ? <span className="block text-xs text-muted-foreground">{item.required ? t("required") : t("advised")}</span> : null}
              </span>
              {!item.ok ? (
                <Button type="button" variant="outline" size="sm" onClick={() => onOpen(item.step)} data-open-step={item.step}>
                  {t("open", { step: ts(item.step), at: formatNumber(locale, STEP_IDS.indexOf(item.step) + 1) })}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
      <section className="tb-box" aria-labelledby="tb-preview-title">
        <h4 id="tb-preview-title" className="text-sm font-semibold">
          {t("previewTitle")}
        </h4>
        <p className="text-[0.8125rem] text-muted-foreground">{t("previewBody")}</p>
        <Button type="button" variant="outline" onClick={onPreview} disabled={previewing} data-preview-tab="">
          <ExternalLink aria-hidden="true" className="size-4" />
          {t("preview")}
        </Button>
      </section>
      <fieldset className="tb-box" data-publish={publish}>
        <legend className="checkout-label">{t("when")}</legend>
        <div className="tb-policies" role="radiogroup" aria-label={t("when")}>
          {(["publish", "schedule", "draft"] as const).map((choice) => {
            const off = choice !== "draft" && blocking.length > 0
            return (
              <label key={choice} className={cn("tb-policy", publish === choice && "is-on", off && "is-off")} data-publish-option={choice}>
                <input type="radio" name="tb-publish" className="sr-only" checked={publish === choice} disabled={off} onChange={() => form.setValue("publish", choice, { shouldDirty: true })} />
                <span className="text-sm font-semibold">{t(`choices.${choice}.title`)}</span>
                <span className="text-xs text-muted-foreground">{off ? t("blocked", { count: blocking.length }) : t(`choices.${choice}.body`)}</span>
              </label>
            )
          })}
        </div>
        {publish === "schedule" ? (
          <div className="tb-two">
            <SeasonDate form={form} name="publishDay" label={t("day")} base={base} />
            <TextBox form={form} name="publishTime" label={t("time")} hint={t("timeHint")} ltr inputMode="numeric" placeholder="09:00" />
          </div>
        ) : null}
      </fieldset>
    </div>
  )
}

export { checklist, plainOf }
