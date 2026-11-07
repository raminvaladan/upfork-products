"use client"

import { useTranslations } from "next-intl"

import { ThreadView } from "@/components/account/thread-view"
import { bookingsApi } from "@/lib/api/bookings"

import type { TripTabProps } from "./tab-props"

/**
 * §9.3's Messages: the trip's thread with its own coordinator. The first message starts the thread, later ones join it. The conversation
 * itself is `ThreadView`, which P6b's thread page shows too (one store, one component).
 */
export default function MessagesTab({ trip, customerId, locale }: TripTabProps) {
  const t = useTranslations("account.trip.messages")
  const coordinator = trip.coordinator
  const thread = trip.thread
  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]" data-messages={thread?.messages.length ?? 0}>
      <ThreadView
        thread={thread}
        person={coordinator}
        locale={locale}
        title={thread ? thread.subject : t("newTitle")}
        send={(body) => (thread ? bookingsApi.reply(thread.id, customerId, body) : bookingsApi.message(trip.booking.id, customerId, { subject: t("subject", { ref: trip.booking.id, title: trip.tour?.title ?? "" }), body, language: locale, topic: "booking" }))}
      />
      <aside className="account-card grid grid-cols-1 content-start gap-3" data-coordinator={coordinator?.id ?? "none"}>
        {coordinator ? (
          <>
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/api/avatar/${encodeURIComponent(coordinator.seed)}.svg`} alt="" width={48} height={48} className="size-12 rounded-full bg-muted" />
              <div className="min-w-0">
                <p className="text-[0.9375rem] font-semibold">{coordinator.name}</p>
                <p className="text-xs text-muted-foreground">{coordinator.title}</p>
              </div>
            </div>
            <p className="text-[0.8125rem] text-muted-foreground">{t("coordinatorNote")}</p>
          </>
        ) : (
          <p className="text-[0.8125rem] text-muted-foreground">{t("noCoordinator")}</p>
        )}
      </aside>
    </div>
  )
}
