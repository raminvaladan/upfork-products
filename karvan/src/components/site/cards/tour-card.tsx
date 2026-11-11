"use client"

import { CalendarDays, Clock3, ShieldCheck, Star, Users } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react"

import { KarvanImage } from "@/components/media/karvan-image"
import { Flag } from "@/components/media/flag"
import { ArrowNext } from "@/components/icons/directional"
import { IntentLink } from "@/components/site/intent-link"
import { CompareTourButton, SaveTourButton } from "@/components/site/save-tour"
import { useCurrency, useMoney } from "@/components/site/use-money"
import { useToday } from "@/lib/clock-react"
import { formatDay, formatDays, formatNumber, formatRating } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { TourCardData } from "@/lib/site/tour-card-data"
import { useRouter } from "@/lib/i18n/navigation"
import { cn } from "@/lib/utils"

import { goToTour } from "./tour-transition"

const SIZES = {
  grid: "(min-width: 1536px) 22vw, (min-width: 1024px) 28vw, (min-width: 640px) 44vw, 82vw",
  list: "(min-width: 1024px) 26vw, (min-width: 640px) 40vw, 92vw",
  compact: "80px",
} as const

/** Seats left only reads as urgency when few are left; the number always comes from the book. */
const FEW_SEATS = 6

export type TourCardProps = {
  tour: TourCardData
  variant?: "grid" | "list" | "compact"
  /** What the browser downloads for the first photo. Each variant has a sensible default. */
  sizes?: string
  priority?: boolean
  /** Extra round buttons on the photo, beside the heart: P4b's quick view goes here. */
  mediaActions?: ReactNode
  /** At the foot of the photo, beside nothing: a deal's end time on /deals. Not a link: it takes no pointer, so the card's stretched link still does. */
  mediaFoot?: ReactNode
  className?: string
  /** Where the card goes: the tour's page by default; the console's grid (P7c) opens the tour's console page and has neither the heart nor Compare: they are the traveler's lists. */
  href?: string
  console?: boolean
}

/**
 * Tour Card v2 (§12 row 10): the one card for a tour, everywhere. `grid` for rails and listings, `list` for a listing's list view, `compact` for a
 * row in a panel. Save and compare are real and persist; the title is the link and stretches over the card, so a click anywhere opens the tour and
 * a keyboard gets one stop. Cards in a row are the same height because the price and the button sit at the bottom (`mt-auto`), whatever the title does.
 */
