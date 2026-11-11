"use client"

import { Check, ChevronDown, UserRound, Users } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useState } from "react"

import { ArrowNext, ArrowPrev } from "@/components/icons/directional"
import { IntentLink } from "@/components/site/intent-link"
import { Stepper } from "@/components/site/tours/stepper"
import { MiniSelect } from "@/components/site/tours/mini-select"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { addMonths } from "@/lib/clock"
import { formatDay, formatNumber } from "@/lib/format"
import { separator, type Locale } from "@/lib/i18n/locales"
import { CHILD_AGE_LIMIT, INFANT_AGE_LIMIT, partyProblem, roomRange } from "@/lib/pricing"
import {
  contactProblems,
  fillFromSaved,
  isPersianTyping,
  isSignedInRole,
  loadCurrentCustomer,
  moveTraveler,
  partyOf,
  passportWarning,
  splitName,
  TITLES,
  travelerProblems,
  type CurrentCustomer,
  type FieldProblem,
  type TravelerDraft,
  type TripFacts,
} from "@/lib/site/checkout"
import { DIETARY } from "@/lib/schemas/vocabulary"
import { useRoleStore } from "@/stores/shell"
import { cn } from "@/lib/utils"

import { useCheckout } from "./checkout-context"
import { CountryPicker } from "./country-picker"
import { DateField } from "./date-field"
import { focusField, TextField, FieldError, FieldLabel } from "./fields"
import { PhoneField, phoneLooksWrong } from "./phone-field"

/** Problems with their numbers ready to print, in the page's digits. */
function printable(problem: FieldProblem | undefined, locale: Locale, fareName: (fare: string) => string) {
  if (!problem?.values) return problem
  const values: Record<string, string | number> = {}
  for (const [key, value] of Object.entries(problem.values)) values[key] = key === "fare" ? fareName(String(value)) : typeof value === "number" ? formatNumber(locale, value) : value
  return { ...problem, values }
}

