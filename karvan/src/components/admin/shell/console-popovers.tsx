"use client"

import { AtSign, BellOff, CalendarCheck, Check, CreditCard, HandCoins, Percent, Settings2, Sparkles } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"
import { toast } from "sonner"

import { PopoverFrame } from "@/components/site/header/popover-frame"
import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useApproveRefund, useMarkStaffRead, useStaffInbox } from "@/lib/api/console-hooks"
import { useNow } from "@/lib/clock-react"
import { formatMoney } from "@/lib/currency"
import { formatNumber, formatTimeAgo } from "@/lib/format"
import { separator, type Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"
import type { PopoverName } from "@/stores/shell-ui"

import { useStaffId } from "./top-bar"

const TABS = ["all", "mentions", "system"] as const
type Tab = (typeof TABS)[number]
const ICONS = { booking: CalendarCheck, payment: CreditCard, deal: Percent, system: Sparkles }

/**
 * The console's notifications (§10.1): All, Mentions and System. Refund requests wait on a decision at the top of All, and "Approve refund"
 * writes the refunds row through the book, the same row P7e's queue and the traveler's tracker read (P6b); the bell's count drops with it.
 */
function InboxPanel({ onClose }: { onClose: () => void }) {
  const t = useTranslations("adminInbox")
  const locale = useLocale() as Locale
  const now = useNow()
  const staffId = useStaffId()
  const [tab, setTab] = useState<Tab>("all")
  const { data, isPending, isError, refetch } = useStaffInbox(staffId)
  const approve = useApproveRefund()
  const markRead = useMarkStaffRead()
  const [approving, setApproving] = useState<string | null>(null)
  const items = (data?.items ?? []).filter((item) => tab === "all" || (tab === "system" && item.kind === "system"))
  const shown = items.slice(0, 12)
  const n = (value: number) => formatNumber(locale, value)

  return (
    <div className="flex flex-col gap-2.5" data-console-inbox="">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{t("title")}</h3>
        <Button size="sm" variant="ghost" disabled={!data || data.unread === 0 || markRead.isPending} onClick={() => markRead.mutate({ staffId })} data-inbox-mark-all="">
          {t("markAll")}
        </Button>
      </div>
      <div role="tablist" aria-label={t("tabsLabel")} className="console-inbox-tabs">
        {TABS.map((id) => {
          const count = id === "all" ? (data ? data.unread + data.decisions.length : 0) : id === "mentions" ? (data?.mentions.length ?? 0) : (data?.items.filter((item) => item.kind === "system" && !item.read).length ?? 0)
          return (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className="console-inbox-tab" onClick={() => setTab(id)} data-inbox-tab={id}>
              {t(`tabs.${id}`)}
              {count > 0 ? <span className="console-inbox-tab-count">{n(count)}</span> : null}
            </button>
          )
        })}
      </div>
      {isPending ? (
        <div className="flex flex-col gap-2" aria-hidden="true">
          <Skeleton className="h-20" />
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center gap-2 py-4 text-center text-sm" role="alert" data-inbox-state="error">
          <p>{t("loadFailed")}</p>
          <Button size="sm" variant="outline" onClick={() => void refetch()}>
            {t("retry")}
          </Button>
        </div>
      ) : tab === "mentions" ? (
        data && data.mentions.length > 0 ? (
          <ul className="-mx-1 flex max-h-96 flex-col gap-0.5 overflow-y-auto" data-lenis-prevent="">
            {data.mentions.map((mention) => (
              <li key={`${mention.bookingId}:${mention.note.createdAt}`} data-inbox-mention={mention.bookingId}>
                <IntentLink href={`/admin/bookings/${mention.bookingId}` as never} onClick={onClose} className="flex items-start gap-2.5 rounded-control p-2 transition-colors duration-150 hover:bg-muted">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-lapis-soft text-lapis-text" aria-hidden="true">
                    <AtSign className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1 text-[0.8125rem]">
                    <span className="block font-semibold">{t("mentioned", { who: mention.author?.name[locale] ?? "", ref: mention.bookingId })}</span>
                    <span className="line-clamp-2 block text-xs text-muted-foreground">{mention.note.body[locale]}</span>
                  </span>
                </IntentLink>
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-2 px-3 py-6 text-center" data-inbox-state="empty-mentions">
            <span className="grid size-10 place-items-center rounded-full bg-muted text-muted-foreground" aria-hidden="true">
              <AtSign className="size-5" />
            </span>
            <p className="text-sm font-medium">{t("mentionsEmpty")}</p>
            <p className="max-w-xs text-xs leading-snug text-muted-foreground">{t("mentionsEmptyBody")}</p>
          </div>
        )
      ) : (
        <>
          {tab === "all" && data && data.decisions.length > 0 ? (
            <section aria-labelledby="inbox-decisions" className="console-inbox-decisions" data-inbox-decisions={data.decisions.length}>
              <h4 id="inbox-decisions" className="text-xs font-semibold text-muted-foreground">
                {t("decisions", { count: data.decisions.length })}
              </h4>
              <ul className="flex flex-col gap-1.5">
                {data.decisions.slice(0, 3).map(({ refund, customerName }) => (
                  <li key={refund.id} className="console-inbox-decision" data-inbox-refund={refund.id}>
                    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-warning-soft text-warning-text" aria-hidden="true">
                      <HandCoins className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1 basis-40">
                      <span className="block text-[0.8125rem] font-semibold">{t("refundTitle", { amount: formatMoney(locale, refund.amountCents, { currency: "USD", precise: true }) })}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        <bdi dir="ltr">{refund.bookingId}</bdi>
                        {customerName ? `${separator(locale)}${customerName[locale]}` : ""}
                      </span>
                    </span>
                    <span className="ms-auto flex shrink-0 items-center gap-1">
                      <IntentLink href={`/admin/refunds` as never} onClick={onClose} className="console-inbox-link">
                        {t("review")}
                      </IntentLink>
                      <Button
                        size="sm"
                        disabled={approving !== null}
                        onClick={() => {
                          setApproving(refund.id)
                          approve.mutate(
                            { refundId: refund.id, staffId },
                            {
                              onSuccess: () => toast.success(t("approved", { ref: refund.bookingId })),
                              onError: () => toast.error(t("approveFailed")),
                              onSettled: () => setApproving(null),
                            },
                          )
                        }}
                        data-inbox-approve={refund.id}
                      >
                        <Check aria-hidden="true" className="size-3.5" />
                        {approving === refund.id ? t("approving") : t("approve")}
                      </Button>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {shown.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-6 text-center text-sm text-muted-foreground" data-inbox-state="empty">
              <BellOff aria-hidden="true" className="size-6" />
              {t("empty")}
            </div>
          ) : (
            <ul className="-mx-1 flex max-h-80 flex-col gap-0.5 overflow-y-auto" data-lenis-prevent="">
              {shown.map((item) => {
                const Icon = ICONS[item.kind]
                return (
                  <li key={item.id}>
                    <IntentLink
                      href={item.href as never}
                      onClick={() => {
                        if (!item.read) markRead.mutate({ staffId, ids: [item.id] })
                        onClose()
                      }}
                      className="flex items-start gap-2.5 rounded-control p-2 transition-colors duration-150 hover:bg-muted"
                      data-inbox-item={item.id}
                    >
                      <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", item.read ? "bg-muted text-muted-foreground" : "bg-primary-soft text-primary-soft-foreground")} aria-hidden="true">
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn("block truncate text-[0.8125rem]", !item.read && "font-semibold")}>{item.title[locale]}</span>
                        <span className="line-clamp-2 block text-xs leading-snug text-muted-foreground">{item.body[locale]}</span>
                        {now ? <span className="mt-0.5 block text-[0.6875rem] text-muted-foreground">{formatTimeAgo(locale, item.createdAt, now)}</span> : null}
                      </span>
                      {item.read ? null : <span aria-label={t("unread")} className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />}
                    </IntentLink>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
      <div className="flex items-center justify-between gap-2 border-t pt-2">
        <span className="text-xs text-muted-foreground">{data ? t("summary", { count: data.items.length }) : " "}</span>
        <IntentLink href="/admin/settings/notifications" onClick={onClose} className="flex items-center gap-1.5 text-[0.8125rem] text-muted-foreground underline-offset-2 hover:underline">
          <Settings2 aria-hidden="true" className="size-3.5" />
          {t("settings")}
        </IntentLink>
      </div>
    </div>
  )
}

export function ConsolePopovers({ name, anchor, onClose }: { name: PopoverName; anchor: HTMLElement; onClose: () => void }) {
  const t = useTranslations("adminInbox")
  if (name !== "consoleInbox") return null
  return (
    <PopoverFrame anchor={anchor} onClose={onClose} name={name} label={t("title")} className="w-[28rem]">
      <InboxPanel onClose={onClose} />
    </PopoverFrame>
  )
}
