"use client"

import { BadgeCheck, Camera, ThumbsUp } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useMemo, useRef, useState } from "react"

import { Flag } from "@/components/media/flag"
import { KarvanImage } from "@/components/media/karvan-image"
import { PersonAvatar } from "@/components/media/person-avatar"
import { useToday } from "@/lib/clock-react"
import { formatDay, formatNumber, formatRating } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { ReviewCard, ReviewChip, ReviewSummary } from "@/lib/site/tour-page"
import { cn } from "@/lib/utils"
import { hydrateTourStores, useHelpfulStore } from "@/stores/tours"

import { MiniSelect } from "../mini-select"

const PAGE = 6
const SORTS = ["helpful", "newest", "highest", "lowest"] as const
type Sort = (typeof SORTS)[number]
const TYPES = ["solo", "couple", "family", "friends"] as const

function Stars({ value, label }: { value: number; label?: string }) {
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      dir="ltr"
      className="review-stars"
    >
      <span className="review-stars-on" style={{ width: `${(value / 5) * 100}%` }}>
        {"★★★★★"}
      </span>
      {"★★★★★"}
    </span>
  )
}

function HelpfulButton({ review }: { review: ReviewCard }) {
  const t = useTranslations("tour.reviews")
  const locale = useLocale() as Locale
  const voted = useHelpfulStore((state) => state.helpful.includes(review.id))
  const vote = useHelpfulStore((state) => state.vote)
  const [failed, setFailed] = useState(false)
  return (
    <button
      type="button"
      aria-pressed={voted}
      disabled={voted}
      data-helpful={review.id}
      data-count={review.helpful + (voted ? 1 : 0)}
      onClick={async () => {
        vote(review.id)
        setFailed(false)
        try {
          const { reviewsApi } = await import("@/lib/api/bookings")
          await reviewsApi.voteHelpful(review.id)
        } catch {
          setFailed(true)
        }
      }}
      className="flex min-h-11 items-center gap-1.5 rounded-control px-2 text-[0.8125rem] text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground aria-pressed:text-primary-text"
    >
      <ThumbsUp aria-hidden="true" className="size-4" />
      {failed ? t("helpfulFailed") : t("helpful", { count: formatNumber(locale, review.helpful + (voted ? 1 : 0)) })}
    </button>
  )
}

function Review({ review, today }: { review: ReviewCard; today: string }) {
  const t = useTranslations("tour.reviews")
  const locale = useLocale() as Locale
  const foreign = review.language !== locale
  return (
    <li className="review-card" data-review={review.id} data-rating={review.rating} data-language={review.language}>
      <header className="flex items-start gap-3">
        <PersonAvatar seed={review.id} name={review.author} className="size-10 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 text-sm font-medium">
            <span className="truncate">{review.author}</span>
            <Flag code={review.country.toLowerCase()} className="text-[0.75rem]" />
            {review.verified ? (
              <span className="flex items-center gap-1 text-xs font-normal text-success-text">
                <BadgeCheck aria-hidden="true" className="size-3.5" />
                {t("verified")}
              </span>
            ) : null}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
            <Stars value={review.rating} label={t("starsLabel", { rating: formatNumber(locale, review.rating) })} />
            <span>{t(`types.${review.type}`)}</span>
            <span>{formatDay(locale, review.date <= today ? review.date : today, "monthYear")}</span>
          </p>
        </div>
      </header>
      <p lang={review.language} dir={review.language === "fa" ? "rtl" : "ltr"} className="mt-3 type-body-sm">
        {review.body}
      </p>
      {foreign ? (
        <p className="mt-1 text-xs text-muted-foreground">{t(review.language === "fa" ? "writtenFa" : "writtenEn")}</p>
      ) : null}
      {review.photos.length > 0 ? (
        <ul className="mt-3 flex gap-2" aria-label={t("photos")}>
          {review.photos.slice(0, 4).map((photo) => (
            <li key={photo} className="relative size-20 overflow-hidden rounded-control">
              <KarvanImage
                id={photo}
                alt={t("photoAlt", { name: review.author })}
                sizes="80px"
                ratio="fill"
                className="absolute inset-0"
              />
            </li>
          ))}
        </ul>
      ) : null}
      {review.reply ? (
        <div className="review-reply" data-reply="">
          <p className="text-xs font-medium">{t("replyFrom", { name: review.reply.by })}</p>
          <p
            lang={review.language}
            dir={review.language === "fa" ? "rtl" : "ltr"}
            className="mt-1 type-body-sm text-muted-foreground"
          >
            {review.reply.body}
          </p>
        </div>
      ) : null}
      <footer className="-ms-2 mt-2">
        <HelpfulButton review={review} />
      </footer>
    </li>
  )
}

