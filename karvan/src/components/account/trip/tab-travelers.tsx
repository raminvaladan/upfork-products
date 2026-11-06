"use client"

import { AlertTriangle, PencilLine, Plus, UserRound } from "lucide-react"
import { useTranslations } from "next-intl"
import { useState } from "react"
import { toast } from "sonner"

import { useAccountMoney } from "@/components/account/parts"
import { CountryPicker } from "@/components/site/checkout/country-picker"
import { DateField } from "@/components/site/checkout/date-field"
import { FieldError, TextField, focusField } from "@/components/site/checkout/fields"
import { Flag } from "@/components/media/flag"
import { Button } from "@/components/ui/button"
import { bookingsApi } from "@/lib/api/bookings"
import { addDays, addMonths, type ISODate } from "@/lib/clock"
import { formatDay } from "@/lib/format"
import { amendSchedule, requote } from "@/lib/pricing"
import { DIETARY } from "@/lib/schemas/vocabulary"
import type { Traveler } from "@/lib/schemas/people"
import { ageOn, cleanPassport, EXPIRY_WARN_MONTHS, kindForAge, passportWarning, splitName, travelerProblems, type TravelerDraft } from "@/lib/site/checkout"
import { separator } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

import type { TripTabProps } from "./tab-props"

const draftOf = (row: Traveler | null, index: number): TravelerDraft => {
  const name = row ? splitName(row.name.en) : { givenName: "", familyName: "" }
  return {
    key: row?.id ?? `new-${index}`,
    kind: row?.kind ?? "adult",
    savedId: row?.id ?? null,
    title: row ? (row.gender === "female" ? "ms" : "mr") : null,
    ...name,
    gender: row?.gender ?? null,
    dateOfBirth: row?.dateOfBirth ?? null,
    nationality: row?.nationality ?? null,
    passportNumber: "",
    passportExpiry: row?.passport.expiry ?? null,
    dietary: row?.dietary ?? [],
    accessibility: row?.accessibilityFlag ?? false,
    save: true,
  }
}

/** The rule passport warnings use, written once for the page: valid six months after the trip ends (`EXPIRY_WARN_MONTHS`), the common rule and not every country's (DECISIONS P6a.9). */
function PassportChip({ expiry, today, endDate }: { expiry: ISODate; today: ISODate; endDate: ISODate }) {
  const t = useTranslations("account.trip.travelers")
  const warn = expiry <= today ? "expired" : passportWarning(expiry, today, endDate) ? "short" : "ok"
  return (
    <span className={cn("account-chip", warn === "ok" ? "bg-success-soft text-success-text" : warn === "short" ? "bg-warning-soft text-warning-text" : "bg-destructive-soft text-destructive-text")} data-passport={warn}>
      {warn !== "ok" ? <AlertTriangle aria-hidden="true" className="size-3.5" /> : null}
      {t(`passport.${warn}`)}
    </span>
  )
}

