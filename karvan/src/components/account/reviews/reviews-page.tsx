"use client"

import { EyeOff, MessageSquareReply, PencilLine, Star, Trash2 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"
import { toast } from "sonner"

import { ConfirmInline, Section } from "@/components/account/kit"
import { AccountGate, AccountPageHead, Bone, EmptyState } from "@/components/account/parts"
import { ReviewPrompt } from "@/components/account/trip/review-prompt"
import { KarvanImage } from "@/components/media/karvan-image"
import { IntentLink } from "@/components/site/intent-link"
import { Button, buttonVariants } from "@/components/ui/button"
import type { AccountRows } from "@/lib/account/rows"
import { tripsOf, type Trip } from "@/lib/account/trips"
import { useTripCatalog } from "@/lib/account/use-account"
import { myKarvanApi } from "@/lib/api/people"
import { useToday } from "@/lib/clock-react"
import { formatDayRange, formatInstant, formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { Review } from "@/lib/schemas/commerce"
import { REVIEW_SCORES } from "@/lib/schemas/vocabulary"
import { EARN_WAYS } from "@/lib/account/programme"

const REVIEW_POINTS = EARN_WAYS.find((way) => way.id === "review")?.points ?? 0

function StarsRead({ value, label }: { value: number; label: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={label}>
      {[1, 2, 3, 4, 5].map((score) => (
        <Star key={score} aria-hidden="true" className={score <= value ? "size-4 fill-current text-accent-text" : "size-4 text-muted-foreground/50"} />
      ))}
    </span>
  )
}

/** One published review, as its author sees it: what readers see (with or without the name), the operator's reply, and Edit or Delete. */
function Published({ review, trip, customerId, rows, editing, setEditing }: { review: Review; trip: Trip | null; customerId: string; rows: AccountRows; editing: boolean; setEditing: (id: string | null) => void }) {
  const t = useTranslations("account.reviews")
  const locale = useLocale() as Locale
  const catalog = useTripCatalog()
  const staff = catalog.data?.staff.find((person) => person.id === review.reply?.staffId)
  if (editing && trip) {
    return <ReviewPrompt trip={trip} customerId={customerId} customer={rows.customer} focus onLeaving={() => undefined} existing={review} onDone={() => setEditing(null)} />
  }
  const n = (value: number) => formatNumber(locale, value)
  return (
    <article className="account-card review-item" data-review={review.id} data-anonymous={review.anonymous ? "" : undefined}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[0.9375rem] font-semibold">{trip?.tour?.title ?? review.tourId}</h3>
          <p className="text-xs text-muted-foreground">{t("published", { date: formatInstant(locale, review.createdAt, { dateStyle: "medium" }) })}</p>
        </div>
        <StarsRead value={review.rating} label={t("rating", { n: n(review.rating) })} />
      </div>
      <dl className="review-scores">
        {REVIEW_SCORES.map((key) => (
          <div key={key}>
            <dt>{t(`scores.${key}`)}</dt>
            <dd>{n(review.scores[key])}</dd>
          </div>
        ))}
      </dl>
      <p className="text-[0.9375rem] leading-relaxed whitespace-pre-line" dir="auto">
        {review.body}
      </p>
      <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground" data-shown-as="">
        {review.anonymous ? <EyeOff aria-hidden="true" className="size-3.5" /> : null}
        {review.anonymous ? t("shownAnonymous") : t("shownAs", { name: review.authorName })}
        <span aria-hidden="true">·</span>
        {t(`types.${review.travelerType}`)}
      </p>
      {review.reply ? (
        <div className="review-reply" data-reply="">
          <p className="flex items-center gap-1.5 text-[0.8125rem] font-semibold">
            <MessageSquareReply aria-hidden="true" className="size-4 text-primary-text" />
            {t("reply", { name: staff?.name ?? t("team") })}
          </p>
          <p className="text-[0.875rem] leading-relaxed" dir="auto">
            {review.reply.body}
          </p>
        </div>
      ) : null}
      <div className="flex flex-wrap gap-2 border-t border-border pt-3">
        {trip ? (
          <Button type="button" variant="outline" size="sm" className="h-10" onClick={() => setEditing(review.id)} data-review-edit={review.id}>
            <PencilLine aria-hidden="true" className="size-4" />
            {t("edit")}
          </Button>
        ) : null}
        <ConfirmInline
          label={t("delete")}
          icon={<Trash2 aria-hidden="true" className="size-4" />}
          question={t("deleteAsk")}
          confirm={t("deleteYes")}
          keep={t("keep")}
          data-review-delete={review.id}
          onConfirm={async () => {
            try {
              await myKarvanApi.removeReview(review.id, customerId)
              toast.success(t("deleted"))
            } catch {
              toast.error(t("failed"))
            }
          }}
        />
        {trip?.tour ? (
          <IntentLink href={`/tours/${trip.tour.slug}#reviews`} className={buttonVariants({ variant: "ghost", size: "sm", className: "h-10" })}>
            {t("onTourPage")}
          </IntentLink>
        ) : null}
      </div>
    </article>
  )
}

function Reviews({ rows, customerId }: { rows: AccountRows; customerId: string }) {
  const t = useTranslations("account.reviews")
  const locale = useLocale() as Locale
  const today = useToday()
  const catalog = useTripCatalog()
  const [writing, setWriting] = useState<string | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [leaving, setLeaving] = useState<Record<string, boolean>>({})
  const trips = tripsOf(rows, catalog.data, today)
  const byBooking = new Map(trips.map((trip) => [trip.booking.id, trip]))
  // A trip whose review was sent on this page stays here, in its thanks, until the page is left (LESSONS P5b.11).
  const toReview = trips.filter((trip) => trip.phase === "past" && trip.booking.status === "completed" && (!trip.review || leaving[trip.booking.id])).sort((a, b) => b.booking.endDate.localeCompare(a.booking.endDate))
  const published = [...rows.reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  if (!catalog.data) return <Skeleton />
  return (
    <div className="account-page" data-reviews-page="">
      <AccountPageHead title={t("title")} lead={t("lead")} />
      {toReview.length === 0 && published.length === 0 ? (
        <div className="account-card">
          <EmptyState
            illustration="camel-caravan"
            name="reviews"
            title={t("empty.title")}
            body={t("empty.body")}
            actions={
              <IntentLink href={"/account/trips" as never} className={buttonVariants({ className: "h-11" })}>
                {t("empty.trips")}
              </IntentLink>
            }
          />
        </div>
      ) : null}
      {toReview.length ? (
        <Section id="to-review" title={t("toReview.title")} lead={t("toReview.lead")} data-to-review={toReview.length}>
          <ul className="grid grid-cols-1 gap-4">
            {toReview.map((trip) =>
              writing === trip.booking.id || leaving[trip.booking.id] ? (
                <li key={trip.booking.id}>
                  <ReviewPrompt trip={trip} customerId={customerId} customer={rows.customer} focus={writing === trip.booking.id} onLeaving={(on) => setLeaving((current) => ({ ...current, [trip.booking.id]: on }))} />
                </li>
              ) : (
                <li key={trip.booking.id} className="account-card review-todo" data-review-todo={trip.booking.id}>
                  {trip.tour ? <KarvanImage id={trip.tour.photoId} alt="" ratio="4 / 3" sizes="10rem" className="review-todo-photo" /> : null}
                  <div className="min-w-0 flex-1 basis-48">
                    <h3 className="text-[0.9375rem] font-semibold">{trip.tour?.title ?? trip.booking.id}</h3>
                    <p className="text-xs text-muted-foreground">{formatDayRange(locale, trip.booking.startDate, trip.booking.endDate)}</p>
                    <p className="mt-1 text-[0.8125rem] text-muted-foreground">{t("toReview.points", { points: formatNumber(locale, REVIEW_POINTS) })}</p>
                  </div>
                  <Button type="button" className="h-11 w-full sm:w-auto" onClick={() => setWriting(trip.booking.id)} data-review-write={trip.booking.id}>
                    {t("toReview.write")}
                  </Button>
                </li>
              ),
            )}
          </ul>
        </Section>
      ) : null}
      {published.length ? (
        <Section id="published" title={t("publishedTitle")} lead={t("publishedLead")} data-published={published.length}>
          <ul className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {published.map((review) => (
              <li key={review.id} className={editing === review.id ? "xl:col-span-2" : "grid"}>
                <Published review={review} trip={review.bookingId ? (byBooking.get(review.bookingId) ?? null) : null} customerId={customerId} rows={rows} editing={editing === review.id} setEditing={setEditing} />
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </div>
  )
}

function Skeleton() {
  return (
    <div className="account-page">
      <Bone className="h-16 w-full max-w-lg" />
      <Bone className="h-36 w-full" />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Bone className="h-72 w-full" />
        <Bone className="h-72 w-full" />
      </div>
    </div>
  )
}

/** §9.7: the trips waiting for a review, and the published ones with their replies, written and edited with P6a's one composer. */
export function ReviewsPage() {
  return <AccountGate skeleton={<Skeleton />}>{(rows, customerId) => <Reviews rows={rows} customerId={customerId} />}</AccountGate>
}
