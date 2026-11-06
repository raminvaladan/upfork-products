"use client"

import { Settings2 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useSyncExternalStore } from "react"

import { TourMiniList } from "@/components/site/recently-viewed-rail"
import { useShellData } from "@/components/site/shell-context"
import { useTourIndex } from "@/components/site/tour-index"
import { useMoney } from "@/components/site/use-money"
import { IntentLink } from "@/components/site/intent-link"
import { overlayVersion, subscribeOverlay } from "@/lib/api/overlay-store"
import { sessionPerson } from "@/lib/auth/person"
import { BUDGET_RANGE, pickTours, readPreferences, type Preferences } from "@/lib/auth/preferences"
import { separator, type Locale } from "@/lib/i18n/locales"
import { cityById } from "@/lib/site/visitor-cities"
import { useRoleStore } from "@/stores/shell"

/** The signed-in traveler's onboarding answers, from the overlay, re-read when it changes. Null on the server and for anyone without them. */
function usePreferences(account: string | null): Preferences | null {
  const version = useSyncExternalStore(subscribeOverlay, overlayVersion, () => -1)
  if (version < 0 || !account) return null
  return readPreferences(account)
}

/**
 * What onboarding changes on the home (§8.16, DECISIONS P5b.9): a "Picked for you" band right under the hero's strip, greeting the traveler,
 * saying back what they chose, and showing the tours that fit, best first, in the currency they chose. It loads the light tour index only
 * when there's someone to pick for, so a guest's home is the same page it always was. Below the fold at every width, so its arrival moves
 * nothing anyone is looking at.
 */
export function ForYou() {
  const t = useTranslations("home.forYou")
  const locale = useLocale() as Locale
  const role = useRoleStore((state) => state.role)
  const account = useRoleStore((state) => state.account)
  const { people, styles } = useShellData()
  const money = useMoney()
  const prefs = usePreferences(role === "traveler" ? account : null)
  const { data } = useTourIndex({ enabled: prefs !== null })
  if (!prefs) return null
  const picked = data ? pickTours(data.tours, prefs) : null
  const name = (sessionPerson(account)?.name ?? people.traveler.name).split(" ")[0]
  const chips = [
    ...prefs.styles.map((slug) => styles.find((style) => style.slug === slug)?.name).filter((label): label is string => Boolean(label)),
    prefs.budget ? (BUDGET_RANGE[prefs.budget][1] === Infinity ? t("over", { amount: money(BUDGET_RANGE[prefs.budget][0]) }) : t("upTo", { amount: money(BUDGET_RANGE[prefs.budget][1]) })) : null,
    prefs.pace ? t(`pace.${prefs.pace}`) : null,
    prefs.homeCity ? t("from", { city: `${cityById(prefs.homeCity)?.[locale] ?? ""} (${cityById(prefs.homeCity)?.airport ?? ""})` }) : null,
  ].filter((chip): chip is string => Boolean(chip))
  return (
    <section aria-labelledby="for-you" className="flex flex-col gap-4" data-for-you="">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <p className="type-overline text-accent-text">{t("overline")}</p>
          <h2 id="for-you" className="type-h3">
            {t("title", { name })}
          </h2>
          <p className="text-sm text-muted-foreground" data-for-you-chips="">
            {chips.join(separator(locale))}
          </p>
        </div>
        <IntentLink href="/onboarding" className="flex min-h-11 items-center gap-1.5 rounded-control px-2 text-[0.8125rem] text-muted-foreground transition-colors duration-150 hover:bg-muted">
          <Settings2 aria-hidden="true" className="size-4" />
          {t("change")}
        </IntentLink>
      </div>
      {picked ? <TourMiniList tours={picked.tours} label={t("listLabel")} /> : <div className="min-h-48" aria-busy="true" />}
      {picked && picked.loosened.length > 0 ? <p className="text-xs text-muted-foreground">{t(`loosened.${picked.loosened.join("-") as "budget"}`)}</p> : null}
    </section>
  )
}
