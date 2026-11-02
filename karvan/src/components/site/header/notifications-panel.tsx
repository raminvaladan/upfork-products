"use client"

import { BellOff, CalendarCheck, CreditCard, Percent, Settings2, Sparkles } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"

import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useMarkNotificationsRead, useNotifications } from "@/lib/api/hooks"
import { DEMO_TRAVELER_ID } from "@/lib/api/people"
import { useNow } from "@/lib/clock-react"
import { formatTimeAgo } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

const KINDS = ["all", "booking", "payment", "deal"] as const
type Kind = (typeof KINDS)[number]
const ICONS = { booking: CalendarCheck, payment: CreditCard, deal: Percent, system: Sparkles }

/** §12 row 19: grouped by kind in tabs, each row goes somewhere, one click marks them read, and the settings are a click away. Reads the book, on intent. */
export function NotificationsPanel({ onClose }: { onClose: () => void }) {
  const t = useTranslations("popovers.notifications")
  const locale = useLocale() as Locale
  const now = useNow()
  const [tab, setTab] = useState<Kind>("all")
  const { data, isPending, isError, refetch } = useNotifications(DEMO_TRAVELER_ID)
  const markRead = useMarkNotificationsRead()
  const items = data?.items ?? []
  const unread = items.filter((item) => !item.read).length
  const shown = items.filter((item) => tab === "all" || item.kind === tab).slice(0, 8)

  return (
    <div className="flex flex-col gap-2.5" data-notifications-panel="">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold">{t("title", { count: unread })}</h3>
        <Button size="sm" variant="ghost" disabled={unread === 0} onClick={() => markRead.mutate({ recipientId: DEMO_TRAVELER_ID })}>
          {t("markAll")}
        </Button>
      </div>
      <Tabs value={tab} onValueChange={(value) => setTab(value as Kind)}>
        <TabsList className="w-full">
          {KINDS.map((kind) => (
            <TabsTrigger key={kind} value={kind} className="flex-1 text-xs">
              {t(`tabs.${kind}`)}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      {isPending ? (
        <div className="flex flex-col gap-2">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center gap-2 py-4 text-center text-sm">
          <p>{t("loadFailed")}</p>
          <Button size="sm" variant="outline" onClick={() => void refetch()}>
            {t("retry")}
          </Button>
        </div>
      ) : shown.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-6 text-center text-sm text-muted-foreground">
          <BellOff aria-hidden="true" className="size-6" />
          {t("empty")}
        </div>
      ) : (
        <ul className="-mx-1 flex max-h-80 flex-col gap-0.5 overflow-y-auto" data-lenis-prevent="">
          {shown.map((item) => {
            const Icon = ICONS[item.kind]
            return (
              <li key={item.id}>
                <IntentLink href={item.href} onClick={onClose} className="flex items-start gap-2.5 rounded-control p-2 transition-colors duration-150 hover:bg-muted">
                  <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", item.read ? "bg-muted text-muted-foreground" : "bg-primary-soft text-primary-soft-foreground")}>
                    <Icon aria-hidden="true" className="size-4" />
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
      <div className="flex items-center justify-between gap-2 border-t pt-2">
        <IntentLink href="/account/notifications" onClick={onClose} className="text-[0.8125rem] font-medium text-primary-text underline-offset-2 hover:underline">
          {t("viewAll")}
        </IntentLink>
        <IntentLink href="/account/settings/preferences" onClick={onClose} className="flex items-center gap-1.5 text-[0.8125rem] text-muted-foreground underline-offset-2 hover:underline">
          <Settings2 aria-hidden="true" className="size-3.5" />
          {t("preferences")}
        </IntentLink>
      </div>
    </div>
  )
}
