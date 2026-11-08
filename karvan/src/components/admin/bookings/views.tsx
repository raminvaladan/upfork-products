"use client"

import { CalendarDays, KanbanSquare, List, Plus } from "lucide-react"
import { useTranslations } from "next-intl"

import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { hrefFor, routeById } from "@/config/routes"

// Apart from the list page, so the calendar and the board don't load the DataTable (TanStack Table and Virtual, 39.9 KB) to draw two links.

/** The console's three ways to look at bookings, as links: the list, the calendar and the board. */
export function BookingsViews({ current }: { current: "list" | "calendar" | "board" }) {
  const t = useTranslations("adminBookings.views")
  const items = [
    { id: "list", route: "admin.bookings", Icon: List },
    { id: "calendar", route: "admin.bookings.calendar", Icon: CalendarDays },
    { id: "board", route: "admin.bookings.board", Icon: KanbanSquare },
  ] as const
  return (
    <nav className="ops-switch" aria-label={t("label")}>
      {items.map((item) => (
        <IntentLink key={item.id} href={hrefFor(routeById(item.route)) as never} className="ops-switch-item" aria-current={item.id === current ? "page" : undefined} data-bookings-view={item.id}>
          <item.Icon aria-hidden="true" className="size-4" />
          <span>{t(item.id)}</span>
        </IntentLink>
      ))}
    </nav>
  )
}

export function NewBookingButton() {
  const t = useTranslations("adminBookings.list")
  return (
    <Button render={<IntentLink href={hrefFor(routeById("admin.bookings.new")) as never} />} nativeButton={false} data-new-booking="">
      <Plus aria-hidden="true" className="size-4" />
      {t("new")}
    </Button>
  )
}
