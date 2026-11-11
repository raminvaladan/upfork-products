"use client"

import { ArrowDown, ArrowUp, ChevronDown, Copy, MapPin, Plus, Trash2, Wand2, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useMemo, useState } from "react"
import { Controller, useFieldArray, useWatch, type FieldPath } from "react-hook-form"

import { FieldLabel } from "@/components/site/checkout/fields"
import { RichTextField } from "@/components/forms/rich-text"
import { KarvanImage } from "@/components/media/karvan-image"
import type { MapStatus } from "@/components/maps/karvan-map"
import { RouteMap } from "@/components/site/tours/detail/route-map"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { hrefFor, routeById } from "@/config/routes"
import { catalogOpsApi, type BuilderBase } from "@/lib/api/catalog-ops"
import { useApiQuery } from "@/lib/api/hooks"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { TourDay } from "@/lib/site/tour-page"
import { cn } from "@/lib/utils"

import { ErrorLine, PairField, useProblem, type Form } from "./fields"
import { Sortable } from "./sortable"
import { dayKey, htmlOf, plainOf, type BuilderValues, type DayValues } from "./values"

const KarvanMap = dynamic(() => import("@/components/maps/karvan-map"), { ssr: false })
const MEALS = ["breakfast", "lunch", "dinner"] as const

const blankDay = (): DayValues => ({ key: dayKey(), title: { en: "", fa: "" }, html: { en: "", fa: "" }, stops: [], meals: ["breakfast"], stayId: "", activities: { en: "", fa: "" }, extraIds: [], photoId: "" })

/** The route preview's days, as the tour page draws them (the same `RouteMap`). */
const routeDays = (days: readonly DayValues[], locale: Locale): TourDay[] =>
  days.map((day, index) => ({ day: index + 1, title: day.title[locale] || day.title.en, body: "", stops: day.stops.map((stop) => ({ name: stop.name[locale] || stop.name.en, lat: stop.lat, lng: stop.lng })), meals: day.meals, stay: null, photoId: day.photoId, extraIds: day.extraIds }))