export function TourCard({ tour, variant = "grid", sizes, priority, mediaActions, mediaFoot, className, href: target, console: inConsole = false }: TourCardProps) {
  const locale = useLocale() as Locale
  const t = useTranslations("cards.tour")
  const href = target ?? `/tours/${tour.slug}`
  const router = useRouter()

  if (variant === "compact") {
    return (
      <article data-tour-card="compact" className={cn("group/card relative flex items-center gap-3 rounded-base p-1.5 transition-colors duration-150 hover:bg-muted", className)}>
        <KarvanImage id={tour.photos[0] as string} alt="" sizes={sizes ?? SIZES.compact} ratio="1 / 1" className="size-20 shrink-0 rounded-control" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="line-clamp-2 text-sm leading-snug font-medium">
            <IntentLink href={href} className="outline-none after:absolute after:inset-0 after:rounded-base focus-visible:after:ring-3 focus-visible:after:ring-ring/50">
              {tour.title}
            </IntentLink>
          </h3>
          <p className="truncate text-xs text-muted-foreground">
            {formatDays(locale, tour.days)}
            {tour.reviews > 0 ? ` · ★ ${formatRating(locale, tour.rating)}` : ""}
          </p>
          <TourPrice from={tour.from} was={tour.was} compactToman inline />
        </div>
      </article>
    )
  }

  const list = variant === "list"
  return (
    <article
      data-tour-card={variant}
      data-signature={tour.signature ? "" : undefined}
      className={cn(
        "tour-card group/card relative flex h-full min-w-0 overflow-hidden rounded-card border border-border bg-card text-card-foreground shadow-xs",
        list ? "flex-col sm:grid sm:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]" : "flex-col",
        className,
      )}
    >
      <TourMedia tour={tour} sizes={sizes ?? SIZES[variant]} priority={priority} list={list}>
        <TourStamps tour={tour} />
        <div className="absolute end-2.5 top-2.5 z-2 flex flex-col gap-2">
          {inConsole ? null : <SaveTourButton tourId={tour.id} name={tour.title} />}
          {mediaActions}
        </div>
        {mediaFoot ? <div className="pointer-events-none absolute start-2.5 bottom-2.5 z-2 max-w-[calc(100%-1.25rem)]">{mediaFoot}</div> : null}
      </TourMedia>
      <div className="flex min-w-0 flex-1 flex-col gap-2.5 p-4">
        <p className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
          <Flag code={tour.countryCode} className="shrink-0 text-[0.8125rem]" />
          <span className="truncate">{tour.place}</span>
        </p>
        <h3 className={cn("type-h5 line-clamp-2", !list && "min-h-[2lh]")}>
          <IntentLink href={href} onClick={(event) => goToTour(event, () => router.push(href as never))} className="outline-none after:absolute after:inset-0 after:z-1 after:rounded-card focus-visible:after:ring-3 focus-visible:after:ring-ring/50">
            {tour.title}
          </IntentLink>
        </h3>
        {list && tour.summary ? <p className="type-body-sm line-clamp-2 text-muted-foreground">{tour.summary}</p> : null}
        <TourFacts tour={tour} />
        <div className="mt-auto flex items-end justify-between gap-3 pt-1">
          <TourPrice from={tour.from} was={tour.was} compactToman={!list} currency={inConsole ? "USD" : undefined} />
          {tour.reviews > 0 ? (
            <p className="flex shrink-0 items-center gap-1 text-[0.8125rem] font-medium" aria-label={t("ratingLabel", { rating: formatRating(locale, tour.rating), count: tour.reviews })}>
              <Star aria-hidden="true" className="size-3.5 fill-accent text-accent" />
              {formatRating(locale, tour.rating)}
              <span className="font-normal text-muted-foreground">{`(${formatNumber(locale, tour.reviews)})`}</span>
            </p>
          ) : (
            <p className="shrink-0 text-[0.8125rem] text-muted-foreground">{t("noReviews")}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="tour-card-cta inline-flex h-10 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-control bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors duration-150">
            <span className="truncate">{t("view")}</span>
            <ArrowNext className="size-4 shrink-0" />
          </span>
          {inConsole ? null : <CompareTourButton tourId={tour.id} name={tour.title} className="relative z-2 h-10" />}
        </div>
      </div>
    </article>
  )
}

/** The price, the old price struck through, and tomans in their spoken short form where a column is narrow (docs/LESSONS.md, P3.13). */
export function TourPrice({ from, was, compactToman, inline, currency: fixed }: { from: number; was: number | null; compactToman?: boolean; inline?: boolean; currency?: "USD" }) {
  const t = useTranslations("cards.tour")
  const money = useMoney(fixed)
  const chosen = useCurrency()
  const currency = fixed ?? chosen
  const compact = compactToman && currency === "IRT"
  const now = money(from, { compact })
  const before = was === null ? null : money(was, { compact })
  if (inline) {
    return (
      <p className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-sm font-semibold">
        <span className="sr-only">{t("from")}</span>
        {now}
        {before ? <s className="text-xs font-normal text-muted-foreground">{before}</s> : null}
      </p>
    )
  }
  return (
    <p className="flex min-w-0 flex-col">
      <span className="flex min-h-[1.125rem] items-baseline gap-1.5 text-xs text-muted-foreground">
        {t("from")}
        {before ? (
          <s>
            <span className="sr-only">{t("wasPrice")}</span>
            {before}
          </s>
        ) : null}
      </span>
      <span className="truncate text-lg leading-tight font-semibold">{now}</span>
    </p>
  )
}

/** Three short facts with their icons, then a line kept for what's urgent or reassuring, so every card in a row has the same rhythm. */
function TourFacts({ tour }: { tour: TourCardData }) {
  const locale = useLocale() as Locale
  const t = useTranslations("cards.tour")
  const today = useToday()
  const few = tour.seats !== null && tour.seats <= FEW_SEATS
  return (
    <>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-[0.8125rem] text-muted-foreground">
        <li className="flex min-w-0 items-center gap-1.5">
          <Clock3 aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="truncate">{formatDays(locale, tour.days)}</span>
        </li>
        <li className="flex min-w-0 items-center gap-1.5">
          <Users aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="truncate">{tour.groupType === "private" ? t("private") : t("group", { count: tour.maxGroup })}</span>
        </li>
        <li className="col-span-2 flex min-w-0 items-center gap-1.5">
          <CalendarDays aria-hidden="true" className="size-3.5 shrink-0" />
          <span className="truncate" data-next={tour.next && tour.next > today ? tour.next : undefined}>
            {tour.next && tour.next > today ? t("next", { date: formatDay(locale, tour.next, "dayMonth") }) : t("noDates")}
          </span>
        </li>
      </ul>
      <p className="flex min-h-5 min-w-0 items-center gap-1.5 text-[0.8125rem]">
        {few ? (
          <span className="truncate font-medium text-warning-text">{t("seats", { count: tour.seats as number })}</span>
        ) : tour.freeCancellation ? (
          <>
            <ShieldCheck aria-hidden="true" className="size-3.5 shrink-0 text-success-text" />
            <span className="truncate text-success-text">{t("freeCancellation")}</span>
          </>
        ) : null}
      </p>
    </>
  )
}

/** Badges as stamps (§12 row 10): paper with an inked double rule, slightly crooked. A stamp is an object, so its tilt stays in RTL. */
function TourStamps({ tour }: { tour: TourCardData }) {
  const t = useTranslations("cards.tour")
  const discount = tour.was === null ? 0 : Math.round((1 - tour.from / tour.was) * 100)
  const locale = useLocale() as Locale
  const stamps: { label: string; tone: "highlight" | "primary" | "accent" | "lapis" }[] = []
  if (tour.signature) stamps.push({ label: t("signature"), tone: "highlight" })
  else if (tour.bestSeller) stamps.push({ label: t("bestSeller"), tone: "primary" })
  else if (tour.isNew) stamps.push({ label: t("isNew"), tone: "lapis" })
  if (discount >= 5) stamps.push({ label: t("discount", { amount: formatNumber(locale, discount) }), tone: "accent" })
  if (stamps.length === 0) return null
  return (
    <div className="pointer-events-none absolute start-2.5 top-2.5 z-2 flex flex-col items-start gap-1.5">
      {stamps.map((stamp, index) => (
        <span key={stamp.label} data-tone={stamp.tone} data-signature-stamp={stamp.tone === "highlight" ? "" : undefined} className="tour-stamp" style={{ rotate: index === 0 ? "-2.5deg" : "1.5deg" }}>
          {stamp.label}
        </span>
      ))}
    </div>
  )
}

/**
 * The picture and the hover carousel (§12 row 10). Only the first photo is in the page. The others mount on the first hover by a real mouse, one at a
 * time, and fade in over the one before only once decoded, so nothing fetches up front and nothing flashes. Under reduced motion, or on touch, it stays one photo.
 */
function TourMedia({ tour, sizes, priority, list, children }: { tour: TourCardData; sizes: string; priority?: boolean; list?: boolean; children: ReactNode }) {
  const extra = tour.photos.slice(1)
  const [hover, setHover] = useState(false)
  const [tick, setTick] = useState(0)
  const [mounted, setMounted] = useState(0)
  const [decoded, setDecoded] = useState<number[]>([])
  const box = useRef<HTMLDivElement>(null)
  const wanted = hover ? tick % (extra.length + 1) : 0

  useEffect(() => {
    if (!hover) return
    const timer = window.setInterval(() => {
      setTick((value) => value + 1)
      setMounted((value) => Math.min(extra.length, value + 1))
    }, 1500)
    return () => window.clearInterval(timer)
  }, [hover, extra.length])

  // On the card, not on the photo: the title's stretched link lies over the whole card, so the photo itself never gets the pointer.
  useEffect(() => {
    const card = box.current?.closest("[data-tour-card]")
    if (!card || extra.length === 0) return
    const start = (event: Event) => {
      if ((event as globalThis.PointerEvent).pointerType !== "mouse" || matchMedia("(prefers-reduced-motion: reduce)").matches) return
      setHover(true)
      setMounted((value) => Math.max(value, 1))
    }
    const stop = () => {
      setHover(false)
      setTick(0)
    }
    card.addEventListener("pointerenter", start)
    card.addEventListener("pointerleave", stop)
    return () => {
      card.removeEventListener("pointerenter", start)
      card.removeEventListener("pointerleave", stop)
    }
  }, [extra.length])

  return (
    <div ref={box} className={cn("tour-card-media relative min-w-0 shrink-0 overflow-hidden", list ? "aspect-[4/3] sm:aspect-auto sm:h-full" : "aspect-[4/3]")}>
      <KarvanImage id={tour.photos[0] as string} alt="" sizes={sizes} ratio="fill" priority={priority} className="absolute inset-0" imgClassName="tour-card-photo" />
      {extra.slice(0, mounted).map((photo, index) => (
        <DecodedPhoto key={photo} id={photo} sizes={sizes} shown={index < wanted && decoded.includes(index)} onDecoded={() => setDecoded((list_) => [...list_, index])} />
      ))}
      {extra.length > 0 ? (
        <span aria-hidden="true" className={cn("absolute inset-x-0 bottom-2.5 z-2 flex justify-center gap-1 transition-opacity duration-200", hover ? "opacity-100" : "opacity-0")}>
          {tour.photos.map((photo, index) => (
            <span key={photo} className={cn("h-1 rounded-full bg-night-foreground transition-[width,opacity] duration-300", wanted === index ? "w-4 opacity-100" : "w-1 opacity-60")} />
          ))}
        </span>
      ) : null}
      {children}
    </div>
  )
}

function DecodedPhoto({ id, sizes, shown, onDecoded }: { id: string; sizes: string; shown: boolean; onDecoded: () => void }) {
  const box = useRef<HTMLSpanElement>(null)
  const report = useEffectEvent(onDecoded)
  useEffect(() => {
    const img = box.current?.querySelector("img")
    if (!img) return
    let live = true
    const ready = () => {
      void img
        .decode()
        .then(() => {
          if (live) report()
        })
        .catch(() => undefined)
    }
    if (img.complete) ready()
    else img.addEventListener("load", ready, { once: true })
    return () => {
      live = false
      img.removeEventListener("load", ready)
    }
  }, [])
  return (
    <span ref={box} className={cn("absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none", shown ? "opacity-100" : "opacity-0")}>
      <KarvanImage id={id} alt="" sizes={sizes} ratio="fill" className="absolute inset-0" imgClassName="transition-none" />
    </span>
  )
}