function TravelerCard({
  person,
  index,
  open,
  onToggle,
  attempted,
  trip,
  customer,
  onNext,
  isLast,
}: {
  person: TravelerDraft
  index: number
  open: boolean
  onToggle: () => void
  attempted: boolean
  trip: TripFacts
  customer: CurrentCustomer | null
  onNext: () => void
  isLast: boolean
}) {
  const t = useTranslations("checkout.travelers")
  const locale = useLocale() as Locale
  const { draft, update, setParty } = useCheckout()
  const change = (patch: Partial<TravelerDraft>) => update((current) => ({ ...current, travelers: current.travelers.map((item) => (item.key === person.key ? { ...item, ...patch } : item)) }))
  const fareName = (fare: string) => t(`fareNames.${fare as "adult"}`)
  const all = travelerProblems(person, index, draft.travelers, trip)
  const problem = (field: string) => (attempted ? printable(all[field], locale, fareName) : undefined)
  const complete = Object.keys(all).length === 0
  const id = (field: string) => `traveler-${person.key}-${field}`
  const name = `${person.givenName} ${person.familyName}`.trim()
  const lead = index === 0
  const typedPersian = isPersianTyping(person.givenName) || isPersianTyping(person.familyName)
  const warning = passportWarning(person.passportExpiry, trip.today, trip.endDate)
  const fareProblem = attempted && all.dateOfBirth?.code === "fare" ? (all.dateOfBirth.values?.fare as TravelerDraft["kind"]) : null
  const kindNote = person.kind === "adult" ? t("kindNotes.adult", { age: formatNumber(locale, CHILD_AGE_LIMIT + 1) }) : person.kind === "child" ? t("kindNotes.child", { from: formatNumber(locale, INFANT_AGE_LIMIT + 1), to: formatNumber(locale, CHILD_AGE_LIMIT) }) : t("kindNotes.infant", { under: formatNumber(locale, INFANT_AGE_LIMIT + 1) })
  return (
    <section className="checkout-card checkout-traveler" data-traveler={person.kind} data-traveler-index={index} data-complete={complete ? "" : undefined} data-open={open ? "" : undefined}>
      <h3 className="min-w-0">
        <button type="button" className="checkout-traveler-head" aria-expanded={open} aria-controls={`${id("body")}`} onClick={onToggle} data-traveler-toggle="">
          <span className={cn("checkout-traveler-mark", complete && "checkout-traveler-mark-done")} aria-hidden="true">
            {complete ? <Check className="size-4" /> : formatNumber(locale, index + 1)}
          </span>
          <span className="min-w-0 flex-1 text-start">
            <span className="block truncate text-sm font-medium" dir={name ? "ltr" : undefined} style={name ? { textAlign: "start" } : undefined}>
              {name || t(lead ? "leadTitle" : `titleFor.${person.kind}`, { number: formatNumber(locale, index + 1) })}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {lead ? t("leadNote") : kindNote}
              {complete && !open && person.dateOfBirth ? `${separator(locale)}${formatDay(locale, person.dateOfBirth)}` : ""}
            </span>
          </span>
          <ChevronDown aria-hidden="true" className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-200", open && "rotate-180")} />
        </button>
      </h3>
      <div id={id("body")} hidden={!open} className="checkout-traveler-body">
        {customer && customer.saved.length > 0 ? (
          <div className="mb-4" data-saved-travelers="">
            <p className="checkout-label">{t("savedTitle")}</p>
            <div className="flex flex-wrap gap-2">
              {customer.saved
                .filter((saved) => saved.kind === person.kind && !draft.travelers.some((other) => other.key !== person.key && other.savedId === saved.id))
                .map((saved) => (
                  <button key={saved.id} type="button" className="checkout-chip" aria-pressed={person.savedId === saved.id} data-saved-traveler={saved.id} onClick={() => change(fillFromSaved(person, saved))}>
                    <UserRound aria-hidden="true" className="size-3.5" />
                    <span dir="ltr">{saved.name}</span>
                  </button>
                ))}
            </div>
            {person.savedId ? <p className="checkout-hint">{t("savedPassport")}</p> : null}
          </div>
        ) : null}
        <div className="checkout-grid checkout-grid-names">
          <div className="min-w-0" id={id("title")}>
            <FieldLabel>{t("fields.title")}</FieldLabel>
            <MiniSelect label={t("fields.title")} value={person.title} options={TITLES.map((title) => ({ id: title, label: t(`titles.${title}`) }))} onChange={(title) => change({ title })} placeholder={t("placeholders.title")} align="start" />
            <FieldError id={`${id("title")}-error`} problem={problem("title")} />
          </div>
          <TextField id={id("givenName")} name={lead ? "given-name" : undefined} autoComplete={lead ? "given-name" : "off"} label={t("fields.givenName")} value={person.givenName} onValue={(givenName) => change({ givenName, savedId: null })} placeholder={t("placeholders.givenName")} problem={problem("givenName")} ltr />
          <TextField id={id("familyName")} name={lead ? "family-name" : undefined} autoComplete={lead ? "family-name" : "off"} label={t("fields.familyName")} value={person.familyName} onValue={(familyName) => change({ familyName, savedId: null })} placeholder={t("placeholders.familyName")} problem={problem("familyName")} ltr />
        </div>
        {typedPersian ? (
          <p className="checkout-note mt-2" data-latin-note="">
            {t("latinNote")}
          </p>
        ) : (
          <p className="checkout-hint">{t("nameHint")}</p>
        )}

        <div className="checkout-grid mt-4">
          <fieldset className="min-w-0" id={id("gender")} aria-describedby={problem("gender") ? `${id("gender")}-error` : undefined}>
            <legend className="checkout-label">{t("fields.gender")}</legend>
            <div className="checkout-segments">
              {(["female", "male"] as const).map((gender) => (
                <label key={gender} className="checkout-segment" data-checked={person.gender === gender ? "" : undefined}>
                  <input type="radio" name={id("gender")} checked={person.gender === gender} onChange={() => change({ gender })} className="sr-only" />
                  {t(`genders.${gender}`)}
                </label>
              ))}
            </div>
            <FieldError id={`${id("gender")}-error`} problem={problem("gender")} />
          </fieldset>
          <DateField
            id={id("dateOfBirth")}
            label={t("fields.dateOfBirth")}
            value={person.dateOfBirth}
            onValue={(dateOfBirth) => change({ dateOfBirth })}
            placeholder={t("placeholders.date")}
            from="1920-01-01"
            to={trip.today}
            defaultDay={person.kind === "adult" ? addMonths(trip.today, -12 * 35) : person.kind === "child" ? addMonths(trip.today, -12 * 7) : addMonths(trip.today, -6)}
            problem={problem("dateOfBirth")}
            action={
              fareProblem ? (
                <Button
                  type="button"
                  variant="outline"
                  className="mt-1.5 h-10 gap-1.5 text-sm"
                  data-fare-fix={fareProblem}
                  onClick={() => {
                    const moved = moveTraveler(draft.travelers, person.key, fareProblem)
                    update((current) => ({ ...current, travelers: moved }))
                    setParty(partyOf(moved))
                  }}
                >
                  {t("fareFix", { fare: fareName(fareProblem) })}
                </Button>
              ) : null
            }
          />
          <CountryPicker id={id("nationality")} label={t("fields.nationality")} value={person.nationality} onValue={(nationality) => change({ nationality })} placeholder={t("placeholders.country")} problem={problem("nationality")} />
        </div>

        <div className="checkout-grid checkout-grid-two mt-4">
          <TextField id={id("passportNumber")} label={t("fields.passportNumber")} value={person.passportNumber} onValue={(passportNumber) => change({ passportNumber })} placeholder={t("placeholders.passport")} autoComplete="off" problem={problem("passportNumber")} ltr hint={person.savedId ? undefined : t("passportHint")} />
          <DateField
            id={id("passportExpiry")}
            label={t("fields.passportExpiry")}
            value={person.passportExpiry}
            onValue={(passportExpiry) => change({ passportExpiry })}
            placeholder={t("placeholders.date")}
            from={addMonths(trip.today, -12 * 12)}
            to={addMonths(trip.today, 12 * 15)}
            defaultDay={addMonths(trip.endDate, 12)}
            problem={problem("passportExpiry")}
            warning={warning ? t("passportWarning", { end: formatDay(locale, trip.endDate), until: formatDay(locale, warning.until) }) : null}
          />
        </div>

        <details className="checkout-fold mt-4" data-diet-fold="" open={person.dietary.length > 0 || person.accessibility ? true : undefined}>
          <summary className="checkout-fold-title">
            <span>{t("needs.title")}</span>
            <ChevronDown aria-hidden="true" className="checkout-fold-chevron size-4 text-muted-foreground" />
          </summary>
          <div className="pt-3">
            <div role="group" aria-label={t("needs.diet")} className="flex flex-wrap gap-2">
              {DIETARY.map((diet) => (
                <button key={diet} type="button" className="checkout-chip" aria-pressed={person.dietary.includes(diet)} onClick={() => change({ dietary: person.dietary.includes(diet) ? person.dietary.filter((item) => item !== diet) : [...person.dietary, diet] })}>
                  {t(`needs.diets.${diet}`)}
                </button>
              ))}
            </div>
            <label className="mt-3 flex items-start gap-2.5 text-sm">
              <Checkbox checked={person.accessibility} onCheckedChange={(accessibility) => change({ accessibility: Boolean(accessibility) })} />
              <span>{t("needs.access")}</span>
            </label>
            <p className="checkout-hint">{t("needs.note")}</p>
          </div>
        </details>

        {customer ? (
          <label className="mt-4 flex items-start gap-2.5 text-sm" data-save-traveler="">
            <Checkbox checked={person.save} onCheckedChange={(save) => change({ save: Boolean(save) })} />
            <span>{t("save")}</span>
          </label>
        ) : null}

        {isLast ? null : (
          <div className="mt-4 flex justify-end">
            <Button type="button" variant="outline" className="h-11 gap-2" onClick={onNext} data-next-traveler="">
              {t("nextTraveler")}
              <ArrowNext aria-hidden="true" className="size-4" />
            </Button>
          </div>
        )}
      </div>
    </section>
  )
}