type Filters = {
  rating: number | null
  type: (typeof TYPES)[number] | null
  photos: boolean
  language: "en" | "fa" | null
}

const FilterChip = ({
  on,
  onClick,
  children,
  disabled,
  ...rest
}: { on: boolean; onClick: () => void; children: React.ReactNode; disabled?: boolean } & Record<
  `data-${string}`,
  string | undefined
>) => (
  <button
    type="button"
    aria-pressed={on}
    disabled={disabled}
    onClick={onClick}
    className="filter-chip shrink-0 gap-1.5 px-3"
    {...rest}
  >
    {children}
  </button>
)

/**
 * Reviews (§12 row 29). The first few are in the document so the section is never empty and a search engine reads them; the rest arrive on the first reach for a filter, a sort or "Read all", so
 * nothing on this page asks for them unasked. Each review stays in the language it was written in and says so. The chips are counted words, and the note under them says exactly that.
 */
export function TourReviews({
  slug,
  summary,
  first,
  chips,
}: {
  slug: string
  summary: ReviewSummary
  first: ReviewCard[]
  chips: ReviewChip[]
}) {
  const t = useTranslations("tour.reviews")
  const locale = useLocale() as Locale
  const today = useToday()
  const [all, setAll] = useState<ReviewCard[] | null>(null)
  const [state, setState] = useState<"idle" | "loading" | "failed">("idle")
  const [filters, setFilters] = useState<Filters>({ rating: null, type: null, photos: false, language: null })
  const [sort, setSort] = useState<Sort>("helpful")
  const [page, setPage] = useState(1)
  const top = useRef<HTMLDivElement>(null)

  useEffect(() => hydrateTourStores(), [])

  const load = async () => {
    if (all || state === "loading") return
    setState("loading")
    try {
      const response = await fetch(`/api/tours/${locale}/${slug}/reviews`)
      if (!response.ok) throw new Error(String(response.status))
      setAll((await response.json()) as ReviewCard[])
      setState("idle")
    } catch {
      setState("failed")
    }
  }
  const change = (next: Partial<Filters>) => {
    setFilters((current) => ({ ...current, ...next }))
    setPage(1)
    void load()
  }

  const shown = useMemo(() => {
    const source = all ?? first
    const matching = source.filter(
      (review) =>
        (filters.rating === null || review.rating === filters.rating) &&
        (filters.type === null || review.type === filters.type) &&
        (!filters.photos || review.photos.length > 0) &&
        (filters.language === null || review.language === filters.language),
    )
    const sorted = [...matching]
    if (sort === "newest") sorted.sort((a, b) => b.date.localeCompare(a.date))
    else if (sort === "highest") sorted.sort((a, b) => b.rating - a.rating || b.helpful - a.helpful)
    else if (sort === "lowest") sorted.sort((a, b) => a.rating - b.rating || b.helpful - a.helpful)
    return sorted
  }, [all, first, filters, sort])
  const pages = Math.max(1, Math.ceil(shown.length / PAGE))
  const visible = all ? shown.slice((page - 1) * PAGE, page * PAGE) : shown
  const scores = ["guide", "accommodation", "value", "itinerary"] as const
  const biggest = Math.max(1, ...summary.distribution)

  return (
    <div data-reviews="">
      <div className="reviews-summary">
        <div className="reviews-score">
          <p className="reviews-score-number" data-review-average={summary.average}>
            {formatRating(locale, summary.average)}
          </p>
          <Stars value={summary.average} />
          <p className="mt-1 text-[0.8125rem] text-muted-foreground" data-review-count={summary.count}>
            {t("count", { count: summary.count })}
          </p>
        </div>
        <ul className="flex min-w-0 flex-1 flex-col gap-1" aria-label={t("distribution")}>
          {[5, 4, 3, 2, 1].map((stars) => {
            const count = summary.distribution[stars - 1] as number
            return (
              <li key={stars}>
                <button
                  type="button"
                  disabled={count === 0}
                  aria-pressed={filters.rating === stars}
                  onClick={() => change({ rating: filters.rating === stars ? null : stars })}
                  className="reviews-bar"
                  data-rating-bar={stars}
                  data-count={count}
                >
                  <span className="w-3 text-xs">{formatNumber(locale, stars)}</span>
                  <span aria-hidden="true" className="reviews-bar-track">
                    <span style={{ width: `${(count / biggest) * 100}%` }} />
                  </span>
                  <span className="w-6 text-end text-xs text-muted-foreground tabular-nums">
                    {formatNumber(locale, count)}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
        <dl className="reviews-scores">
          {scores.map((score) => (
            <div key={score}>
              <dt className="text-[0.8125rem] text-muted-foreground">{t(`scores.${score}`)}</dt>
              <dd className="text-lg font-semibold" data-score={score}>
                {formatRating(locale, summary.scores[score])}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      {chips.length > 0 ? (
        <div className="mt-6" data-say-chips="">
          <h3 className="type-h5">{t("sayTitle")}</h3>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {chips.map((chip) => (
              <li key={chip.id} className="say-chip" data-chip={chip.id} data-mentions={chip.mentions}>
                <span className="font-medium">{t(`topics.${chip.id as "guide"}`)}</span>
                <span className="text-muted-foreground">{t("mentions", { count: chip.mentions })}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-muted-foreground">{t("sayNote", { count: summary.count })}</p>
        </div>
      ) : null}

      <div ref={top} className="mt-6 flex scroll-mt-40 flex-wrap items-center justify-between gap-3">
        <div
          className="scroll-rail -mx-1 flex min-w-0 flex-1 [scrollbar-width:none] gap-1.5 overflow-x-auto px-1 py-0.5"
          role="group"
          aria-label={t("filtersLabel")}
          data-review-filters=""
        >
          {TYPES.map((type) => (
            <FilterChip
              key={type}
              on={filters.type === type}
              disabled={summary.byType[type] === 0}
              onClick={() => change({ type: filters.type === type ? null : type })}
              data-filter-type={type}
            >
              {t(`types.${type}`)}
            </FilterChip>
          ))}
          <FilterChip
            on={filters.photos}
            disabled={summary.withPhotos === 0}
            onClick={() => change({ photos: !filters.photos })}
            data-filter-photos=""
          >
            <Camera aria-hidden="true" className="size-4" />
            {t("withPhotos", { count: formatNumber(locale, summary.withPhotos) })}
          </FilterChip>
          {(["fa", "en"] as const).map((language) => (
            <FilterChip
              key={language}
              on={filters.language === language}
              disabled={summary.byLanguage[language] === 0}
              onClick={() => change({ language: filters.language === language ? null : language })}
              data-filter-language={language}
            >
              {t(`languages.${language}`, { count: formatNumber(locale, summary.byLanguage[language]) })}
            </FilterChip>
          ))}
        </div>
        <MiniSelect
          value={sort}
          options={SORTS.map((id) => ({ id, label: t(`sort.${id}`) }))}
          onChange={(next) => {
            setSort(next)
            setPage(1)
            void load()
          }}
          label={t("sort.label")}
          className="w-44 shrink-0"
        />
      </div>

      {state === "loading" ? (
        <ul className="mt-4 flex flex-col gap-3" aria-hidden="true" data-review-skeleton="">
          {[0, 1, 2].map((index) => (
            <li key={index} className="h-44 shine rounded-card" />
          ))}
        </ul>
      ) : state === "failed" ? (
        <div className="mt-4 rounded-base bg-muted p-4 text-sm" role="alert" data-reviews-failed="">
          {t("failed")}{" "}
          <button
            type="button"
            className="font-medium text-primary-text underline-offset-2 hover:underline"
            onClick={() => void load()}
          >
            {t("retry")}
          </button>
        </div>
      ) : visible.length === 0 ? (
        <p className="mt-4 rounded-base bg-muted p-4 text-sm" data-reviews-none="">
          {t("none")}
        </p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3" data-review-list="">
          {visible.map((review) => (
            <Review key={review.id} review={review} today={today} />
          ))}
        </ul>
      )}

      {!all && summary.count > first.length && state !== "loading" ? (
        <button
          type="button"
          onClick={() => void load()}
          className="mt-4 h-11 w-full rounded-control border border-input-strong/60 text-sm font-medium transition-colors duration-150 hover:bg-muted"
          data-read-all=""
        >
          {t("readAll", { count: summary.count })}
        </button>
      ) : null}
      {all && pages > 1 ? (
        <nav
          aria-label={t("pagination")}
          className="mt-4 flex flex-wrap justify-center gap-1"
          data-review-pages={pages}
        >
          {Array.from({ length: pages }, (_, index) => index + 1).map((number) => (
            <button
              key={number}
              type="button"
              aria-current={page === number ? "page" : undefined}
              aria-label={t("pageLabel", { number: formatNumber(locale, number) })}
              onClick={() => {
                setPage(number)
                top.current?.scrollIntoView({
                  block: "start",
                  behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
                })
              }}
              className={cn(
                "grid size-11 place-items-center rounded-control text-sm transition-colors duration-150 hover:bg-muted",
                page === number && "bg-primary font-medium text-primary-foreground hover:bg-primary",
              )}
            >
              {formatNumber(locale, number)}
            </button>
          ))}
        </nav>
      ) : null}
    </div>
  )
}
