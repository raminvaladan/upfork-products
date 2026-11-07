"use client"

import { Camera, CircleCheck, LoaderCircle, Star, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { reviewsApi } from "@/lib/api/bookings"
import { myKarvanApi } from "@/lib/api/people"
import type { Trip } from "@/lib/account/trips"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { Review } from "@/lib/schemas/commerce"
import type { Customer } from "@/lib/schemas/people"
import { REVIEW_SCORES } from "@/lib/schemas/vocabulary"
import { cn } from "@/lib/utils"

const PHOTO_LIMIT_BYTES = 8 * 1024 * 1024
const PHOTO_COUNT = 6
const TYPES = ["couple", "family", "friends", "solo"] as const

type Photo = { id: string; name: string; url: string }

function Stars({ name, label, value, onChange }: { name: string; label: string; value: number; onChange: (value: number) => void }) {
  const t = useTranslations("account.trip.review")
  const locale = useLocale() as Locale
  return (
    <fieldset className="account-stars" data-stars={name}>
      <legend className="text-sm font-medium">{label}</legend>
      <div className="flex">
        {[1, 2, 3, 4, 5].map((score) => (
          <label key={score} className="account-star" data-on={score <= value ? "" : undefined}>
            <input type="radio" name={`stars-${name}`} value={score} checked={value === score} onChange={() => onChange(score)} className="sr-only" aria-label={t("starsOf", { count: score, n: formatNumber(locale, score) })} />
            <Star aria-hidden="true" className="size-6" />
          </label>
        ))}
      </div>
    </fieldset>
  )
}

/**
 * After a trip (§9.3): stars overall and for the guide, the stays, the value and the days, a few prompted words, who they travelled with,
 * and photos. Photos stay in this browser (DECISIONS P6a.11): the review row is the one P6b's reviews page reads, and it carries no file.
 * The thanks stays on screen after sending, though the trip now has its review (LESSONS P5b.11).
 */
export function ReviewPrompt({ trip, customerId, customer, focus, onLeaving, existing, onDone }: { trip: Trip; customerId: string; customer: Customer | null; focus: boolean; onLeaving: (leaving: boolean) => void; existing?: Review; onDone?: () => void }) {
  const t = useTranslations("account.trip.review")
  const locale = useLocale() as Locale
  // P6b: the reviews page writes and edits with this composer too, the same `reviews` rows (DECISIONS P6b.4).
  const [overall, setOverall] = useState(existing?.rating ?? 0)
  const [scores, setScores] = useState<Record<(typeof REVIEW_SCORES)[number], number>>(existing?.scores ?? { guide: 0, accommodation: 0, value: 0, itinerary: 0 })
  const [body, setBody] = useState(existing?.body ?? "")
  const [type, setType] = useState<(typeof TYPES)[number] | null>(existing?.travelerType ?? null)
  const [anonymous, setAnonymous] = useState(existing?.anonymous ?? false)
  const [photos, setPhotos] = useState<Photo[]>([])
  const [refused, setRefused] = useState<string | null>(null)
  const [attempted, setAttempted] = useState(false)
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle")
  const box = useRef<HTMLElement>(null)
  const picker = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (focus) box.current?.scrollIntoView({ block: "start" })
  }, [focus])

  const problems = { overall: overall === 0, scores: REVIEW_SCORES.some((key) => scores[key] === 0), body: body.trim().length < 20, type: type === null }
  const ok = !Object.values(problems).some(Boolean)
  const pick = (list: FileList | null) => {
    if (!list) return
    setRefused(null)
    const next = [...photos]
    for (const file of Array.from(list)) {
      if (!file.type.startsWith("image/")) continue
      if (file.size > PHOTO_LIMIT_BYTES) {
        setRefused(t("photoTooBig", { name: file.name }))
        continue
      }
      if (next.length >= PHOTO_COUNT) break
      next.push({ id: `${file.name}-${file.size}-${next.length}`, name: file.name, url: URL.createObjectURL(file) })
    }
    setPhotos(next)
    if (picker.current) picker.current.value = ""
  }
  const send = async () => {
    setAttempted(true)
    if (!ok || !type) return
    setState("sending")
    onLeaving(true)
    try {
      if (existing) {
        await myKarvanApi.updateReview(existing.id, customerId, { rating: overall, scores: scores as Review["scores"], body: body.trim(), travelerType: type, anonymous })
        toast.success(t("edited"))
        setState("idle")
        onLeaving(false)
        onDone?.()
        return
      }
      const input: Parameters<typeof reviewsApi.submit>[0] = {
        tourId: trip.booking.tourId,
        bookingId: trip.booking.id,
        customerId,
        authorName: customer?.name.en ?? "",
        authorCountry: customer?.countryCode ?? "ir",
        language: locale,
        rating: overall,
        scores: scores as Review["scores"],
        travelerType: type,
        body: body.trim(),
        photoIds: [],
        anonymous,
      }
      await reviewsApi.submit(input)
      setState("sent")
      onDone?.()
    } catch {
      toast.error(t("failed"))
      setState("idle")
      onLeaving(false)
    }
  }
  if (state === "sent") {
    return (
      <section ref={box} className="account-card account-review-done" role="status" data-review-prompt="sent">
        <CircleCheck aria-hidden="true" className="size-6 text-success-text" />
        <div>
          <h2 className="type-h4">{t("thanksTitle")}</h2>
          <p className="text-[0.875rem] text-muted-foreground">{t("thanksBody")}</p>
        </div>
      </section>
    )
  }
  return (
    <section ref={box} className="account-card account-review" aria-labelledby="review-title" data-review-prompt={existing ? "edit" : "open"}>
      <h2 id="review-title" className="type-h3">
        {existing ? t("editTitle", { title: trip.tour?.title ?? trip.booking.id }) : t("title", { title: trip.tour?.title ?? trip.booking.id })}
      </h2>
      <p className="text-[0.875rem] text-muted-foreground">{t("lead")}</p>
      <form
        className="mt-4 grid grid-cols-1 gap-5"
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          void send()
        }}
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-[minmax(0,16rem)_minmax(0,1fr)]">
          <div className="grid grid-cols-1 content-start gap-1">
            <Stars name="overall" label={t("overall")} value={overall} onChange={setOverall} />
            {attempted && problems.overall ? <p className="text-xs text-destructive-text">{t("needStars")}</p> : null}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {REVIEW_SCORES.map((key) => (
              <Stars key={key} name={key} label={t(`scores.${key}`)} value={scores[key]} onChange={(value) => setScores((current) => ({ ...current, [key]: value }))} />
            ))}
            {attempted && problems.scores ? <p className="text-xs text-destructive-text sm:col-span-2">{t("needScores")}</p> : null}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          <label htmlFor="review-body" className="text-sm font-medium">
            {t("bodyLabel")}
          </label>
          <textarea id="review-body" rows={4} dir="auto" value={body} onChange={(event) => setBody(event.target.value)} placeholder={t("bodyPlaceholder")} className="account-composer-input" aria-invalid={attempted && problems.body ? true : undefined} />
          <p className={cn("text-xs", attempted && problems.body ? "text-destructive-text" : "text-muted-foreground")}>{t("bodyHint", { n: formatNumber(locale, 20) })}</p>
        </div>
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">{t("typeLabel")}</legend>
          <div className="flex flex-wrap gap-2">
            {TYPES.map((id) => (
              <button key={id} type="button" aria-pressed={type === id} onClick={() => setType(id)} className="filter-chip">
                {t(`types.${id}`)}
              </button>
            ))}
          </div>
          {attempted && problems.type ? <p className="mt-1 text-xs text-destructive-text">{t("needType")}</p> : null}
        </fieldset>
        <div className="grid grid-cols-1 gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <input ref={picker} id="review-photos" type="file" accept="image/*" multiple className="sr-only" tabIndex={-1} aria-label={t("photos")} onChange={(event) => pick(event.target.files)} data-review-photos="" />
            <Button type="button" variant="outline" className="h-11" onClick={() => picker.current?.click()}>
              <Camera aria-hidden="true" className="size-4" />
              {t("photos")}
            </Button>
            <span className="text-xs text-muted-foreground">{t("photosNote", { n: formatNumber(locale, PHOTO_COUNT) })}</span>
          </div>
          {refused ? <p role="alert" className="text-xs text-destructive-text">{refused}</p> : null}
          {photos.length ? (
            <ul className="flex flex-wrap gap-2">
              {photos.map((photo) => (
                <li key={photo.id} className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo.url} alt={photo.name} className="size-20 rounded-control object-cover" />
                  <button type="button" aria-label={t("removePhoto", { name: photo.name })} onClick={() => setPhotos(photos.filter((item) => item.id !== photo.id))} className="absolute -end-2 -top-2 grid grid-cols-1 size-7 place-items-center rounded-full bg-foreground text-background">
                    <X aria-hidden="true" className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <label className="flex items-start gap-2.5 text-[0.875rem]" data-review-anonymous={anonymous ? "on" : "off"}>
          <input type="checkbox" checked={anonymous} onChange={(event) => setAnonymous(event.target.checked)} className="mt-0.5 size-4 shrink-0 accent-primary" />
          <span>
            {t("anonymous")}
            <span className="block text-xs text-muted-foreground">{anonymous ? t("anonymousOn") : t("anonymousOff", { name: customer?.name[locale] ?? "" })}</span>
          </span>
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" className="h-11" disabled={state === "sending"} aria-busy={state === "sending" || undefined} data-review-send="">
            {state === "sending" ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : null}
            {existing ? t("saveEdit") : t("send")}
          </Button>
          {onDone ? (
            <Button type="button" variant="ghost" className="h-11" onClick={onDone}>
              {t("cancel")}
            </Button>
          ) : null}
        </div>
      </form>
    </section>
  )
}