function PartyFold() {
  const t = useTranslations("checkout.travelers.party")
  const locale = useLocale() as Locale
  const { party, setParty, setRooms, departure, tour } = useCheckout()
  const total = party.adults + party.children + party.infants
  const room = departure.seats - total
  const rooms = roomRange(party.adults)
  const summary = [t("adults", { count: party.adults }), party.children ? t("children", { count: party.children }) : null, party.infants ? t("infants", { count: party.infants }) : null, tour.nights > 0 ? t("rooms", { count: party.rooms }) : null].filter(Boolean).join(separator(locale))
  const less = (label: string) => t("less", { label })
  const more = (label: string) => t("more", { label })
  return (
    <details className="checkout-card checkout-fold px-4 py-1" data-party-fold="">
      <summary className="checkout-fold-title min-h-12">
        <span className="flex min-w-0 items-center gap-2">
          <Users aria-hidden="true" className="size-4 shrink-0 text-primary-text" />
          <span className="truncate" data-party-summary="">
            {summary}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5 text-sm text-primary-text">
          {t("change")}
          <ChevronDown aria-hidden="true" className="checkout-fold-chevron size-4" />
        </span>
      </summary>
      <div className="pb-3">
        <Stepper name="adults" label={t("adultsLabel")} hint={t("adultsHint", { age: formatNumber(locale, CHILD_AGE_LIMIT + 1) })} value={party.adults} min={Math.max(1, party.infants)} max={party.adults + Math.max(0, room)} onChange={(adults) => setParty({ adults, children: party.children, infants: party.infants })} lessLabel={less(t("adultsLabel"))} moreLabel={more(t("adultsLabel"))} limit={room <= 0 ? t("noMoreSeats", { seats: formatNumber(locale, departure.seats) }) : undefined} />
        {tour.ageMin <= CHILD_AGE_LIMIT ? <Stepper name="children" label={t("childrenLabel")} hint={t("childrenHint", { from: formatNumber(locale, INFANT_AGE_LIMIT + 1), to: formatNumber(locale, CHILD_AGE_LIMIT), pct: formatNumber(locale, tour.rules.childPct) })} value={party.children} min={0} max={party.children + Math.max(0, room)} onChange={(children) => setParty({ adults: party.adults, children, infants: party.infants })} lessLabel={less(t("childrenLabel"))} moreLabel={more(t("childrenLabel"))} /> : null}
        {tour.ageMin <= INFANT_AGE_LIMIT ? <Stepper name="infants" label={t("infantsLabel")} hint={t("infantsHint", { under: formatNumber(locale, INFANT_AGE_LIMIT + 1), pct: formatNumber(locale, tour.rules.infantPct) })} value={party.infants} min={0} max={Math.min(party.adults, party.infants + Math.max(0, room))} onChange={(infants) => setParty({ adults: party.adults, children: party.children, infants })} lessLabel={less(t("infantsLabel"))} moreLabel={more(t("infantsLabel"))} /> : null}
        {tour.nights > 0 ? <Stepper name="rooms" label={t("roomsLabel")} hint={t("roomsHint")} value={party.rooms} min={rooms.min} max={rooms.max} onChange={setRooms} lessLabel={less(t("roomsLabel"))} moreLabel={more(t("roomsLabel"))} /> : null}
      </div>
    </details>
  )
}