function TravelerForm({ trip, customerId, today, resource, row, index, onDone, locale }: TripTabProps & { row: Traveler | null; index: number; onDone: () => void }) {
  const t = useTranslations("account.trip.travelers")
  const tc = useTranslations("checkout.travelers")
  const { money } = useAccountMoney()
  const [draft, setDraft] = useState<TravelerDraft>(() => draftOf(row, index))
  const [attempted, setAttempted] = useState(false)
  const [saving, setSaving] = useState(false)
  const { booking } = trip
  const editing = row !== null
  const age = draft.dateOfBirth ? ageOn(draft.dateOfBirth, booking.startDate) : null
  const kind = age === null ? draft.kind : kindForAge(age)
  const person = { ...draft, kind }
  const list = [...trip.travelers.map((item, at) => draftOf(item, at)).filter((item) => item.key !== person.key), person]
  const facts = { startDate: booking.startDate, endDate: booking.endDate, ageMin: trip.tour?.ageMin ?? 0, today }
  const all = travelerProblems(person, list.indexOf(person), list, facts)
  // Editing keeps the passport on file when the number is left empty: only its last four are kept anyway.
  const problems = Object.fromEntries(Object.entries(all).filter(([field, problem]) => !(editing && field === "passportNumber" && problem.code === "passport") && !(field === "dateOfBirth" && (problem.code === "fare" || problem.code === "fareStuck"))))
  const ok = Object.keys(problems).length === 0
  const update = (patch: Partial<TravelerDraft>) => setDraft((current) => ({ ...current, ...patch }))
  // The price before anything changes: a name for a seat already paid for costs nothing; a seat more is priced by the same `requote` the booking will be.
  const fills = !editing && trip.travelers.length < trip.seats
  const units = Object.fromEntries((resource?.extras ?? []).map((extra) => [extra.id, extra.unit])) as Record<string, "per_person" | "per_booking">
  const party = { adults: booking.adults + (kind === "adult" ? 1 : 0), children: booking.children + (kind === "child" ? 1 : 0), infants: booking.infants + (kind === "infant" ? 1 : 0) }
  const priced = !editing && !fills && age !== null ? requote(booking.lines, units, party) : null
  const plan = priced ? amendSchedule(booking.schedule, trip.money.paidCents, priced.totalCents, today) : null
  const diff = priced ? priced.totalCents - booking.totalCents : 0
  const save = async () => {
    setAttempted(true)
    if (!ok) {
      const first = Object.keys(problems)[0]
      if (first) focusField(`trav-${draft.key}-${first}`)
      return
    }
    setSaving(true)
    try {
      const passport = cleanPassport(draft.passportNumber)
      await bookingsApi.saveTraveler(booking.id, customerId, {
        ...(editing ? { id: row.id } : {}),
        save: draft.save,
        name: { en: `${draft.givenName.trim()} ${draft.familyName.trim()}`, fa: `${draft.givenName.trim()} ${draft.familyName.trim()}` },
        kind,
        relationship: row?.relationship ?? "friend",
        gender: draft.gender as "female" | "male",
        dateOfBirth: draft.dateOfBirth as ISODate,
        nationality: draft.nationality as string,
        passport: { masked: passport ? `•••• ${passport.slice(-4)}` : (row?.passport.masked ?? ""), expiry: draft.passportExpiry as ISODate },
        dietary: draft.dietary as Traveler["dietary"],
        medicalFlag: row?.medicalFlag ?? false,
        accessibilityFlag: draft.accessibility,
      })
      toast.success(editing ? t("saved") : t("added"))
      onDone()
    } catch {
      toast.error(t("saveFailed"))
    } finally {
      setSaving(false)
    }
  }
  const id = (field: string) => `trav-${draft.key}-${field}`
  const shown = (field: string) => (attempted ? problems[field] : undefined)
  return (
    <form
      className="account-card account-traveler-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
      data-traveler-form={editing ? row.id : "new"}
    >
      <h3 className="type-h4">{editing ? t("editTitle", { name: row.name[locale] }) : t("addTitle")}</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <TextField id={id("givenName")} label={tc("fields.givenName")} value={draft.givenName} onValue={(givenName) => update({ givenName })} problem={shown("givenName")} placeholder={tc("placeholders.givenName")} autoComplete="off" ltr />
        <TextField id={id("familyName")} label={tc("fields.familyName")} value={draft.familyName} onValue={(familyName) => update({ familyName })} problem={shown("familyName")} placeholder={tc("placeholders.familyName")} autoComplete="off" ltr />
        <fieldset className="min-w-0">
          <legend className="mb-1.5 text-sm font-medium">{tc("fields.gender")}</legend>
          <div className="flex gap-2" id={id("gender")}>
            {(["female", "male"] as const).map((gender) => (
              <button key={gender} type="button" aria-pressed={draft.gender === gender} onClick={() => update({ gender, title: gender === "female" ? "ms" : "mr" })} className={cn("filter-chip h-11 flex-1 justify-center")}>
                {tc(`genders.${gender}`)}
              </button>
            ))}
          </div>
          <FieldError id={id("gender")} problem={shown("gender")} />
        </fieldset>
        <DateField id={id("dateOfBirth")} label={tc("fields.dateOfBirth")} value={draft.dateOfBirth} onValue={(dateOfBirth) => update({ dateOfBirth })} placeholder={tc("placeholders.date")} problem={shown("dateOfBirth")} from={addDays(today, -100 * 365)} to={today} defaultDay={addDays(today, -30 * 365)} />
        <CountryPicker id={id("nationality")} label={tc("fields.nationality")} value={draft.nationality} onValue={(nationality) => update({ nationality })} placeholder={tc("placeholders.country")} problem={shown("nationality")} />
        <TextField id={id("passportNumber")} label={tc("fields.passportNumber")} value={draft.passportNumber} onValue={(passportNumber) => update({ passportNumber })} problem={shown("passportNumber")} placeholder={tc("placeholders.passport")} hint={editing ? t("passportKeep", { masked: row.passport.masked }) : tc("passportHint")} autoComplete="off" ltr />
        <DateField id={id("passportExpiry")} label={tc("fields.passportExpiry")} value={draft.passportExpiry} onValue={(passportExpiry) => update({ passportExpiry })} placeholder={tc("placeholders.date")} problem={shown("passportExpiry")} from={today} to={addMonths(today, 12 * 12)} defaultDay={addMonths(booking.endDate, 12)} warning={draft.passportExpiry && passportWarning(draft.passportExpiry, today, booking.endDate) ? t("passportRule", { until: formatDay(locale, addMonths(booking.endDate, EXPIRY_WARN_MONTHS)), end: formatDay(locale, booking.endDate) }) : undefined} />
      </div>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">{t("dietary")}</legend>
        <div className="flex flex-wrap gap-2">
          {DIETARY.map((need) => {
            const on = draft.dietary.includes(need)
            return (
              <button key={need} type="button" aria-pressed={on} onClick={() => update({ dietary: on ? draft.dietary.filter((item) => item !== need) : [...draft.dietary, need] })} className={cn("filter-chip")}>
                {t(`diet.${need}`)}
              </button>
            )
          })}
        </div>
      </fieldset>
      {!editing ? (
        <div className="account-preview" aria-live="polite" data-price-preview={fills ? "none" : priced ? diff : "waiting"}>
          {fills ? (
            <p className="text-[0.875rem]">{t("previewFills")}</p>
          ) : !priced ? (
            <p className="text-[0.875rem] text-muted-foreground">{t("previewWait")}</p>
          ) : (
            <>
              <p className="text-[0.875rem]">{t("previewAdds", { kind: tc(`fareNames.${kind}`), amount: money(diff) })}</p>
              <dl className="mt-2 grid grid-cols-1 gap-1 text-[0.8125rem]">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{t("previewNow")}</dt>
                  <dd>{money(booking.totalCents)}</dd>
                </div>
                <div className="flex justify-between gap-3 font-semibold">
                  <dt>{t("previewAfter")}</dt>
                  <dd data-preview-total={priced.totalCents}>{money(priced.totalCents)}</dd>
                </div>
              </dl>
              <p className="mt-2 text-xs text-muted-foreground">{plan && plan.schedule.at(-1) ? t("previewDue", { amount: money(diff), date: formatDay(locale, (plan.schedule.at(-1) as { dueDate: string }).dueDate) }) : null}</p>
            </>
          )}
        </div>
      ) : null}
      {!editing ? (
        <label className="flex items-center gap-2 text-[0.875rem]">
          <input type="checkbox" checked={draft.save} onChange={(event) => update({ save: event.target.checked })} className="size-4 accent-primary" />
          {t("saveToMine")}
        </label>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="h-11" disabled={saving} aria-busy={saving || undefined} data-traveler-save="">
          {editing ? t("save") : priced && diff > 0 ? t("addFor", { amount: money(diff) }) : t("add")}
        </Button>
        <Button type="button" variant="ghost" className="h-11" onClick={onDone}>
          {t("cancel")}
        </Button>
      </div>
    </form>
  )
}

/** §9.3's Travelers: who's going, as the `travelers` rows hold them, edited and added in place; passports checked against the trip's own dates. */
export default function TravelersTab(props: TripTabProps) {
  const t = useTranslations("account.trip.travelers")
  const tc = useTranslations("checkout.travelers")
  const { trip, today, locale } = props
  const [open, setOpen] = useState<string | null>(null)
  const changeable = trip.phase === "upcoming"
  const missing = Math.max(0, trip.seats - trip.travelers.length)
  return (
    <div className="grid grid-cols-1 gap-4" data-travelers={trip.travelers.length}>
      <p className="text-[0.875rem] text-muted-foreground">{t("rule", { months: EXPIRY_WARN_MONTHS })}</p>
      <ul className="account-travelers">
        {trip.travelers.map((person, index) =>
          open === person.id ? (
            <li key={person.id} className="sm:col-span-2">
              <TravelerForm {...props} row={person} index={index} onDone={() => setOpen(null)} />
            </li>
          ) : (
            <li key={person.id} className="account-card account-traveler" data-traveler={person.id}>
              <div className="flex items-start gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/api/avatar/${encodeURIComponent(person.id)}.svg`} alt="" width={44} height={44} className="size-11 rounded-full bg-muted" />
                <div className="min-w-0 flex-1">
                  <h3 className="text-[0.9375rem] font-semibold">
                    <bdi>{person.name[locale]}</bdi>
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    {tc(`fareNames.${person.kind}`)}
                    {index === 0 ? `${separator(locale)}${t("lead")}` : ""}
                  </p>
                </div>
                {changeable ? (
                  <Button type="button" variant="ghost" size="sm" className="h-10" onClick={() => setOpen(person.id)} aria-label={t("editOf", { name: person.name[locale] })} data-traveler-edit={person.id}>
                    <PencilLine aria-hidden="true" className="size-4" />
                    {t("edit")}
                  </Button>
                ) : null}
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[0.8125rem]">
                <div>
                  <dt className="text-xs text-muted-foreground">{tc("fields.dateOfBirth")}</dt>
                  <dd>{formatDay(locale, person.dateOfBirth)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{tc("fields.nationality")}</dt>
                  <dd className="flex items-center gap-1.5">
                    <Flag code={person.nationality} className="h-3.5 w-5 rounded-[2px]" />
                    <span dir="ltr">{person.nationality.toUpperCase()}</span>
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{tc("fields.passportNumber")}</dt>
                  <dd dir="ltr" className="text-start font-mono">
                    {person.passport.masked}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">{tc("fields.passportExpiry")}</dt>
                  <dd className="grid grid-cols-1 justify-items-start gap-1">
                    {formatDay(locale, person.passport.expiry)}
                    <PassportChip expiry={person.passport.expiry} today={today} endDate={trip.booking.endDate} />
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-xs text-muted-foreground">{t("dietary")}</dt>
                  <dd>{person.dietary.length ? person.dietary.map((need) => t(`diet.${need}`)).join(locale === "fa" ? "، " : ", ") : t("noDiet")}</dd>
                </div>
              </dl>
            </li>
          ),
        )}
        {open === "new" ? (
          <li className="sm:col-span-2">
            <TravelerForm {...props} row={null} index={trip.travelers.length} onDone={() => setOpen(null)} />
          </li>
        ) : null}
      </ul>
      {changeable && open !== "new" ? (
        <div className="account-card flex flex-wrap items-center justify-between gap-3" data-add-traveler="">
          <p className="flex items-center gap-2 text-[0.875rem]">
            <UserRound aria-hidden="true" className="size-4 text-muted-foreground" />
            {missing > 0 ? t("missing", { count: missing }) : t("addLead")}
          </p>
          <Button type="button" className="h-11" onClick={() => setOpen("new")} data-traveler-add="">
            <Plus aria-hidden="true" className="size-4" />
            {missing > 0 ? t("name") : t("addOne")}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
