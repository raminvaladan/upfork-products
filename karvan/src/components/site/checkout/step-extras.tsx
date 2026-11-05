"use client"

import { Check, Plus, ShieldOff } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"

import { ArrowNext, ArrowPrev } from "@/components/icons/directional"
import { KarvanImage } from "@/components/media/karvan-image"
import { useCurrency } from "@/components/site/use-money"
import { Button } from "@/components/ui/button"
import { exactMoney } from "@/lib/currency"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { TourExtra } from "@/lib/site/tour-page"
import { cn } from "@/lib/utils"

import { useCheckout } from "./checkout-context"

const GROUPS = ["transfer", "upgrade", "night", "activity"] as const

function useExtraPrice(extra: TourExtra) {
  const t = useTranslations("checkout.extras")
  const locale = useLocale() as Locale
  const currency = useCurrency()
  const { party } = useCheckout()
  const seats = party.adults + party.children + party.infants
  const each = exactMoney(locale, extra.price, currency)
  if (extra.unit === "per_booking") return { main: each, note: t("perBooking") }
  return { main: exactMoney(locale, extra.price * seats, currency), note: t("perPerson", { each, seats: formatNumber(locale, seats) }) }
}

/** One add-on: a photo, what it is, what it comes to for this party, and one action. Equal heights: the action sits at the foot of every card, whatever the words above it. */
function ExtraCard({ extra, on, onToggle }: { extra: TourExtra; on: boolean; onToggle: () => void }) {
  const t = useTranslations("checkout.extras")
  const price = useExtraPrice(extra)
  return (
    <li className="checkout-extra" data-extra={extra.id} data-on={on ? "" : undefined}>
      <div className="checkout-extra-photo">
        <KarvanImage id={extra.photoId} alt="" sizes="(min-width: 640px) 12rem, 100vw" ratio="fill" />
      </div>
      <div className="checkout-extra-words">
        <h4 className="text-sm font-semibold">{extra.name}</h4>
        <p className="mt-1 text-[0.8125rem] leading-relaxed text-muted-foreground">{extra.description}</p>
      </div>
      <div className="checkout-extra-action">
        <p className="text-sm font-semibold" data-extra-price={extra.price}>
          {price.main}
        </p>
        <p className="text-xs text-muted-foreground">{price.note}</p>
        <Button type="button" variant={on ? "default" : "outline"} className="mt-2 h-11 w-full gap-1.5" aria-pressed={on} aria-label={on ? t("addedLabel", { name: extra.name }) : t("addLabel", { name: extra.name })} onClick={onToggle} data-extra-toggle={extra.id}>
          {on ? <Check aria-hidden="true" className="size-4" /> : <Plus aria-hidden="true" className="size-4" />}
          {on ? t("added") : t("add")}
        </Button>
      </div>
    </li>
  )
}

/** A tier of insurance, the words exactly as the book has them: nothing here promises more than they do (DECISIONS P2a.11). */
function InsuranceCard({ extra, on, onChoose }: { extra: TourExtra; on: boolean; onChoose: () => void }) {
  const t = useTranslations("checkout.extras")
  const price = useExtraPrice(extra)
  return (
    <li className={cn("checkout-tier", on && "checkout-tier-on")} data-insurance={extra.id} data-on={on ? "" : undefined}>
      <h4 className="text-sm font-semibold">{extra.name}</h4>
      <p className="mt-1 text-xl font-semibold" data-extra-price={extra.price}>
        {price.main}
      </p>
      <p className="text-xs text-muted-foreground">{price.note}</p>
      <p className="mt-2.5 flex-1 text-[0.8125rem] leading-relaxed text-muted-foreground">{extra.description}</p>
      <Button type="button" variant={on ? "default" : "outline"} className="mt-3 h-11 w-full gap-1.5" aria-pressed={on} onClick={onChoose} data-insurance-choose={extra.id}>
        {on ? <Check aria-hidden="true" className="size-4" /> : null}
        {on ? t("chosen") : t("choose")}
      </Button>
    </li>
  )
}

/** §8.15's second step: only what this tour offers, starting from what the link chose. Nothing needs choosing, so Continue is always open, and the total beside it moves as you go. */
export function StepExtras({ embedded }: { embedded?: boolean }) {
  const t = useTranslations("checkout.extras")
  const { extras, extraIds, toggleExtra, setInsurance, go, offer } = useCheckout()
  const insurance = extras.filter((extra) => extra.type === "insurance")
  const chosenInsurance = insurance.find((extra) => extraIds.includes(extra.id))?.id ?? null
  return (
    <div className={cn("flex flex-col gap-8", !embedded && "step-enter")} data-step-body="extras">
      {offer.droppedExtras > 0 && !embedded ? (
        <p className="checkout-note" data-dropped-extras={offer.droppedExtras}>
          {t("dropped", { count: offer.droppedExtras })}
        </p>
      ) : null}
      {insurance.length > 0 ? (
        <section aria-labelledby="extras-insurance" data-extras-group="insurance">
          <h3 id="extras-insurance" className="type-h4">
            {t("groups.insurance")}
          </h3>
          <p className="checkout-hint mt-0.5">{t("insuranceLead")}</p>
          <ul className="checkout-tiers mt-3">
            {insurance.map((extra) => (
              <InsuranceCard key={extra.id} extra={extra} on={chosenInsurance === extra.id} onChoose={() => setInsurance(chosenInsurance === extra.id ? null : extra.id)} />
            ))}
            <li className={cn("checkout-tier", !chosenInsurance && "checkout-tier-on")} data-insurance="none" data-on={!chosenInsurance ? "" : undefined}>
              <h4 className="flex items-center gap-1.5 text-sm font-semibold">
                <ShieldOff aria-hidden="true" className="size-4 text-muted-foreground" />
                {t("noInsurance")}
              </h4>
              <p className="mt-2.5 flex-1 text-[0.8125rem] leading-relaxed text-muted-foreground">{t("noInsuranceBody")}</p>
              <Button type="button" variant={!chosenInsurance ? "default" : "outline"} className="mt-3 h-11 w-full gap-1.5" aria-pressed={!chosenInsurance} onClick={() => setInsurance(null)} data-insurance-choose="none">
                {!chosenInsurance ? <Check aria-hidden="true" className="size-4" /> : null}
                {!chosenInsurance ? t("chosen") : t("choose")}
              </Button>
            </li>
          </ul>
        </section>
      ) : null}
      {GROUPS.map((group) => {
        const list = extras.filter((extra) => extra.type === group)
        if (list.length === 0) return null
        return (
          <section key={group} aria-labelledby={`extras-${group}`} data-extras-group={group}>
            <h3 id={`extras-${group}`} className="type-h4">
              {t(`groups.${group}`)}
            </h3>
            <ul className="checkout-extras mt-3">
              {list.map((extra) => (
                <ExtraCard key={extra.id} extra={extra} on={extraIds.includes(extra.id)} onToggle={() => toggleExtra(extra.id)} />
              ))}
            </ul>
          </section>
        )
      })}
      {embedded ? null : (
        <div className="checkout-actions">
          <Button type="button" variant="outline" className="h-12 gap-2" onClick={() => go("travelers")} data-step-back="">
            <ArrowPrev aria-hidden="true" className="size-4" />
            {t("back")}
          </Button>
          <Button type="button" className="h-12 gap-2 px-6" onClick={() => go("payment")} onPointerEnter={() => void import("./step-payment")} onFocus={() => void import("./step-payment")} data-step-continue="">
            {t("continue")}
            <ArrowNext aria-hidden="true" className="size-4" />
          </Button>
        </div>
      )}
    </div>
  )
}