/** Hand-over for P5b and P6a: the signed-in answer, and prefilling the lead from it, sit here and in `loadCurrentCustomer`. */
function useCurrentCustomer() {
  const role = useRoleStore((state) => state.role)
  const account = useRoleStore((state) => state.account)
  const [customer, setCustomer] = useState<CurrentCustomer | null>(null)
  useEffect(() => {
    if (!isSignedInRole(role)) return
    let cancelled = false
    void loadCurrentCustomer({ role, account }).then((me) => {
      if (!cancelled) setCustomer(me)
    })
    return () => {
      cancelled = true
    }
  }, [role, account])
  // Whoever is signed in now: a stale answer for someone who has since signed out or switched is never shown.
  return isSignedInRole(role) && customer?.id === account ? customer : null
}

export function ContactFields({ attempted }: { attempted: boolean }) {
  const t = useTranslations("checkout.travelers")
  const { draft, update } = useCheckout()
  const problems = attempted ? contactProblems(draft.contact, phoneLooksWrong) : {}
  return (
    <section className="checkout-card p-4 sm:p-5" aria-labelledby="contact-title" data-contact="">
      <h3 id="contact-title" className="type-h4">
        {t("contact.title")}
      </h3>
      <p className="checkout-hint mt-0.5">{t("contact.lead")}</p>
      <div className="checkout-grid checkout-grid-two mt-3">
        <TextField id="contact-email" type="email" name="email" autoComplete="email" label={t("contact.email")} value={draft.contact.email} onValue={(email) => update((current) => ({ ...current, contact: { ...current.contact, email } }))} placeholder="info@example.com" problem={problems.email} ltr inputMode="email" />
        <PhoneField id="contact-phone" label={t("contact.phone")} countryLabel={t("contact.phoneCountry")} value={draft.contact.phone} country={draft.contact.phoneCountry} placeholder={t("contact.phonePlaceholder")} onValue={(phone) => update((current) => ({ ...current, contact: { ...current.contact, phone } }))} onCountry={(phoneCountry) => update((current) => ({ ...current, contact: { ...current.contact, phoneCountry } }))} problem={problems.phone} />
      </div>
    </section>
  )
}

