"use client"

import { Eye, MessageSquarePlus, Search, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"
import { toast } from "sonner"

import { AccountGate, AccountPageHead, Bone, EmptyState } from "@/components/account/parts"
import { IntentLink } from "@/components/site/intent-link"
import { PillTabs } from "@/components/site/pill-tabs"
import { Button } from "@/components/ui/button"
import type { AccountRows } from "@/lib/account/rows"
import { useTripCatalog } from "@/lib/account/use-account"
import { myKarvanApi } from "@/lib/api/people"
import { useNow } from "@/lib/clock-react"
import { normalizeName } from "@/lib/digits"
import { formatInstant, formatTimeAgo } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { useRouter } from "@/lib/i18n/navigation"
import type { Thread } from "@/lib/schemas/content"
import { useUrlFilters } from "@/lib/site/use-url-filters"
import { cn } from "@/lib/utils"

const TABS = ["all", "unread", "trips", "general"] as const
type Tab = (typeof TABS)[number]
const isTab = (value: string | null): value is Tab => TABS.includes(value as Tab)
const TOPICS = ["general", "payment", "documents", "change", "complaint"] as const

export const lastOf = (thread: Thread) => thread.messages.at(-1)?.createdAt ?? ""

/** A general conversation, or one about a trip: one field, one box, one button. It opens the new thread's page. */
function NewThread({ rows, customerId, onDone }: { rows: AccountRows; customerId: string; onDone: () => void }) {
  const t = useTranslations("account.inbox.new")
  const locale = useLocale() as Locale
  const router = useRouter()
  const catalog = useTripCatalog()
  const [about, setAbout] = useState<string>("general")
  const [topic, setTopic] = useState<(typeof TOPICS)[number]>("general")
  const [subject, setSubject] = useState("")
  const [body, setBody] = useState("")
  const [attempted, setAttempted] = useState(false)
  const [busy, setBusy] = useState(false)
  const trips = rows.bookings.filter((booking) => booking.status !== "cancelled").sort((a, b) => b.startDate.localeCompare(a.startDate))
  const title = (tourId: string) => catalog.data?.tours.find((tour) => tour.id === tourId)?.title ?? tourId
  return (
    <form
      className="account-card grid grid-cols-1 content-start gap-4"
      noValidate
      data-new-thread=""
      onSubmit={async (event) => {
        event.preventDefault()
        setAttempted(true)
        if (!subject.trim() || body.trim().length < 2) return
        setBusy(true)
        try {
          const thread = await myKarvanApi.startThread(customerId, { subject, body, language: locale, topic: about === "general" ? topic : "booking", bookingId: about === "general" ? null : about })
          toast.success(t("sent"))
          router.push(`/account/messages/${thread.id}` as never)
        } catch {
          toast.error(t("failed"))
          setBusy(false)
        }
      }}
    >
      <h2 className="type-h4">{t("title")}</h2>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">{t("about")}</legend>
        <div className="flex flex-wrap gap-2">
          <button type="button" aria-pressed={about === "general"} onClick={() => setAbout("general")} className="filter-chip">
            {t("general")}
          </button>
          {trips.map((booking) => (
            <button key={booking.id} type="button" aria-pressed={about === booking.id} onClick={() => setAbout(booking.id)} className="filter-chip">
              {title(booking.tourId)}
            </button>
          ))}
        </div>
      </fieldset>
      {about === "general" ? (
        <fieldset>
          <legend className="mb-1.5 text-sm font-medium">{t("topic")}</legend>
          <div className="flex flex-wrap gap-2">
            {TOPICS.map((item) => (
              <button key={item} type="button" aria-pressed={topic === item} onClick={() => setTopic(item)} className="filter-chip">
                {t(`topics.${item}`)}
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}
      <div className="grid gap-1.5">
        <label htmlFor="thread-subject" className="text-sm font-medium">
          {t("subject")}
        </label>
        <input id="thread-subject" value={subject} onChange={(event) => setSubject(event.target.value)} maxLength={120} dir="auto" placeholder={t("subjectPlaceholder")} className="account-input" aria-invalid={attempted && !subject.trim() ? true : undefined} data-thread-subject="" />
        {attempted && !subject.trim() ? <p className="text-xs text-destructive-text">{t("subjectNeeded")}</p> : null}
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="thread-body" className="text-sm font-medium">
          {t("body")}
        </label>
        <textarea id="thread-body" value={body} onChange={(event) => setBody(event.target.value)} rows={4} dir="auto" placeholder={t("bodyPlaceholder")} className="account-composer-input" aria-invalid={attempted && body.trim().length < 2 ? true : undefined} data-thread-body="" />
        {attempted && body.trim().length < 2 ? <p className="text-xs text-destructive-text">{t("bodyNeeded")}</p> : null}
      </div>
      <p className="text-xs text-muted-foreground">{t("reply")}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="h-11" disabled={busy} aria-busy={busy || undefined} data-thread-send="">
          {t("send")}
        </Button>
        <Button type="button" variant="ghost" className="h-11" onClick={onDone}>
          {t("cancel")}
        </Button>
      </div>
    </form>
  )
}

function Inbox({ rows, customerId, initial }: { rows: AccountRows; customerId: string; initial: Record<"tab" | "q", string | null> }) {
  const t = useTranslations("account.inbox")
  const locale = useLocale() as Locale
  const now = useNow()
  const catalog = useTripCatalog()
  const [values, set] = useUrlFilters(["tab", "q"] as const, initial)
  const [writing, setWriting] = useState(false)
  const tab: Tab = isTab(values.tab) ? values.tab : "all"
  const query = values.q ?? ""
  const titleOf = (bookingId: string | null) => {
    const booking = bookingId ? rows.bookings.find((item) => item.id === bookingId) : null
    return booking ? (catalog.data?.tours.find((tour) => tour.id === booking.tourId)?.title ?? booking.id) : null
  }
  const staffOf = (id: string) => catalog.data?.staff.find((person) => person.id === id) ?? null
  const all = [...rows.threads].sort((a, b) => lastOf(b).localeCompare(lastOf(a)))
  const needle = normalizeName(query)
  const shown = all
    .filter((thread) => (tab === "unread" ? thread.unreadByCustomer : tab === "trips" ? thread.bookingId !== null : tab === "general" ? thread.bookingId === null : true))
    .filter((thread) => !needle || normalizeName([thread.subject, titleOf(thread.bookingId) ?? "", ...thread.messages.map((message) => message.body)].join(" ")).includes(needle))
  const unread = all.filter((thread) => thread.unreadByCustomer).length
  return (
    <div className="account-page" data-inbox-page="">
      <AccountPageHead
        title={t("title")}
        lead={t("lead")}
        actions={
          !writing ? (
            <Button type="button" className="h-11" onClick={() => setWriting(true)} data-thread-new="">
              <MessageSquarePlus aria-hidden="true" className="size-4" />
              {t("new.open")}
            </Button>
          ) : null
        }
      />
      {writing ? <NewThread rows={rows} customerId={customerId} onDone={() => setWriting(false)} /> : null}
      {all.length === 0 && !writing ? (
        <div className="account-card">
          <EmptyState illustration="compass" name="inbox" title={t("empty.title")} body={t("empty.body")} actions={<Button type="button" className="h-11" onClick={() => setWriting(true)}>{t("new.open")}</Button>} />
        </div>
      ) : null}
      {all.length ? (
        <>
          <div className="account-toolbar">
            <PillTabs
              idPrefix="inbox-tab"
              label={t("tabsLabel")}
              value={tab}
              onChange={(id) => set({ tab: id === "all" ? null : id })}
              tabs={TABS.map((id) => ({ id, label: id === "unread" && unread ? t("tabs.unreadCount", { count: unread }) : t(`tabs.${id}`) }))}
              className="max-w-full overflow-x-auto"
            />
            <label className="account-find sm:ms-auto">
              <Search aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
              <span className="sr-only">{t("search")}</span>
              <input type="search" value={query} onChange={(event) => set({ q: event.target.value || null }, "replace")} placeholder={t("searchPlaceholder")} className="min-w-0 flex-1 bg-transparent text-sm outline-none" data-inbox-search="" />
              {query ? (
                <button type="button" className="grid size-9 place-items-center rounded-full hover:bg-muted" aria-label={t("clear")} onClick={() => set({ q: null })}>
                  <X aria-hidden="true" className="size-4" />
                </button>
              ) : null}
            </label>
          </div>
          <div id="inbox-tab-panel" role="tabpanel" aria-labelledby={`inbox-tab-${tab}`}>
          {shown.length === 0 ? (
            <div className="account-card flex flex-wrap items-center justify-between gap-3" data-empty="no-match">
              <p className="text-[0.875rem] text-muted-foreground">{t("noMatch")}</p>
              <Button type="button" variant="outline" className="h-10" onClick={() => set({ q: null, tab: null })}>
                {t("showAll")}
              </Button>
            </div>
          ) : (
            <ul className="account-card inbox-list" aria-label={t("listLabel")} data-threads={shown.length}>
              {shown.map((thread) => {
                const last = thread.messages.at(-1)
                const person = staffOf(thread.assigneeId)
                const trip = titleOf(thread.bookingId)
                return (
                  <li key={thread.id} className={cn("inbox-row", thread.unreadByCustomer && "inbox-row-unread")} data-thread={thread.id} data-unread={thread.unreadByCustomer ? "" : undefined}>
                    <span className="inbox-dot" aria-hidden="true" />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/avatar/${encodeURIComponent(person?.seed ?? thread.assigneeId)}.svg`} alt="" width={40} height={40} className="size-10 shrink-0 rounded-full bg-muted" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <IntentLink href={`/account/messages/${thread.id}` as never} className="inbox-link" dir="auto">
                          {thread.subject}
                          {thread.unreadByCustomer ? <span className="sr-only">{t("unreadSr")}</span> : null}
                        </IntentLink>
                        <time className="shrink-0 text-xs text-muted-foreground" dateTime={lastOf(thread)}>
                          {now === null ? formatInstant(locale, lastOf(thread), { dateStyle: "medium" }) : formatTimeAgo(locale, lastOf(thread), now)}
                        </time>
                      </div>
                      <p className="truncate text-[0.8125rem] text-muted-foreground">
                        {last?.from === "customer" ? `${t("you")}: ` : person ? `${person.name}: ` : ""}
                        {/* A message in the other language keeps its own direction beside the name (P6b). */}
                        <bdi dir="auto">{last?.body}</bdi>
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        {thread.unreadByCustomer ? <span className="account-chip bg-primary-soft text-primary-text">{t("newReply")}</span> : null}
                        <span className={cn("account-chip", thread.status === "resolved" ? "bg-muted text-muted-foreground" : thread.status === "waiting" ? "bg-warning-soft text-warning-text" : "bg-lapis-soft text-lapis-text")}>{t(`status.${thread.status}`)}</span>
                        <span className="account-chip bg-muted text-muted-foreground">{trip ?? t(`topics.${thread.topic}`)}</span>
                        {thread.unreadByStaff ? (
                          <span className="inline-flex items-center gap-1 text-[0.6875rem] text-muted-foreground" data-unseen-by-team="">
                            <Eye aria-hidden="true" className="size-3.5" />
                            {t("notSeen")}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          </div>
        </>
      ) : null}
    </div>
  )
}

function Skeleton() {
  return (
    <div className="account-page">
      <Bone className="h-16 w-full max-w-lg" />
      <Bone className="h-11 w-full max-w-2xl" />
      <Bone className="h-96 w-full" />
    </div>
  )
}

/** §9.9's inbox: every conversation, about a trip or general, unread both ways, searchable. */
export function InboxPage({ initial }: { initial: Record<"tab" | "q", string | null> }) {
  return <AccountGate skeleton={<Skeleton />}>{(rows, customerId) => <Inbox rows={rows} customerId={customerId} initial={initial} />}</AccountGate>
}