/** Step 3 (§10.7): day cards in their order, by pointer or keyboard; each day's words, stops, meals, night, activities, extras and picture. */
export function ItineraryStep({ form, base }: { form: Form; base: BuilderBase }) {
  const t = useTranslations("adminBuilder.itinerary")
  const locale = useLocale() as Locale
  const days = useFieldArray({ control: form.control, name: "days", keyName: "_key" })
  const values = useWatch({ control: form.control, name: "days" }) as DayValues[]
  const destinationIds = useWatch({ control: form.control, name: "destinationIds" }) as string[]
  const [open, setOpen] = useState<string | null>(values[0]?.key ?? null)
  const [active, setActive] = useState(1)
  const problem = useProblem(form, "days")
  const stops = useApiQuery(["catalog", "stops", destinationIds.join(",")], () => catalogOpsApi.stops(destinationIds), { enabled: destinationIds.length > 0, staleTime: Number.POSITIVE_INFINITY })
  const route = useMemo(() => routeDays(values, locale), [values, locale])
  const hasStops = route.some((day) => day.stops.length > 0)
  const move = (from: number, to: number) => {
    if (to < 0 || to >= values.length) return
    days.move(from, to)
  }
  const add = async (kind: "blank" | "arrival" | "free" | "travel" | "goodbye") => {
    const day = blankDay()
    if (kind !== "blank") {
      const { genericTourWords: words } = await import("@/lib/mock/content/tours/generated-words")
      const first = base.destinations.find((item) => item.id === destinationIds[0])
      const last = base.destinations.find((item) => item.id === destinationIds.at(-1))
      const place = kind === "goodbye" ? last : first
      const title = kind === "arrival" ? { en: `Arrive in ${first?.name.en ?? ""}`.trim(), fa: `رسیدن به ${first?.name.fa ?? ""}`.trim() } : kind === "goodbye" ? { en: `Goodbye to ${last?.name.en ?? ""}`.trim(), fa: `خداحافظی با ${last?.name.fa ?? ""}`.trim() } : kind === "free" ? words.freeDayTitle : words.travelDayTitle
      const body = kind === "arrival" ? words.arrivalBody : kind === "goodbye" ? words.departureBody : kind === "free" ? words.freeDayBody : words.travelDayBody
      Object.assign(day, { title: { ...title }, html: { en: htmlOf(body.en), fa: htmlOf(body.fa) }, stops: place ? [{ name: { ...place.name }, lat: place.coords.lat, lng: place.coords.lng }] : [], meals: kind === "goodbye" ? ["breakfast"] : kind === "arrival" ? ["dinner"] : ["breakfast"] })
    }
    days.append(day)
    setOpen(day.key)
  }
  const words = {
    instructions: t("dragHelp"),
    picked: (at: number) => t("picked", { day: formatNumber(locale, at) }),
    over: (at: number) => t("over", { day: formatNumber(locale, at) }),
    dropped: (at: number) => t("dropped", { day: formatNumber(locale, at) }),
    cancelled: t("cancelled"),
  }
  return (
    <div className="tb-itinerary" data-step-itinerary="">
      <div className="tb-route" data-builder-route={hasStops ? "drawn" : "empty"}>
        {hasStops ? (
          <RouteMap days={route} activeDay={active} onSelect={setActive} label={t("routeLabel", { count: formatNumber(locale, values.length) })} />
        ) : (
          <div className="tb-route-empty">
            <MapPin aria-hidden="true" className="size-5 text-muted-foreground" />
            <p className="text-[0.8125rem] text-muted-foreground">{t("routeEmpty")}</p>
          </div>
        )}
      </div>
      <div className="tb-days-head">
        <p className="text-[0.8125rem] text-muted-foreground">{t("lead", { count: values.length })}</p>
        <div className="flex flex-wrap gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button type="button" variant="outline" data-day-templates="" />}>
              <Wand2 aria-hidden="true" className="size-4" />
              {t("templates")}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {(["arrival", "travel", "free", "goodbye"] as const).map((kind) => (
                <DropdownMenuItem key={kind} onClick={() => void add(kind)} data-template={kind}>
                  {t(`template.${kind}`)}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button type="button" onClick={() => void add("blank")} disabled={values.length >= 16} data-add-day="">
            <Plus aria-hidden="true" className="size-4" />
            {t("addDay")}
          </Button>
        </div>
      </div>
      <ErrorLine id="tb-days-error" problem={problem} />
      {values.length === 0 ? (
        <div className="tb-empty" data-days-empty="">
          <p className="text-sm font-semibold">{t("emptyTitle")}</p>
          <p className="max-w-sm text-[0.8125rem] text-muted-foreground">{t("emptyBody")}</p>
        </div>
      ) : (
        <Sortable
          items={values.map((day) => ({ ...day, id: day.key }))}
          onMove={move}
          layout="list"
          label={t("daysLabel")}
          words={words}
          handleLabel={(_, at) => t("handle", { day: formatNumber(locale, at + 1) })}
          renderItem={(day, at, handle, state) => (
            <DayCard
              form={form}
              base={base}
              day={day}
              index={at}
              count={values.length}
              handle={handle}
              dragging={state.dragging}
              open={open === day.key}
              onToggle={() => setOpen(open === day.key ? null : day.key)}
              onMove={(to) => move(at, to)}
              onDuplicate={() => {
                const copy = { ...structuredClone(values[at] as DayValues), key: dayKey() }
                days.insert(at + 1, copy)
                setOpen(copy.key)
              }}
              onRemove={() => days.remove(at)}
              stops={(stops.data ?? []).flatMap((item) => item.stops)}
            />
          )}
        />
      )}
    </div>
  )
}

function DayCard({ form, base, day, index, count, handle, dragging, open, onToggle, onMove, onDuplicate, onRemove, stops }: { form: Form; base: BuilderBase; day: DayValues & { id: string }; index: number; count: number; handle: React.ReactNode; dragging: boolean; open: boolean; onToggle: () => void; onMove: (to: number) => void; onDuplicate: () => void; onRemove: () => void; stops: { id: string; name: { en: string; fa: string }; coords: { lat: number; lng: number } }[] }) {
  const t = useTranslations("adminBuilder.itinerary")
  const tm = useTranslations("tour.itinerary.meals")
  const locale = useLocale() as Locale
  const path = `days.${index}` as const
  const destinationIds = useWatch({ control: form.control, name: "destinationIds" }) as string[]
  const photos = useWatch({ control: form.control, name: "photos" }) as BuilderValues["photos"]
  const extras = useWatch({ control: form.control, name: "extras" }) as string[]
  const titleProblem = useProblem(form, `${path}.title.en`)
  const stays = base.stays.filter((stay) => destinationIds.includes(stay.destinationId))
  const offered = base.extras.filter((extra) => !extra.paused && (extra.type === "activity" || extra.type === "transfer") && (extra.destinationIds.length === 0 || extra.destinationIds.some((id) => destinationIds.includes(id))))
  const [pinning, setPinning] = useState(false)
  const stay = base.stays.find((item) => item.id === day.stayId)
  const bodyId = `tb-day-${day.key}`
  return (
    <article className={cn("tb-day", open && "is-open", dragging && "is-dragging", titleProblem && "has-problem")} data-day-card={index + 1} data-day-key={day.key}>
      <header className="tb-day-head">
        {handle}
        <button type="button" className="tb-day-toggle" onClick={onToggle} aria-expanded={open} aria-controls={bodyId} data-focus="toggle">
          <span className="tb-day-number">{t("day", { day: formatNumber(locale, index + 1) })}</span>
          <span className="min-w-0 flex-1 truncate font-medium" dir="auto">
            {day.title[locale] || day.title.en || t("untitled")}
          </span>
          <span className="tb-day-meta">
            {day.meals.length ? t("mealsShort", { count: day.meals.length }) : null}
            {stay ? <bdi dir="auto"> · {stay.name[locale]}</bdi> : null}
          </span>
          <ChevronDown aria-hidden="true" className="tb-day-chevron size-4" />
        </button>
        <div className="tb-day-tools">
          <button type="button" className="tb-icon" onClick={() => onMove(index - 1)} disabled={index === 0} aria-label={t("earlier", { day: formatNumber(locale, index + 1) })} data-focus="earlier" data-day-up="">
            <ArrowUp aria-hidden="true" className="size-4" />
          </button>
          <button type="button" className="tb-icon" onClick={() => onMove(index + 1)} disabled={index === count - 1} aria-label={t("later", { day: formatNumber(locale, index + 1) })} data-focus="later" data-day-down="">
            <ArrowDown aria-hidden="true" className="size-4" />
          </button>
          <button type="button" className="tb-icon" onClick={onDuplicate} disabled={count >= 16} aria-label={t("duplicate", { day: formatNumber(locale, index + 1) })} data-focus="duplicate" data-day-duplicate="">
            <Copy aria-hidden="true" className="size-4" />
          </button>
          <button type="button" className="tb-icon" onClick={onRemove} aria-label={t("remove", { day: formatNumber(locale, index + 1) })} data-focus="remove">
            <Trash2 aria-hidden="true" className="size-4" />
          </button>
        </div>
      </header>
      {titleProblem && !open ? <ErrorLine id={`${bodyId}-closed-error`} problem={titleProblem} /> : null}
      {open ? (
        <div id={bodyId} className="tb-day-body">
          <PairField form={form} name={`${path}.title`} label={t("title")} placeholder={{ en: t("titlePlaceholder"), fa: t("titlePlaceholderFa") }} />
          <div className="tb-pair-grid">
            {(locale === "fa" ? (["fa", "en"] as const) : (["en", "fa"] as const)).map((lang) => (
              <Controller
                key={lang}
                control={form.control}
                name={`${path}.html.${lang}` as FieldPath<BuilderValues>}
                render={({ field }) => (
                  <RichTextField id={`${bodyId}-${lang}`} label={t("description", { lang: t(`lang.${lang}`) })} value={(field.value as string) ?? ""} onChange={field.onChange} placeholder={t("descriptionPlaceholder")} dir={lang === "fa" ? "rtl" : "ltr"} lang={lang} hint={plainOf((field.value as string) ?? "") ? undefined : t("descriptionHint")} />
                )}
              />
            ))}
          </div>
          <fieldset className="min-w-0" data-day-stops="">
            <legend className="checkout-label">{t("stops")}</legend>
            <ul className="tb-stop-list">
              {day.stops.map((stop, at) => (
                <li key={`${stop.lat},${stop.lng},${at}`} className="tb-stop" data-stop={stop.name.en}>
                  <MapPin aria-hidden="true" className="size-3.5 shrink-0 text-primary-text" />
                  <bdi dir="auto" className="min-w-0 truncate">
                    {stop.name[locale] || stop.name.en}
                  </bdi>
                  <span className="text-xs text-muted-foreground" dir="ltr">
                    {`${stop.lat.toFixed(2)}, ${stop.lng.toFixed(2)}`}
                  </span>
                  <button type="button" className="tb-icon ms-auto" aria-label={t("removeStop", { name: stop.name[locale] || stop.name.en })} onClick={() => form.setValue(`${path}.stops`, day.stops.filter((_, item) => item !== at), { shouldDirty: true })}>
                    <X aria-hidden="true" className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
            <Button type="button" variant="outline" size="sm" onClick={() => setPinning(true)} data-add-stop="">
              <MapPin aria-hidden="true" className="size-4" />
              {t("addStop")}
            </Button>
          </fieldset>
          <fieldset className="min-w-0">
            <legend className="checkout-label">{t("meals")}</legend>
            <div className="tb-chips">
              {MEALS.map((meal) => {
                const on = day.meals.includes(meal)
                return (
                  <label key={meal} className={cn("tb-chip", on && "is-on")} data-meal={meal}>
                    <Checkbox checked={on} onCheckedChange={(value) => form.setValue(`${path}.meals`, value ? MEALS.filter((item) => item === meal || day.meals.includes(item)) : day.meals.filter((item) => item !== meal), { shouldDirty: true })} />
                    {tm(meal)}
                  </label>
                )
              })}
            </div>
          </fieldset>
          <div className="tb-two">
            <div className="min-w-0">
              <FieldLabel htmlFor={`${bodyId}-stay`}>{t("stay")}</FieldLabel>
              <Select value={day.stayId || "none"} onValueChange={(value) => form.setValue(`${path}.stayId`, value === "none" || value === null ? "" : String(value), { shouldDirty: true })} items={{ none: t("noStay"), ...Object.fromEntries(stays.map((item) => [item.id, item.name[locale]])) }}>
                <SelectTrigger id={`${bodyId}-stay`} className="w-full" data-day-stay="">
                  <SelectValue placeholder={t("noStay")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t("noStay")}</SelectItem>
                  {stays.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name[locale]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="checkout-hint">
                {stay ? (
                  <IntentLink href={hrefFor(routeById("admin.stays"), { query: { peek: stay.id } }) as never} className="font-medium text-primary-text underline-offset-2 hover:underline" data-stay-link={stay.id}>
                    {t("openStay", { name: stay.name[locale] })}
                  </IntentLink>
                ) : (
                  t(index === count - 1 ? "lastNight" : "stayHint")
                )}
              </p>
            </div>
            <div className="min-w-0">
              <FieldLabel>{t("image")}</FieldLabel>
              <div className="tb-day-photos" role="radiogroup" aria-label={t("image")}>
                {photos.slice(0, 10).map((photo) => (
                  <label key={photo.id} className={cn("tb-day-photo", (day.photoId || photos[0]?.id) === photo.id && "is-on")} data-day-photo={photo.id}>
                    <input type="radio" className="sr-only" name={`${bodyId}-photo`} checked={(day.photoId || photos[0]?.id) === photo.id} onChange={() => form.setValue(`${path}.photoId`, photo.id, { shouldDirty: true })} aria-label={t("imageAt", { at: formatNumber(locale, photos.indexOf(photo) + 1) })} />
                    <KarvanImage id={photo.id} alt="" sizes="4rem" ratio="1 / 1" focal={photo.focal[0] >= 0 ? photo.focal : undefined} />
                  </label>
                ))}
                {photos.length === 0 ? <p className="checkout-hint">{t("noPhotos")}</p> : null}
              </div>
            </div>
          </div>
          <PairField form={form} name={`${path}.activities`} label={t("activities")} hint={t("activitiesHint")} multiline rows={2} optional={t("optional")} />
          {offered.length ? (
            <fieldset className="min-w-0">
              <legend className="checkout-label">{t("extras")}</legend>
              <div className="tb-chips">
                {offered.map((extra) => {
                  const on = day.extraIds.includes(extra.id)
                  return (
                    <label key={extra.id} className={cn("tb-chip", on && "is-on")} data-day-extra={extra.id}>
                      <Checkbox
                        checked={on}
                        onCheckedChange={(value) => {
                          form.setValue(`${path}.extraIds`, value ? [...day.extraIds, extra.id] : day.extraIds.filter((item) => item !== extra.id), { shouldDirty: true })
                          if (value && !extras.includes(extra.id)) form.setValue("extras", [...extras, extra.id], { shouldDirty: true })
                        }}
                      />
                      <bdi dir="auto">{extra.name[locale]}</bdi>
                    </label>
                  )
                })}
              </div>
              <p className="checkout-hint">{t("extrasHint")}</p>
            </fieldset>
          ) : null}
        </div>
      ) : null}
      <PinPicker open={pinning} onClose={() => setPinning(false)} stops={stops} onPick={(stop) => form.setValue(`${path}.stops`, [...day.stops, stop], { shouldDirty: true })} />
    </article>
  )
}

/**
 * A stop for a day (§10.7: "stops with map pin picker"): one of the tour's real places, or a pin of the operator's own. The live map comes with
 * the dialog (on intent); its click drops the pin, and the latitude and longitude fields are the way that needs no map (a blocked tile server).
 */
function PinPicker({ open, onClose, stops, onPick }: { open: boolean; onClose: () => void; stops: { id: string; name: { en: string; fa: string }; coords: { lat: number; lng: number } }[]; onPick: (stop: DayValues["stops"][number]) => void }) {
  const t = useTranslations("adminBuilder.itinerary.pin")
  const m = useTranslations("tours.map")
  const locale = useLocale() as Locale
  const [name, setName] = useState({ en: "", fa: "" })
  const [lat, setLat] = useState("")
  const [lng, setLng] = useState("")
  const [status, setStatus] = useState<MapStatus>("loading")
  const latN = Number(lat)
  const lngN = Number(lng)
  const valid = name.en.trim().length > 0 && lat !== "" && lng !== "" && Number.isFinite(latN) && Number.isFinite(lngN) && Math.abs(latN) <= 90 && Math.abs(lngN) <= 180
  const center = stops[0]?.coords ?? { lat: 32, lng: 53 }
  const pick = (stop: DayValues["stops"][number]) => {
    onPick(stop)
    onClose()
  }
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-3xl" data-pin-picker="">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("body")}</DialogDescription>
        </DialogHeader>
        <div className="tb-pin">
          <div className="min-w-0">
            <p className="checkout-label">{t("places")}</p>
            {stops.length ? (
              <ul className="tb-pin-places">
                {stops.map((stop) => (
                  <li key={stop.id}>
                    <button type="button" className="tb-pin-place" onClick={() => pick({ name: { ...stop.name }, lat: stop.coords.lat, lng: stop.coords.lng })} data-pick-stop={stop.id}>
                      <MapPin aria-hidden="true" className="size-3.5 text-primary-text" />
                      <bdi dir="auto">{stop.name[locale]}</bdi>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="checkout-hint">{t("noPlaces")}</p>
            )}
          </div>
          <div className="min-w-0">
            <p className="checkout-label">{t("own")}</p>
            <div className="tb-pin-map" data-status={status}>
              {open ? (
                <KarvanMap
                  locale={locale}
                  bounds={[[center.lng - 3, center.lat - 2], [center.lng + 3, center.lat + 2]]}
                  labels={{ zoomIn: m("zoomIn"), zoomOut: m("zoomOut") }}
                  onStatus={setStatus}
                  onReady={(map) => {
                    const onClick = (event: { lngLat: { lat: number; lng: number } }) => {
                      setLat(event.lngLat.lat.toFixed(4))
                      setLng(event.lngLat.lng.toFixed(4))
                    }
                    map.on("click", onClick)
                    return () => map.off("click", onClick)
                  }}
                />
              ) : null}
              {status === "failed" ? <p className="tb-pin-failed" role="status">{t("mapFailed")}</p> : null}
            </div>
            <div className="tb-two mt-3">
              <div>
                <FieldLabel htmlFor="tb-pin-en">{t("nameEn")}</FieldLabel>
                <Input id="tb-pin-en" value={name.en} onChange={(event) => setName({ ...name, en: event.target.value })} dir="ltr" lang="en" placeholder="Old Town Square" />
              </div>
              <div>
                <FieldLabel htmlFor="tb-pin-fa">{t("nameFa")}</FieldLabel>
                <Input id="tb-pin-fa" value={name.fa} onChange={(event) => setName({ ...name, fa: event.target.value })} dir="rtl" lang="fa" placeholder="میدان شهر قدیم" />
              </div>
              <div>
                <FieldLabel htmlFor="tb-pin-lat">{t("lat")}</FieldLabel>
                <Input id="tb-pin-lat" value={lat} onChange={(event) => setLat(event.target.value)} dir="ltr" inputMode="decimal" placeholder="32.6546" data-pin-lat="" />
              </div>
              <div>
                <FieldLabel htmlFor="tb-pin-lng">{t("lng")}</FieldLabel>
                <Input id="tb-pin-lng" value={lng} onChange={(event) => setLng(event.target.value)} dir="ltr" inputMode="decimal" placeholder="51.6680" data-pin-lng="" />
              </div>
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>
            {t("cancel")}
          </Button>
          <Button type="button" disabled={!valid} onClick={() => pick({ name: { en: name.en.trim(), fa: name.fa.trim() || name.en.trim() }, lat: latN, lng: lngN })} data-pin-add="">
            {t("add")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