/**
 * One person at a time. A form with six people on it is six screens of boxes; a card that opens, and closes to a name and a tick when it's right, is one question and a growing row of ticks. Errors open the card they're in and focus the first of them, and each says what to change. Age is checked against the day the tour leaves, not today.
 */
export function StepTravelers({ embedded }: { embedded?: boolean }) {
  const t = useTranslations("checkout.travelers")
  const { draft, update, departure, tour, today, go, party } = useCheckout()
  const customer = useCurrentCustomer()
  const trip: TripFacts = { startDate: departure.start, endDate: departure.end, ageMin: tour.ageMin, today }
  // The first card with something still to fill in, once: someone coming back to a half-done form lands on what's left, and a card never closes itself under their hand as they finish it.
  const [open, setOpenKey] = useState<string | null>(() => draft.travelers.find((person, index) => Object.keys(travelerProblems(person, index, draft.travelers, trip)).length > 0)?.key ?? draft.travelers[0]?.key ?? null)
  // Inside the review, whatever is wrong shows at once: there's no Continue to press.
  const [attempted, setAttempted] = useState(Boolean(embedded))

  // Prefill the lead once, from the signed-in traveler, only into what's still empty.
  useEffect(() => {
    if (!customer) return
    update((current) => {
      const lead = current.travelers[0]
      if (!lead || lead.givenName || lead.familyName || current.contact.email) return current
      const self = customer.saved[0]
      return {
        ...current,
        contact: { email: customer.email, phone: customer.phone, phoneCountry: customer.country || current.contact.phoneCountry },
        billing: { ...current.billing, country: current.billing.country ?? (customer.country || null) },
        travelers: current.travelers.map((person, index) => (index === 0 ? (self ? fillFromSaved(person, self) : { ...person, ...splitName(`${customer.givenName} ${customer.familyName}`) }) : person)),
      }
    })
  }, [customer, update])

  const trySubmit = () => {
    setAttempted(true)
    for (const [index, person] of draft.travelers.entries()) {
      const problems = travelerProblems(person, index, draft.travelers, trip)
      const first = ["title", "givenName", "familyName", "gender", "dateOfBirth", "nationality", "passportNumber", "passportExpiry"].find((field) => problems[field])
      if (first) {
        setOpenKey(person.key)
        requestAnimationFrame(() => focusField(`traveler-${person.key}-${first}`))
        return
      }
    }
    const contact = contactProblems(draft.contact, phoneLooksWrong)
    const firstContact = ["email", "phone"].find((field) => contact[field])
    if (firstContact) {
      focusField(`contact-${firstContact}`)
      return
    }
    const stuck = partyProblem(party, departure.seats, tour.ageMin)
    if (stuck) return
    go("extras")
  }

  return (
    <div className={cn("flex flex-col gap-3", !embedded && "step-enter")} data-step-body={embedded ? undefined : "travelers"}>
      <PartyFold />
      {draft.travelers.map((person, index) => (
        <TravelerCard key={person.key} person={person} index={index} open={open === person.key} onToggle={() => setOpenKey(open === person.key ? null : person.key)} attempted={attempted} trip={trip} customer={customer} isLast={index === draft.travelers.length - 1} onNext={() => setOpenKey(draft.travelers[index + 1]?.key ?? null)} />
      ))}
      <ContactFields attempted={attempted} />
      <p className="checkout-hint px-1">{t("ageNote")}</p>
      {embedded ? null : (
        <div className="checkout-actions">
          <Button variant="outline" className="h-12 gap-2" nativeButton={false} render={<IntentLink href={`/tours/${tour.slug}` as never} />} data-step-back="">
            <ArrowPrev aria-hidden="true" className="size-4" />
            {t("backToTour")}
          </Button>
          <Button type="button" className="h-12 gap-2 px-6" onClick={trySubmit} onPointerEnter={() => void import("./step-extras")} onFocus={() => void import("./step-extras")} data-step-continue="">
            {t("continue")}
            <ArrowNext aria-hidden="true" className="size-4" />
          </Button>
        </div>
      )}
    </div>
  )
}
