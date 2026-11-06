"use client"

import { BedDouble, CalendarPlus, Check, MapPin, Utensils } from "lucide-react"
import { useTranslations } from "next-intl"
import { useState } from "react"

import { Bone } from "@/components/account/parts"
import { RouteStill } from "@/components/site/tours/detail/route-still"
import { siteConfig } from "@/config/site"
import { addDays, nowInstant } from "@/lib/clock"
import { formatDay, formatNumber } from "@/lib/format"
import { formatList } from "@/lib/i18n/format"
import { buildIcs, saveFile } from "@/lib/site/booking-docs"

import type { TripTabProps } from "./tab-props"

/** A day as a whole-day calendar event of its own: its UID is the reference and the day, so importing it twice updates one event (`buildIcs`). */
function DayCalendar({ reference, title, description, location, day, label, saved }: { reference: string; title: string; description: string; location: string; day: string; label: string; saved: string }) {
  const [done, setDone] = useState(false)
  return (
    <button
      type="button"
      className="filter-chip shrink-0 gap-1.5"
      data-day-calendar={day}
      onClick={() => {
        const url = `${window.location.origin}${document.documentElement.lang.startsWith("fa") ? "/fa" : ""}/account/trips/${reference}`
        saveFile(buildIcs({ ref: reference, uid: `${reference}-${day}`, title, description, location, start: day, end: day, url, stamp: nowInstant() }), `${siteConfig.name.en.toLowerCase()}-${reference}-${day}.ics`, "text/calendar;charset=utf-8")
        setDone(true)
      }}
    >
      {done ? <Check aria-hidden="true" className="size-4" /> : <CalendarPlus aria-hidden="true" className="size-4" />}
      {done ? saved : label}
    </button>
  )
}

/** §9.3's Itinerary: the days on the trip's own dates, each to a calendar; the route; where you meet; where you sleep; what to pack. */
export default function ItineraryTab({ trip, resource, resourceFailed, locale }: TripTabProps) {
  const t = useTranslations("account.trip.itinerary")
  if (resourceFailed) return <p className="account-card text-sm text-muted-foreground" role="alert">{t("failed")}</p>
  if (!resource) {
    return (
      <div className="account-tab-wait" aria-busy="true">
        <Bone className="h-40 rounded-card" />
        <Bone className="h-40 rounded-card" />
      </div>
    )
  }
  const { booking } = trip
  const first = resource.itinerary[0]?.stops[0]
  const meals = (list: readonly string[]) => (list.length ? formatList(locale, list.map((meal) => t(`meals.${meal as "breakfast" | "lunch" | "dinner"}`))) : t("meals.none"))
  return (
    <div className="account-itinerary" data-itinerary={resource.itinerary.length}>
      <ol className="account-days" aria-label={t("daysLabel")}>
        {resource.itinerary.map((day) => {
          const date = addDays(booking.startDate, day.day - 1)
          return (
            <li key={day.day} className="account-day" data-day={day.day}>
              <span className="account-day-dot" aria-hidden="true">
                {formatNumber(locale, day.day)}
              </span>
              <div className="account-card account-day-card">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-primary-text">{t("dayOf", { day: formatNumber(locale, day.day), date: formatDay(locale, date, "weekday") })}</p>
                    <h3 className="type-h4 mt-0.5">{day.title}</h3>
                  </div>
                  <DayCalendar reference={booking.id} title={t("eventTitle", { day: formatNumber(locale, day.day), title: day.title })} description={day.body} location={day.stops.map((stop) => stop.name).join(", ")} day={date} label={t("calendar")} saved={t("calendarSaved")} />
                </div>
                <p className="mt-2 text-[0.875rem] leading-relaxed text-muted-foreground">{day.body}</p>
                <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[0.8125rem]">
                  <div className="flex items-center gap-1.5">
                    <dt>
                      <MapPin aria-hidden="true" className="size-4 text-muted-foreground" />
                      <span className="sr-only">{t("stops")}</span>
                    </dt>
                    <dd>{formatList(locale, day.stops.map((stop) => stop.name))}</dd>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <dt>
                      <Utensils aria-hidden="true" className="size-4 text-muted-foreground" />
                      <span className="sr-only">{t("mealsLabel")}</span>
                    </dt>
                    <dd>{meals(day.meals)}</dd>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <dt>
                      <BedDouble aria-hidden="true" className="size-4 text-muted-foreground" />
                      <span className="sr-only">{t("overnight")}</span>
                    </dt>
                    <dd>{day.stay ?? t("noStay")}</dd>
                  </div>
                </dl>
              </div>
            </li>
          )
        })}
      </ol>
      <aside className="account-itinerary-side">
        <section className="account-card overflow-hidden p-0!" aria-label={t("mapLabel")}>
          <div className="route-map" data-status="still">
            <RouteStill stops={resource.itinerary.flatMap((day) => day.stops)} days={resource.itinerary.map((day) => ({ day: day.day, stop: day.stops[0] }))} inView label={t("mapLabel")} />
          </div>
        </section>
        <section className="account-card" aria-labelledby="meet-title" data-meeting-point="">
          <h3 id="meet-title" className="text-[0.9375rem] font-semibold">
            {t("meetTitle")}
          </h3>
          <p className="mt-1 text-[0.875rem]">{first ? t("meetPlace", { place: first.name, city: resource.startCity }) : resource.startCity}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t("meetNote", { date: formatDay(locale, booking.startDate, "long") })}</p>
        </section>
        <section className="account-card" aria-labelledby="stays-title" data-stays={resource.stays.length}>
          <h3 id="stays-title" className="text-[0.9375rem] font-semibold">
            {t("staysTitle")}
          </h3>
          <ul className="mt-2 grid grid-cols-1 gap-2">
            {resource.stays.map((stay) => (
              <li key={`${stay.id}-${stay.fromDay}`} className="flex items-start gap-2.5 text-[0.8125rem]">
                <BedDouble aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0">
                  <span className="block font-medium">{stay.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {t("stayNights", { place: stay.place, from: formatDay(locale, addDays(booking.startDate, stay.fromDay - 1), "dayMonth"), to: formatDay(locale, addDays(booking.startDate, stay.toDay), "dayMonth") })}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
        <section className="account-card" aria-labelledby="pack-title" id="packing" data-packing="">
          <h3 id="pack-title" className="text-[0.9375rem] font-semibold">
            {t("packTitle")}
          </h3>
          <ul className="mt-2 grid grid-cols-1 gap-1.5 text-[0.8125rem]">
            {resource.know.packing.map((item) => (
              <li key={item} className="flex gap-2">
                <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary-text" />
                {item}
              </li>
            ))}
          </ul>
        </section>
      </aside>
    </div>
  )
}
