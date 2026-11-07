"use client"

import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"
import { toast } from "sonner"

import { Toggle } from "@/components/account/kit"
import { CountryPicker } from "@/components/site/checkout/country-picker"
import { DateField } from "@/components/site/checkout/date-field"
import { FieldError, TextField, focusField } from "@/components/site/checkout/fields"
import { Button } from "@/components/ui/button"
import { myKarvanApi } from "@/lib/api/people"
import { addDays, addMonths, type ISODate } from "@/lib/clock"
import type { Locale } from "@/lib/i18n/locales"
import { DIETARY } from "@/lib/schemas/vocabulary"
import type { Traveler } from "@/lib/schemas/people"
import { ageOn, cleanPassport, kindForAge, splitName, travelerProblems, type TravelerDraft } from "@/lib/site/checkout"

const RELATIONSHIPS = ["spouse", "child", "parent", "sibling", "friend"] as const

const draftOf = (row: Traveler | null): TravelerDraft => {
  const name = row ? splitName(row.name.en) : { givenName: "", familyName: "" }
  return {
    key: row?.id ?? "new",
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

/**
 * A saved co-traveler (§9.8), edited or new. The checkout's own fields and rules (`travelerProblems`, the Latin-letters name rule,
 * `cleanPassport`), with the trip's dates replaced by today's: the passport rule against a trip lives on each trip's page. The number
 * is typed here and only its last four are kept: the masked form is all any page shows afterwards (DECISIONS P6b.7).
 */
export function TravelerForm({ row, customerId, today, onDone }: { row: Traveler | null; customerId: string; today: ISODate; onDone: () => void }) {
  const t = useTranslations("account.travelers.form")
  const tc = useTranslations("checkout.travelers")
  const td = useTranslations("account.trip.travelers")
  const locale = useLocale() as Locale
  const [draft, setDraft] = useState<TravelerDraft>(() => draftOf(row))
  const [relationship, setRelationship] = useState<Traveler["relationship"] | null>(row?.relationship ?? null)
  const [attempted, setAttempted] = useState(false)
  const [saving, setSaving] = useState(false)
  const editing = row !== null
  const age = draft.dateOfBirth ? ageOn(draft.dateOfBirth, today) : null
  const kind = age === null ? draft.kind : kindForAge(age)
  const person = { ...draft, kind }
  const all = travelerProblems(person, 0, [person], { startDate: today, endDate: today, ageMin: 0, today })
  const problems: Record<string, { code: string }> = Object.fromEntries(Object.entries(all).filter(([field, problem]) => field !== "title" && !(editing && field === "passportNumber" && problem.code === "passport") && !(field === "dateOfBirth" && (problem.code === "fare" || problem.code === "fareStuck"))))
  if (!relationship) problems.relationship = { code: "relationship" }
  const update = (patch: Partial<TravelerDraft>) => setDraft((current) => ({ ...current, ...patch }))
  const id = (field: string) => `profile-${draft.key}-${field}`
  const shown = (field: string) => (attempted ? problems[field] : undefined)
  const save = async () => {
    setAttempted(true)
    const first = Object.keys(problems)[0]
    if (first) return focusField(id(first))
    setSaving(true)
    try {
      const passport = cleanPassport(draft.passportNumber)
      const name = `${draft.givenName.trim()} ${draft.familyName.trim()}`
      await myKarvanApi.saveTraveler(customerId, {
        ...(editing ? { id: row.id } : {}),
        name: { en: name, fa: name },
        kind,
        relationship: relationship as Traveler["relationship"],
        gender: draft.gender as Traveler["gender"],
        dateOfBirth: draft.dateOfBirth as ISODate,
        nationality: draft.nationality as string,
        passport: { masked: passport ? `•••• ${passport.slice(-4)}` : (row?.passport.masked ?? ""), expiry: draft.passportExpiry as ISODate },
        dietary: draft.dietary as Traveler["dietary"],
        medicalFlag: row?.medicalFlag ?? false,
        accessibilityFlag: draft.accessibility,
      })
      toast.success(editing ? t("saved", { name }) : t("added", { name }))
      onDone()
    } catch {
      toast.error(t("failed"))
    } finally {
      setSaving(false)
    }
  }
  return (
    <form
      className="account-card grid grid-cols-1 content-start gap-4"
      noValidate
      autoComplete="off"
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
      data-profile-form={editing ? row.id : "new"}
    >
      <h3 className="type-h4">{editing ? t("editTitle", { name: row.name[locale] }) : t("addTitle")}</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <TextField id={id("givenName")} label={tc("fields.givenName")} value={draft.givenName} onValue={(givenName) => update({ givenName })} problem={shown("givenName")} placeholder={tc("placeholders.givenName")} ltr />
        <TextField id={id("familyName")} label={tc("fields.familyName")} value={draft.familyName} onValue={(familyName) => update({ familyName })} problem={shown("familyName")} placeholder={tc("placeholders.familyName")} ltr />
        <fieldset className="min-w-0">
          <legend className="mb-1.5 text-sm font-medium">{tc("fields.gender")}</legend>
          <div className="flex gap-2" id={id("gender")}>
            {(["female", "male"] as const).map((gender) => (
              <button key={gender} type="button" aria-pressed={draft.gender === gender} onClick={() => update({ gender, title: gender === "female" ? "ms" : "mr" })} className="filter-chip h-11 flex-1 justify-center">
                {tc(`genders.${gender}`)}
              </button>
            ))}
          </div>
          <FieldError id={id("gender")} problem={shown("gender")} />
        </fieldset>
        <DateField id={id("dateOfBirth")} label={tc("fields.dateOfBirth")} value={draft.dateOfBirth} onValue={(dateOfBirth) => update({ dateOfBirth })} placeholder={tc("placeholders.date")} problem={shown("dateOfBirth")} from={addDays(today, -100 * 365)} to={today} defaultDay={addDays(today, -30 * 365)} />
        <CountryPicker id={id("nationality")} label={tc("fields.nationality")} value={draft.nationality} onValue={(nationality) => update({ nationality })} placeholder={tc("placeholders.country")} problem={shown("nationality")} />
        <TextField id={id("passportNumber")} label={tc("fields.passportNumber")} value={draft.passportNumber} onValue={(passportNumber) => update({ passportNumber })} problem={shown("passportNumber")} placeholder={tc("placeholders.passport")} hint={editing ? td("passportKeep", { masked: row.passport.masked }) : t("passportHint")} ltr />
        <DateField id={id("passportExpiry")} label={tc("fields.passportExpiry")} value={draft.passportExpiry} onValue={(passportExpiry) => update({ passportExpiry })} placeholder={tc("placeholders.date")} problem={shown("passportExpiry")} from={addDays(today, -365 * 2)} to={addMonths(today, 12 * 12)} defaultDay={addMonths(today, 36)} />
      </div>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">{t("relationship")}</legend>
        <div className="flex flex-wrap gap-2" id={id("relationship")}>
          {(row?.relationship === "self" ? (["self"] as const) : RELATIONSHIPS).map((item) => (
            <button key={item} type="button" aria-pressed={relationship === item} onClick={() => setRelationship(item)} className="filter-chip">
              {t(`relationships.${item}`)}
            </button>
          ))}
        </div>
        {shown("relationship") ? <p className="mt-1 text-xs text-destructive-text">{t("relationshipNeeded")}</p> : null}
      </fieldset>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">{td("dietary")}</legend>
        <div className="flex flex-wrap gap-2">
          {DIETARY.map((need) => {
            const on = draft.dietary.includes(need)
            return (
              <button key={need} type="button" aria-pressed={on} onClick={() => update({ dietary: on ? draft.dietary.filter((item) => item !== need) : [...draft.dietary, need] })} className="filter-chip">
                {td(`diet.${need}`)}
              </button>
            )
          })}
        </div>
      </fieldset>
      <div className="flex items-center justify-between gap-3 rounded-control bg-muted/60 px-3 py-2.5">
        <span id={id("access-label")} className="text-[0.875rem]">
          {t("access")}
          <span className="block text-xs text-muted-foreground">{t("accessHint")}</span>
        </span>
        <Toggle checked={draft.accessibility} onChange={(accessibility) => update({ accessibility })} label={t("access")} describedBy={id("access-label")} data-profile-access="" />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="h-11" disabled={saving} aria-busy={saving || undefined} data-profile-save="">
          {editing ? t("save") : t("add")}
        </Button>
        <Button type="button" variant="ghost" className="h-11" onClick={onDone}>
          {t("cancel")}
        </Button>
      </div>
    </form>
  )
}
