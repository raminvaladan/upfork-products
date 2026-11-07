"use client"

import { useLocale, useTranslations } from "next-intl"
import type { ReactNode } from "react"
import { toast } from "sonner"

import { Toggle } from "@/components/account/kit"
import { AccountGate, Bone } from "@/components/account/parts"
import { useAccountMoney } from "@/components/account/parts"
import type { AccountRows } from "@/lib/account/rows"
import { patchCustomer, patchPreferences } from "@/lib/auth/customer-patch"
import { BUDGETS, PACES } from "@/lib/auth/picks"
import { useToday } from "@/lib/clock-react"
import { formatDay } from "@/lib/format"
import { calendarOf, type Locale } from "@/lib/i18n/locales"
import { usePathname, useRouter } from "@/lib/i18n/navigation"
import { DIETARY, DISPLAY_CURRENCIES, TRAVEL_STYLES } from "@/lib/schemas/vocabulary"
import type { Customer } from "@/lib/schemas/people"
import { useCurrencyStore } from "@/stores/shell"

const BUDGET_CENTS = { "under-1500": [150_000], "1500-3000": [150_000, 300_000], "3000-5000": [300_000, 500_000], "5000-plus": [500_000] } as const

function Choices<Id extends string>({ name, label, hint, options, value, onChange, multiple }: { name: string; label: string; hint?: ReactNode; options: readonly { id: Id; label: string }[]; value: readonly Id[]; onChange: (next: Id[]) => void; multiple?: boolean }) {
  return (
    <fieldset className="pref-row" data-pref={name}>
      <legend className="sr-only">{label}</legend>
      <div className="min-w-0">
        <p className="text-[0.9375rem] font-medium" aria-hidden="true">
          {label}
        </p>
        {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const on = value.includes(option.id)
          return (
            <button key={option.id} type="button" aria-pressed={on} className="filter-chip" onClick={() => onChange(multiple ? (on ? value.filter((item) => item !== option.id) : [...value, option.id]) : [option.id])} data-pref-option={option.id}>
              {option.label}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

/**
 * §9.11's Preferences: each choice is saved as it's made (nothing to submit), into the customer's own record, the one onboarding wrote
 * (DECISIONS P5b.9, P6b.9): its interests, budget and pace are these same fields. The calendar applies at once to every account page.
 */
function Preferences({ customer }: { customer: Customer }) {
  const t = useTranslations("account.settings.preferences")
  const locale = useLocale() as Locale
  const today = useToday()
  const router = useRouter()
  const pathname = usePathname()
  const { money } = useAccountMoney()
  const setCurrency = useCurrencyStore((state) => state.setCurrency)
  const prefs = customer.preferences
  const saved = () => toast.success(t("saved"), { id: "prefs-saved" })
  const set = (patch: Partial<Customer["preferences"]>) => {
    patchPreferences(customer, patch)
    saved()
  }
  const budgetLabel = (id: (typeof BUDGETS)[number]) => {
    const cents = BUDGET_CENTS[id]
    if (id === "under-1500") return t("budget.under", { amount: money(cents[0]) })
    if (id === "5000-plus") return t("budget.over", { amount: money(cents[0]) })
    return t("budget.between", { from: money(cents[0]), to: money(cents[1] as number) })
  }
  const marketing = customer.tags.includes("newsletter")
  return (
    <div className="grid grid-cols-1 gap-4" data-settings-page="preferences">
      <section className="account-card grid gap-1" aria-labelledby="prefs-site">
        <h2 id="prefs-site" className="type-h4 mb-2">
          {t("site")}
        </h2>
        <Choices
          name="language"
          label={t("language")}
          hint={t("languageHint")}
          options={[
            { id: "en", label: "English" },
            { id: "fa", label: "فارسی" },
          ]}
          value={[customer.locale]}
          onChange={([next]) => {
            if (!next) return
            patchCustomer(customer.id, { locale: next as Locale })
            if (next !== locale) router.replace(pathname as never, { locale: next as Locale, scroll: false })
            else saved()
          }}
        />
        <Choices
          name="currency"
          label={t("currency")}
          hint={t("currencyHint")}
          options={DISPLAY_CURRENCIES.map((id) => ({ id, label: t(`currencies.${id}`) }))}
          value={[customer.currency]}
          onChange={([next]) => {
            if (!next) return
            patchCustomer(customer.id, { currency: next })
            setCurrency(next)
            saved()
          }}
        />
        <Choices
          name="calendar"
          label={t("calendar")}
          hint={t("calendarHint", { today: formatDay(locale, today, "long") })}
          options={[
            { id: "gregorian", label: t("calendars.gregorian") },
            { id: "jalali", label: t("calendars.jalali") },
          ]}
          value={[prefs.calendar ?? calendarOf(locale)]}
          onChange={([next]) => next && set({ calendar: next })}
        />
        <Choices
          name="units"
          label={t("units")}
          hint={t("unitsHint")}
          options={[
            { id: "metric", label: t("unitNames.metric") },
            { id: "imperial", label: t("unitNames.imperial") },
          ]}
          value={[prefs.units ?? "metric"]}
          onChange={([next]) => next && set({ units: next })}
        />
      </section>
      <section className="account-card grid gap-1" aria-labelledby="prefs-trips">
        <h2 id="prefs-trips" className="type-h4 mb-2">
          {t("trips")}
        </h2>
        <Choices name="styles" label={t("styles")} hint={t("stylesHint")} options={TRAVEL_STYLES.map((id) => ({ id, label: t(`styleNames.${id}`) }))} value={prefs.styles} onChange={(styles) => set({ styles })} multiple />
        <Choices name="budget" label={t("budgetLabel")} options={BUDGETS.map((id) => ({ id, label: budgetLabel(id) }))} value={prefs.budget ? [prefs.budget] : []} onChange={([budget]) => budget && set({ budget })} />
        <Choices name="pace" label={t("pace")} options={PACES.map((id) => ({ id, label: t(`paces.${id}`) }))} value={prefs.pace ? [prefs.pace] : []} onChange={([pace]) => pace && set({ pace })} />
        <Choices name="dietary" label={t("dietary")} hint={t("dietaryHint")} options={DIETARY.map((id) => ({ id, label: t(`diet.${id}`) }))} value={prefs.dietary ?? []} onChange={(dietary) => set({ dietary: dietary as Customer["preferences"]["dietary"] })} multiple />
        <Choices
          name="seat"
          label={t("seat")}
          options={(["window", "aisle", "any"] as const).map((id) => ({ id, label: t(`seats.${id}`) }))}
          value={[prefs.seat ?? "any"]}
          onChange={([seat]) => seat && set({ seat })}
        />
        <Choices
          name="room"
          label={t("room")}
          options={(["double", "twin", "single", "any"] as const).map((id) => ({ id, label: t(`rooms.${id}`) }))}
          value={[prefs.room ?? "any"]}
          onChange={([room]) => room && set({ room })}
        />
      </section>
      <section className="account-card flex flex-wrap items-center justify-between gap-3" aria-labelledby="prefs-marketing" data-pref="marketing">
        <div className="min-w-0 max-w-prose">
          <h2 id="prefs-marketing" className="type-h4">
            {t("marketing")}
          </h2>
          <p id="prefs-marketing-hint" className="text-[0.8125rem] text-muted-foreground">
            {t("marketingHint")}
          </p>
        </div>
        <Toggle
          checked={marketing}
          label={t("marketing")}
          describedBy="prefs-marketing-hint"
          onChange={(on) => {
            patchCustomer(customer.id, { tags: on ? [...new Set([...customer.tags, "newsletter" as const])] : customer.tags.filter((tag) => tag !== "newsletter") })
            saved()
          }}
          data-pref-marketing=""
        />
      </section>
    </div>
  )
}

/** §9.11's Preferences (row 40). */
export function PreferencesPage() {
  return <AccountGate skeleton={<Bone className="h-[36rem] w-full" />}>{(rows: AccountRows) => (rows.customer ? <Preferences customer={rows.customer} /> : <Bone className="h-96 w-full" />)}</AccountGate>
}
