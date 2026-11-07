"use client"

import { BadgePercent, BellOff, CalendarCheck, CheckCheck, CreditCard, Lock, Moon, ShieldCheck } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"
import { toast } from "sonner"

import { Toggle } from "@/components/account/kit"
import { AccountGate, AccountPageHead, Bone, EmptyState } from "@/components/account/parts"
import { IntentLink } from "@/components/site/intent-link"
import { PillTabs } from "@/components/site/pill-tabs"
import { MiniSelect } from "@/components/site/tours/mini-select"
import { Button } from "@/components/ui/button"
import { NOTIFY_CHANNELS, NOTIFY_LOCKED, NOTIFY_TOPICS, notifyMatrixOf, QUIET_DEFAULT, type NotifyChannel, type NotifyTopic } from "@/lib/account/programme"
import type { AccountRows } from "@/lib/account/rows"
import { myKarvanApi } from "@/lib/api/people"
import { patchPreferences } from "@/lib/auth/customer-patch"
import { useNow } from "@/lib/clock-react"
import { formatNumber } from "@/lib/format"
import { intlTag, type Locale } from "@/lib/i18n/locales"
import type { Notification } from "@/lib/schemas/content"
import { useUrlFilters } from "@/lib/site/use-url-filters"
import { cn } from "@/lib/utils"

