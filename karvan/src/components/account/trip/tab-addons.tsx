"use client"

import { Check, Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import { useState } from "react"
import { toast } from "sonner"

import { Bone, useAccountMoney } from "@/components/account/parts"
import { KarvanImage } from "@/components/media/karvan-image"
import { Button } from "@/components/ui/button"
import { bookingsApi } from "@/lib/api/bookings"
import { amendSchedule, requote } from "@/lib/pricing"
import { formatDay } from "@/lib/format"

import type { TripTabProps } from "./tab-props"

const ORDER = ["insurance", "transfer", "activity", "upgrade", "night"] as const

/**
 * §9.3's Add-ons: the tour's real extras from the seed, each priced for this party by `requote` (the booking's own lines plus the extra,
 * taxes included), so the button says exactly what the booking will add. The difference joins the next open payment.
 */
export default function AddonsTab({ trip, customerId, today, resource, resourceFailed, locale }: TripTabProps) {
  const t = useTranslations("account.trip.addons")
  const { money } = useAccountMoney()
  const [busy, setBusy] = useState<string | null>(null)
  if (resourceFailed) return <p className="account-card text-sm text-muted-foreground" role="alert">{t("failed")}</p>
  if (!resource) return <Bone className="h-72 rounded-card" />
  const { booking } = trip
  const units = Object.fromEntries(resource.extras.map((extra) => [extra.id, extra.unit])) as Record<string, "per_person" | "per_booking">
  const on = new Set(booking.lines.flatMap((line) => (line.extraId ? [line.extraId] : [])))
  const open = trip.phase === "upcoming"
  const extras = [...resource.extras].sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type))
  const insured = resource.extras.some((extra) => extra.type === "insurance" && on.has(extra.id))
  const add = async (id: string, amount: string) => {
    setBusy(id)
    try {
      await bookingsApi.addExtra(booking.id, customerId, id)
      toast.success(t("added", { amount }))
    } catch {
      toast.error(t("addFailed"))
    } finally {
      setBusy(null)
    }
  }
  return (
    <div className="grid grid-cols-1 gap-4" data-addons={extras.length}>
      <p className="text-[0.875rem] text-muted-foreground">{open ? t("lead") : t("closed")}</p>
      <ul className="grid grid-cols-1 gap-3">
        {extras.map((extra) => {
          const added = on.has(extra.id)
          // One insurance per booking: with a level on, the others say so rather than offering a second policy.
          const covered = !added && extra.type === "insurance" && insured
          const priced = requote(booking.lines, units, { addExtras: [{ id: extra.id, name: { en: extra.name, fa: extra.name }, priceCents: extra.price, unit: extra.unit }] })
          const diff = priced.totalCents - booking.totalCents
          const due = amendSchedule(booking.schedule, trip.money.paidCents, priced.totalCents, today).schedule.at(-1)?.dueDate ?? today
          return (
            <li key={extra.id} className="account-card account-addon" data-addon={extra.id} data-added={added ? "" : undefined}>
              <KarvanImage id={extra.photoId} alt="" sizes="160px" ratio="4 / 3" className="account-addon-photo" />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-primary-text">{t(`types.${extra.type}`)}</p>
                <h3 className="text-[0.9375rem] font-semibold">{extra.name}</h3>
                <p className="mt-1 text-[0.8125rem] text-muted-foreground">{extra.description}</p>
                {!added && !covered && open ? <p className="mt-1.5 text-xs text-muted-foreground">{t("priceNote", { unit: t(`units.${extra.unit}`), amount: money(diff), date: formatDay(locale, due) })}</p> : null}
              </div>
              <div className="account-addon-action">
                {added ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success-soft px-3 py-1.5 text-[0.8125rem] font-medium text-success-text" data-addon-added="">
                    <Check aria-hidden="true" className="size-4" />
                    {t("onTrip")}
                  </span>
                ) : covered ? (
                  <span className="text-[0.8125rem] text-muted-foreground" data-addon-covered="">
                    {t("covered")}
                  </span>
                ) : open ? (
                  <Button type="button" variant="outline" className="h-11 whitespace-nowrap" disabled={busy !== null} aria-busy={busy === extra.id || undefined} onClick={() => void add(extra.id, money(diff))} data-addon-add={diff}>
                    <Plus aria-hidden="true" className="size-4" />
                    {t("add", { amount: money(diff) })}
                  </Button>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
