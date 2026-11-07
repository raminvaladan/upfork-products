"use client"

import { ArrowLeft, CircleCheck, Star } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { AccountGate, Bone, EmptyState } from "@/components/account/parts"
import { ThreadView } from "@/components/account/thread-view"
import { IntentLink } from "@/components/site/intent-link"
import { buttonVariants } from "@/components/ui/button"
import type { AccountRows } from "@/lib/account/rows"
import { useTripCatalog } from "@/lib/account/use-account"
import { bookingsApi } from "@/lib/api/bookings"
import { myKarvanApi } from "@/lib/api/people"
import { formatNumber } from "@/lib/format"
import { separator, type Locale } from "@/lib/i18n/locales"
import type { Thread } from "@/lib/schemas/content"

/** One to five stars on a resolved conversation (§9.9): a press sends it, and a second press changes it. */
function Rating({ thread, customerId }: { thread: Thread; customerId: string }) {
  const t = useTranslations("account.inbox.thread")
  const locale = useLocale() as Locale
  const [busy, setBusy] = useState(false)
  const value = thread.satisfaction ?? 0
  return (
    <div className="thread-rating" role="group" aria-labelledby="rating-title" data-rating={value}>
      <p id="rating-title" className="text-[0.875rem] font-medium">
        {value ? t("rated", { n: formatNumber(locale, value) }) : t("rate")}
      </p>
      <div className="flex">
        {[1, 2, 3, 4, 5].map((score) => (
          <button
            key={score}
            type="button"
            className="account-star"
            aria-pressed={value === score}
            aria-label={t("starsOf", { count: score, n: formatNumber(locale, score) })}
            data-on={score <= value ? "" : undefined}
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              try {
                await myKarvanApi.rateThread(thread.id, customerId, score)
                toast.success(t("thanks"))
              } catch {
                toast.error(t("failed"))
              } finally {
                setBusy(false)
              }
            }}
            data-rate={score}
          >
            <Star aria-hidden="true" className="size-6" />
          </button>
        ))}
      </div>
    </div>
  )
}

const QUICK = ["thanks", "call", "check", "photo"] as const

function ThreadScreen({ rows, customerId, id }: { rows: AccountRows; customerId: string; id: string }) {
  const t = useTranslations("account.inbox.thread")
  const locale = useLocale() as Locale
  const catalog = useTripCatalog()
  // Only the session's own threads are here (`useAccount`): another customer's id and a made-up one fall to the same answer (DECISIONS P6a.3).
  const thread = rows.threads.find((item) => item.id === id) ?? null
  const marked = useRef(false)
  useEffect(() => {
    if (!thread?.unreadByCustomer || marked.current) return
    marked.current = true
    void myKarvanApi.readThread(thread.id, customerId).catch(() => undefined)
  }, [thread, customerId])
  if (!thread) {
    return (
      <div className="account-page" data-thread-page="missing">
        <div className="account-card">
          <EmptyState
            illustration="compass"
            name="thread-missing"
            heading="h1"
            title={t("missing.title")}
            body={t("missing.body")}
            actions={
              <IntentLink href={"/account/messages" as never} className={buttonVariants({ className: "h-11" })}>
                {t("missing.back")}
              </IntentLink>
            }
          />
        </div>
      </div>
    )
  }
  const staff = catalog.data?.staff.find((person) => person.id === thread.assigneeId) ?? null
  const booking = thread.bookingId ? rows.bookings.find((item) => item.id === thread.bookingId) : null
  const tour = booking ? catalog.data?.tours.find((item) => item.id === booking.tourId) : null
  return (
    <div className="account-page" data-thread-page={thread.id}>
      <IntentLink href={"/account/messages" as never} className="link-arrow inline-flex items-center gap-1.5 text-sm font-medium">
        <ArrowLeft aria-hidden="true" className="size-4 rtl:-scale-x-100" />
        {t("back")}
      </IntentLink>
      <header className="account-page-head">
        <div className="min-w-0">
          <p className="type-overline text-primary-text">{tour ? tour.title : t(`topics.${thread.topic}`)}</p>
          <h1 className="type-h2 mt-1" dir="auto">
            {thread.subject}
          </h1>
          <p className="mt-1.5 text-[0.9375rem] text-muted-foreground">
            <bdi dir="ltr">{thread.id}</bdi>
            {separator(locale)}
            {t(`status.${thread.status}`)}
          </p>
        </div>
        {booking ? (
          <IntentLink href={`/account/trips/${booking.id}` as never} className={buttonVariants({ variant: "outline", className: "h-11" })}>
            {t("openTrip")}
          </IntentLink>
        ) : null}
      </header>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <ThreadView
          thread={thread}
          person={staff}
          locale={locale}
          title={t("conversation")}
          inputId="thread-reply"
          quickReplies={QUICK.map((key) => t(`quick.${key}`))}
          footer={
            thread.status === "resolved" ? (
              <div className="thread-resolved" data-resolved="">
                <p className="flex items-center gap-1.5 text-[0.875rem]">
                  <CircleCheck aria-hidden="true" className="size-4 text-success-text" />
                  {t("resolved")}
                </p>
                <Rating thread={thread} customerId={customerId} />
              </div>
            ) : null
          }
          send={(body) => bookingsApi.reply(thread.id, customerId, body)}
        />
        <aside className="account-card grid grid-cols-1 content-start gap-3" data-coordinator={staff?.id ?? "none"}>
          {staff ? (
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/avatar/${encodeURIComponent(staff.seed)}.svg`} alt="" width={48} height={48} className="size-12 rounded-full bg-muted" />
              <div className="min-w-0">
                <p className="text-[0.9375rem] font-semibold">{staff.name}</p>
                <p className="text-xs text-muted-foreground">{staff.title}</p>
              </div>
            </div>
          ) : null}
          <p className="text-[0.8125rem] text-muted-foreground">{t("replyTime")}</p>
        </aside>
      </div>
    </div>
  )
}

function Skeleton() {
  return (
    <div className="account-page">
      <Bone className="h-5 w-32" />
      <Bone className="h-20 w-full max-w-xl" />
      <Bone className="h-[28rem] w-full" />
    </div>
  )
}

/** §9.9's thread view. The id comes from the address but is only looked for among the session's own threads. */
export function ThreadPage({ id }: { id: string }) {
  return <AccountGate skeleton={<Skeleton />}>{(rows, customerId) => <ThreadScreen rows={rows} customerId={customerId} id={id} />}</AccountGate>
}