const TABS = ["all", "booking", "payment", "deal", "system"] as const
type Tab = (typeof TABS)[number]
const isTab = (value: string | null): value is Tab => TABS.includes(value as Tab)
const ICONS = { booking: CalendarCheck, payment: CreditCard, deal: BadgePercent, system: ShieldCheck }
const HOURS = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, "0")}:00`)
const PAGE = 15
/** "22:00" in the page's digits: the stored value stays Latin, the label is the reader's. */
const hourLabel = (hour: string, locale: Locale) => hour.replace(/\d/g, (digit) => formatNumber(locale, Number(digit)))

/**
 * The day a notification belongs to in the reader's own calendar and time zone (§9.10): the browser's zone, not the operator's, so
 * "Today" is the reader's today. Account pages draw after the session is read, so there's no server rendering to disagree with.
 */
function dayKey(instant: string) {
  const date = new Date(instant)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
}
function dayLabel(key: string, now: number, locale: Locale, words: { today: string; yesterday: string }) {
  const today = dayKey(new Date(now).toISOString())
  const yesterday = dayKey(new Date(now - 86_400_000).toISOString())
  if (key === today) return words.today
  if (key === yesterday) return words.yesterday
  const [year, month, day] = key.split("-").map(Number) as [number, number, number]
  return new Intl.DateTimeFormat(intlTag(locale), { weekday: "long", day: "numeric", month: "long", year: year === new Date(now).getFullYear() ? undefined : "numeric" }).format(new Date(year, month - 1, day))
}
const timeOf = (instant: string, locale: Locale) => new Intl.DateTimeFormat(intlTag(locale), { hour: "numeric", minute: "2-digit" }).format(new Date(instant))

function Centre({ rows, customerId, initial }: { rows: AccountRows; customerId: string; initial: { tab: string | null } }) {
  const t = useTranslations("account.notifications")
  const locale = useLocale() as Locale
  const now = useNow()
  const [values, set] = useUrlFilters(["tab"] as const, initial)
  const tab: Tab = isTab(values.tab) ? values.tab : "all"
  const [busy, setBusy] = useState(false)
  const all = [...rows.notifications].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const shown = all.filter((item) => tab === "all" || item.kind === tab)
  const unread = shown.filter((item) => !item.read).length
  // The latest first, a page at a time: seventy at once made the phone's page eleven thousand pixels tall, the settings below out of reach.
  const [limit, setLimit] = useState(PAGE)
  const groups = new Map<string, Notification[]>()
  for (const item of shown.slice(0, limit)) groups.set(dayKey(item.createdAt), [...(groups.get(dayKey(item.createdAt)) ?? []), item])
  const counts = Object.fromEntries(TABS.map((id) => [id, all.filter((item) => !item.read && (id === "all" || item.kind === id)).length])) as Record<Tab, number>
  return (
    <section className="grid grid-cols-1 gap-3" aria-labelledby="centre-title" data-centre={shown.length}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="centre-title" className="type-h3">
          {t("centre")}
        </h2>
        <Button
          type="button"
          variant="outline"
          className="h-10"
          disabled={unread === 0 || busy}
          aria-busy={busy || undefined}
          onClick={async () => {
            setBusy(true)
            try {
              const done = await myKarvanApi.markRead(customerId, shown.filter((item) => !item.read).map((item) => item.id))
              toast.success(t("allRead", { count: done }))
            } catch {
              toast.error(t("failed"))
            } finally {
              setBusy(false)
            }
          }}
          data-mark-all=""
        >
          <CheckCheck aria-hidden="true" className="size-4" />
          {t("markAll")}
        </Button>
      </div>
      <PillTabs
        idPrefix="ntf-tab"
        label={t("tabsLabel")}
        value={tab}
        onChange={(id) => set({ tab: id === "all" ? null : id })}
        tabs={TABS.map((id) => ({ id, label: <span className="inline-flex items-center gap-1.5">{t(`tabs.${id}`)}{counts[id] ? <span className="account-count">{formatNumber(locale, counts[id])}</span> : null}</span> }))}
        className="max-w-full overflow-x-auto"
      />
      <div id="ntf-tab-panel" role="tabpanel" aria-labelledby={`ntf-tab-${tab}`}>
        {shown.length === 0 ? (
          <div className="account-card">
            <EmptyState illustration="lighthouse" name="notifications" title={t("empty.title")} body={tab === "all" ? t("empty.body") : t("empty.kind")} />
          </div>
        ) : now === null ? (
          <Bone className="h-96 w-full" />
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {[...groups.entries()].map(([key, items]) => (
              <section key={key} aria-labelledby={`day-${key}`} className="grid gap-1.5" data-day={key}>
                <h3 id={`day-${key}`} className="text-[0.8125rem] font-semibold text-muted-foreground">
                  {dayLabel(key, now, locale, { today: t("today"), yesterday: t("yesterday") })}
                </h3>
                <ul className="account-card inbox-list">
                  {items.map((item) => {
                    const Icon = ICONS[item.kind]
                    return (
                      <li key={item.id} className={cn("inbox-row", !item.read && "inbox-row-unread")} data-notification={item.id} data-unread={item.read ? undefined : ""}>
                        <span className="inbox-dot" aria-hidden="true" />
                        <span className="earn-icon size-9" aria-hidden="true">
                          <Icon className="size-4" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                            <IntentLink
                              href={item.href as never}
                              className="inbox-link"
                              onClick={() => {
                                if (!item.read) void myKarvanApi.markRead(customerId, [item.id]).catch(() => undefined)
                              }}
                            >
                              {item.title[locale]}
                              {!item.read ? <span className="sr-only">{t("unreadSr")}</span> : null}
                            </IntentLink>
                            <time className="shrink-0 text-xs text-muted-foreground" dateTime={item.createdAt}>
                              {timeOf(item.createdAt, locale)}
                            </time>
                          </div>
                          <p className="text-[0.8125rem] text-muted-foreground">{item.body[locale]}</p>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </section>
            ))}
            {shown.length > limit ? (
              <Button type="button" variant="outline" className="h-11 justify-self-center" onClick={() => setLimit(limit + PAGE * 2)} data-show-older="">
                {t("older", { count: shown.length - limit })}
              </Button>
            ) : null}
          </div>
        )}
      </div>
    </section>
  )
}

/**
 * The preferences matrix (§9.10, row 39): six topics by four channels, saved as each switch moves (nothing to submit), and quiet hours.
 * A table from 48rem; on a phone each topic is a card of four labelled switches, so Persian's longer words never squeeze a column
 * (LESSONS P6b.7). Security by e-mail stays on. The demo sends nothing, and the section says it in its first sentence.
 */
function Preferences({ rows }: { rows: AccountRows }) {
  const t = useTranslations("account.notifications.prefs")
  const locale = useLocale() as Locale
  const customer = rows.customer
  const matrix = notifyMatrixOf(customer?.preferences.notify)
  const quiet = customer?.preferences.notify?.quiet ?? QUIET_DEFAULT
  const locked = (topic: NotifyTopic, channel: NotifyChannel) => NOTIFY_LOCKED.some(([a, b]) => a === topic && b === channel)
  const save = (next: { matrix?: typeof matrix; quiet?: typeof quiet }) => {
    if (!customer) return
    try {
      patchPreferences(customer, { notify: { matrix: next.matrix ?? matrix, quiet: next.quiet ?? quiet } })
      toast.success(t("saved"), { id: "notify-saved" })
    } catch {
      toast.error(t("failed"))
    }
  }
  const flip = (topic: NotifyTopic, channel: NotifyChannel, on: boolean) => save({ matrix: { ...matrix, [topic]: { ...matrix[topic], [channel]: on } } })
  const cell = (topic: NotifyTopic, channel: NotifyChannel) => (
    <Toggle checked={matrix[topic][channel]} disabled={locked(topic, channel)} onChange={(on) => flip(topic, channel, on)} label={t("cell", { topic: t(`topics.${topic}.name`), channel: t(`channels.${channel}`) })} data-matrix={`${topic}-${channel}`} />
  )
  return (
    <section className="grid grid-cols-1 gap-3" aria-labelledby="prefs-title" data-notify-prefs="">
      <div>
        <h2 id="prefs-title" className="type-h3">
          {t("title")}
        </h2>
        <p className="mt-0.5 max-w-prose text-[0.8125rem] text-muted-foreground">{t("lead")}</p>
      </div>
      <p className="account-card flex items-start gap-2 text-[0.8125rem]" data-demo-sends-nothing="">
        <BellOff aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary-text" />
        {t("demo")}
      </p>
      <div className="account-card tx-card matrix-wide">
        <table className="matrix-table">
          <caption className="sr-only">{t("caption")}</caption>
          <thead>
            <tr>
              <th scope="col">{t("topic")}</th>
              {NOTIFY_CHANNELS.map((channel) => (
                <th key={channel} scope="col">
                  {t(`channels.${channel}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {NOTIFY_TOPICS.map((topic) => (
              <tr key={topic}>
                <th scope="row">
                  <span className="block font-medium">{t(`topics.${topic}.name`)}</span>
                  <span className="block text-xs font-normal text-muted-foreground">{t(`topics.${topic}.what`)}</span>
                </th>
                {NOTIFY_CHANNELS.map((channel) => (
                  <td key={channel}>
                    <span className="grid place-items-center">{cell(topic, channel)}</span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="matrix-cards">
        {NOTIFY_TOPICS.map((topic) => (
          <li key={topic} className="account-card grid content-start gap-3" data-matrix-card={topic}>
            <div>
              <h3 className="text-[0.9375rem] font-semibold">{t(`topics.${topic}.name`)}</h3>
              <p className="text-xs text-muted-foreground">{t(`topics.${topic}.what`)}</p>
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              {NOTIFY_CHANNELS.map((channel) => (
                <div key={channel} className="flex items-center justify-between gap-2">
                  <span className="text-[0.8125rem]">{t(`channels.${channel}`)}</span>
                  {cell(topic, channel)}
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>
      <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
        <Lock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        {t("locked")}
      </p>
      <div className="account-card grid content-start gap-3" data-quiet={quiet.on ? "on" : "off"}>
        <div className="flex items-center justify-between gap-3">
          <span id="quiet-label" className="flex items-start gap-2">
            <Moon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary-text" />
            <span>
              <span className="block text-[0.9375rem] font-semibold">{t("quiet.title")}</span>
              <span className="block text-[0.8125rem] text-muted-foreground">{t("quiet.lead")}</span>
            </span>
          </span>
          <Toggle checked={quiet.on} onChange={(on) => save({ quiet: { ...quiet, on } })} label={t("quiet.title")} describedBy="quiet-label" data-quiet-toggle="" />
        </div>
        {quiet.on ? (
          <div className="flex flex-wrap items-center gap-2">
            <MiniSelect label={t("quiet.from")} prefix={t("quiet.fromPrefix")} value={quiet.from} options={HOURS.map((id) => ({ id, label: hourLabel(id, locale) }))} onChange={(from) => save({ quiet: { ...quiet, from } })} className="w-40" align="start" />
            <MiniSelect label={t("quiet.to")} prefix={t("quiet.toPrefix")} value={quiet.to} options={HOURS.map((id) => ({ id, label: hourLabel(id, locale) }))} onChange={(to) => save({ quiet: { ...quiet, to } })} className="w-40" align="start" />
            <span className="text-xs text-muted-foreground">{t("quiet.zone")}</span>
          </div>
        ) : null}
      </div>
    </section>
  )
}

function Notifications({ rows, customerId, initial }: { rows: AccountRows; customerId: string; initial: { tab: string | null } }) {
  const t = useTranslations("account.notifications")
  return (
    <div className="account-page" data-notifications-page="">
      <AccountPageHead title={t("title")} lead={t("lead")} />
      <Centre rows={rows} customerId={customerId} initial={initial} />
      <Preferences rows={rows} />
    </div>
  )
}

function Skeleton() {
  return (
    <div className="account-page">
      <Bone className="h-16 w-full max-w-lg" />
      <Bone className="h-11 w-full max-w-2xl" />
      <Bone className="h-[32rem] w-full" />
    </div>
  )
}

/** §9.10, row 39. */
export function NotificationsPage({ initial }: { initial: { tab: string | null } }) {
  return <AccountGate skeleton={<Skeleton />}>{(rows, customerId) => <Notifications rows={rows} customerId={customerId} initial={initial} />}</AccountGate>
}
