"use client"

import { Clock3, MapPin, ShieldCheck, Star, Users, Zap } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"

import { ArrowNext } from "@/components/icons/directional"
import { Flag } from "@/components/media/flag"
import { KarvanImage } from "@/components/media/karvan-image"
import { IntentLink } from "@/components/site/intent-link"
import { useMoney } from "@/components/site/use-money"
import { ActivityMeter } from "@/components/site/tours/activity-meter"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { formatDay, formatDays, formatNumber, formatRating } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { ListingTour } from "@/lib/site/tour-listing"
import { cn } from "@/lib/utils"

/** §8.2's quick view: gallery, key facts, book. Everything in it is already on the page, so it opens with no request but its own code. */
export function QuickView({
  open,
  onOpenChange,
  tour,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  tour: ListingTour
}) {
  const t = useTranslations("toursPanels.quick")
  const f = useTranslations("tours.filters")
  const locale = useLocale() as Locale
  const money = useMoney()
  const [photo, setPhoto] = useState(0)
  const facts = [
    { Icon: Clock3, text: formatDays(locale, tour.days) },
    { Icon: Users, text: f(`groups.${tour.groupType}`) },
    { Icon: MapPin, text: tour.place },
  ]
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="quick-view max-w-3xl gap-0 overflow-hidden p-0" data-quick-dialog="">
        <div className="grid min-w-0 grid-cols-1 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)]">
          <div className="min-w-0">
            <KarvanImage
              id={tour.photos[photo] as string}
              alt=""
              sizes="(min-width: 768px) 420px, 92vw"
              ratio="4 / 3"
            />
            <div className="flex gap-1.5 p-2">
              {tour.photos.map((id, index) => (
                <button
                  key={id}
                  type="button"
                  aria-label={t("photo", { number: formatNumber(locale, index + 1) })}
                  aria-pressed={photo === index}
                  onClick={() => setPhoto(index)}
                  className={cn(
                    "relative size-14 overflow-hidden rounded-control outline-offset-1 transition-opacity duration-150",
                    photo === index ? "outline-2 outline-primary" : "opacity-70 hover:opacity-100",
                  )}
                >
                  <KarvanImage id={id} alt="" sizes="56px" ratio="fill" className="absolute inset-0" />
                </button>
              ))}
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-3 p-5 pe-12 md:pe-5 md:pt-10">
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Flag code={tour.countryCode} className="text-[0.8125rem]" />
              {tour.place}
            </p>
            <DialogTitle className="type-h4">{tour.title}</DialogTitle>
            {tour.summary ? (
              <DialogDescription className="line-clamp-4 type-body-sm text-muted-foreground">
                {tour.summary}
              </DialogDescription>
            ) : null}
            <ul className="grid grid-cols-1 gap-1.5 text-[0.8125rem]">
              {facts.map(({ Icon, text }) => (
                <li key={text} className="flex items-center gap-2">
                  <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                  {text}
                </li>
              ))}
              <li className="flex items-center gap-2">
                <ActivityMeter level={tour.level} className="w-4 shrink-0" />
                {f(`levels.${tour.level as 1}`)}
              </li>
              {tour.reviews > 0 ? (
                <li className="flex items-center gap-2">
                  <Star aria-hidden="true" className="size-4 shrink-0 fill-accent text-accent" />
                  {t("rating", { rating: formatRating(locale, tour.rating), count: tour.reviews })}
                </li>
              ) : null}
              {tour.instant ? (
                <li className="flex items-center gap-2">
                  <Zap aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                  {f("switch.instant")}
                </li>
              ) : null}
              {tour.freeCancellation ? (
                <li className="flex items-center gap-2 text-success-text">
                  <ShieldCheck aria-hidden="true" className="size-4 shrink-0" />
                  {f("switch.free")}
                </li>
              ) : null}
            </ul>
            <div className="mt-auto pt-2">
              <p className="text-xs text-muted-foreground">
                {tour.next ? t("next", { date: formatDay(locale, tour.next, "dayMonth") }) : t("noDates")}
                {tour.seats !== null && tour.seats <= 6 ? ` · ${t("seats", { count: tour.seats })}` : ""}
              </p>
              <p className="mt-0.5 flex items-baseline gap-2 text-xl font-semibold">
                {money(tour.from)}
                {tour.was ? <s className="text-sm font-normal text-muted-foreground">{money(tour.was)}</s> : null}
              </p>
              <IntentLink
                href={`/tours/${tour.slug}` as never}
                data-quick-book=""
                className="mt-3 flex h-11 items-center justify-center gap-1.5 rounded-control bg-primary text-sm font-medium text-primary-foreground transition-colors duration-150 hover:bg-[color-mix(in_oklab,var(--primary),var(--foreground)_14%)]"
              >
                {t("book")}
                <ArrowNext aria-hidden="true" className="size-4" />
              </IntentLink>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
