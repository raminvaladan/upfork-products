"use client"

import { Check, Plus } from "lucide-react"
import { useTranslations } from "next-intl"

import { KarvanImage } from "@/components/media/karvan-image"
import { useMoney } from "@/components/site/use-money"
import { cn } from "@/lib/utils"

import { useBookingData, useBookingDraft } from "./booking-store"

/** Optional extras with their prices (§12 row 30). The same switch as the widget's: add one here and the total there moves. */
export function ExtrasGrid() {
  const t = useTranslations("tour.booking")
  const money = useMoney()
  const { extras } = useBookingData()
  const extraIds = useBookingDraft((state) => state.extraIds)
  const toggle = useBookingDraft((state) => state.toggleExtra)
  return (
    <ul className="tour-extras" data-extras-grid="">
      {extras.map((extra) => {
        const on = extraIds.includes(extra.id)
        const Icon = on ? Check : Plus
        return (
          <li key={extra.id} className={cn("tour-extra", on && "tour-extra-on")} data-extra={extra.id}>
            <div className="relative size-20 shrink-0 overflow-hidden rounded-control">
              <KarvanImage id={extra.photoId} alt="" sizes="80px" ratio="fill" className="absolute inset-0" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <h4 className="text-sm font-medium">{extra.name}</h4>
              <p className="line-clamp-2 text-xs text-muted-foreground">{extra.description}</p>
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
                <p className="text-[0.8125rem] font-semibold">
                  {money(extra.price, { compact: true })}{" "}
                  <span className="text-xs font-normal text-muted-foreground">
                    {t(extra.unit === "per_person" ? "perPerson" : "perBooking")}
                  </span>
                </p>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(extra.id)}
                  className="filter-chip min-h-11 gap-1.5 px-3"
                  aria-label={t(on ? "extraRemove" : "extraAdd", { name: extra.name })}
                  data-extra-toggle={extra.id}
                >
                  <Icon aria-hidden="true" className={cn("size-4", on && "text-primary-text")} />
                  {on ? t("extraAdded") : t("extraAddShort")}
                </button>
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
