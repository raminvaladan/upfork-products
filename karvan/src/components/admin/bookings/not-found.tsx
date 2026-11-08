"use client"

import { useTranslations } from "next-intl"

import { IntentLink } from "@/components/site/intent-link"
import { Button } from "@/components/ui/button"
import { hrefFor, routeById } from "@/config/routes"

/** The designed answer for a well-formed reference no booking has (DECISIONS P7b.9): a malformed one never gets this far, the server 404s it. */
export function NotFound({ reference }: { reference: string }) {
  const t = useTranslations("adminBookings.detail")
  return (
    <div className="ops-not-found" role="status" data-booking-not-found={reference}>
      <p className="ops-not-found-mark" aria-hidden="true">
        {"?"}
      </p>
      <h2 className="type-h3">{t("notFoundTitle")}</h2>
      <p className="max-w-md text-[0.875rem] text-muted-foreground">{t("notFoundBody", { ref: reference })}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button render={<IntentLink href={hrefFor(routeById("admin.bookings")) as never} />} nativeButton={false}>
          {t("notFoundList")}
        </Button>
        <Button variant="outline" render={<IntentLink href={hrefFor(routeById("admin.bookings.new")) as never} />} nativeButton={false}>
          {t("notFoundNew")}
        </Button>
      </div>
    </div>
  )
}
