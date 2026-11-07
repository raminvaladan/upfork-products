"use client"

import { Accessibility, AlertTriangle, PencilLine, Trash2, UserPlus, UtensilsCrossed } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { lazy, Suspense, useState } from "react"
import { toast } from "sonner"

import { ExpiryChip, expiryState } from "@/components/account/expiry-chip"
import { ConfirmInline } from "@/components/account/kit"
import { AccountGate, AccountPageHead, Bone, EmptyState } from "@/components/account/parts"
import { Flag } from "@/components/media/flag"
import { Button } from "@/components/ui/button"
import type { AccountRows } from "@/lib/account/rows"
import { tripsOf } from "@/lib/account/trips"
import { useTripCatalog } from "@/lib/account/use-account"
import { myKarvanApi } from "@/lib/api/people"
import { diffDays, type ISODate } from "@/lib/clock"
import { useToday } from "@/lib/clock-react"
import { formatDay } from "@/lib/format"
import { separator, type Locale } from "@/lib/i18n/locales"
import { ageOn } from "@/lib/site/checkout"

import { Vault, type VaultEntry } from "./vault"

// The form and the checkout's fields and rules it uses arrive on intent (LESSONS P6b.16).
const TravelerForm = lazy(() => import("./traveler-form").then((module) => ({ default: module.TravelerForm })))
const preloadForm = () => void import("./traveler-form")
const FormBone = () => <Bone className="block h-96 rounded-[var(--radius-card)]" />

function Travelers({ rows, customerId }: { rows: AccountRows; customerId: string }) {
  const t = useTranslations("account.travelers")
  const td = useTranslations("account.trip.travelers")
  const locale = useLocale() as Locale
  const today = useToday()
  const catalog = useTripCatalog()
  const [open, setOpen] = useState<string | null>(null)
  const saved = rows.travelers.filter((person) => !person.bookingOnly).sort((a, b) => Number(b.relationship === "self") - Number(a.relationship === "self") || a.name.en.localeCompare(b.name.en))
  // A passport is checked against the next trip its traveler is on, else against today (DECISIONS P6a.9, P6b.7).
  const upcoming = tripsOf(rows, catalog.data, today).filter((trip) => trip.phase === "upcoming").sort((a, b) => a.booking.startDate.localeCompare(b.booking.startDate))
  const tripEndOf = (id: string) => upcoming.find((trip) => trip.booking.travelerIds.includes(id))?.booking.endDate ?? null
  const entries: VaultEntry[] = saved.flatMap((person) => {
    const passport: VaultEntry = { id: `passport-${person.id}`, traveler: person, kind: "passport", label: t("vault.passportOf"), country: person.nationality, expiry: person.passport.expiry, masked: person.passport.masked || null, doc: rows.documents.find((doc) => doc.travelerId === person.id && doc.kind === "passport") ?? null, tripEnd: tripEndOf(person.id) }
    const docs = rows.documents.filter((doc) => doc.travelerId === person.id && doc.kind !== "passport").map((doc): VaultEntry => ({ id: doc.id, traveler: person, kind: doc.kind, label: doc.label[locale], country: doc.country, expiry: doc.expiry, masked: null, doc, tripEnd: null }))
    return [passport, ...docs]
  })
  const attention = entries.filter((entry) => ["short", "expired"].includes(expiryState(entry.expiry, today, entry.kind === "passport" ? "passport" : "document", entry.tripEnd)))
  return (
    <div className="account-page" data-travelers-page="">
      <AccountPageHead
        title={t("title")}
        lead={t("lead")}
        actions={
          open !== "new" ? (
            <Button type="button" className="h-11" onClick={() => setOpen("new")} onPointerEnter={preloadForm} onFocus={preloadForm} data-profile-add="">
              <UserPlus aria-hidden="true" className="size-4" />
              {t("add")}
            </Button>
          ) : null
        }
      />
      {attention.length ? (
        <section className="account-card attention" aria-labelledby="attention-title" data-attention={attention.length}>
          <h2 id="attention-title" className="flex items-center gap-2 text-[0.9375rem] font-semibold">
            <AlertTriangle aria-hidden="true" className="size-4 text-warning-text" />
            {t("attention", { count: attention.length })}
          </h2>
          <ul className="grid grid-cols-1 gap-1 text-[0.875rem]">
            {attention.map((entry) => (
              <li key={entry.id}>
                <bdi>{entry.traveler.name[locale]}</bdi>
                {separator(locale)}
                {entry.label}
                {separator(locale)}
                {entry.expiry && entry.expiry <= today ? t("expiredOn", { date: formatDay(locale, entry.expiry) }) : entry.kind === "passport" && entry.tripEnd ? t("passportTrip", { date: formatDay(locale, entry.expiry as ISODate) }) : t("endsOn", { date: formatDay(locale, entry.expiry as ISODate), count: diffDays(today, entry.expiry as ISODate) })}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {open === "new" ? (
        <Suspense fallback={<FormBone />}>
          <TravelerForm row={null} customerId={customerId} today={today} onDone={() => setOpen(null)} />
        </Suspense>
      ) : null}
      <section className="grid grid-cols-1 gap-3" aria-labelledby="people-title" data-people={saved.length}>
        <h2 id="people-title" className="type-h3">
          {t("people")}
        </h2>
        {saved.length === 0 ? (
          <div className="account-card">
            <EmptyState illustration="passport" name="travelers" title={t("empty.title")} body={t("empty.body")} actions={<Button type="button" className="h-11" onClick={() => setOpen("new")} onPointerEnter={preloadForm} onFocus={preloadForm}>{t("add")}</Button>} />
          </div>
        ) : (
          <ul className="people-grid">
            {saved.map((person) =>
              open === person.id ? (
                <li key={person.id} className="people-wide">
                  <Suspense fallback={<FormBone />}>
                    <TravelerForm row={person} customerId={customerId} today={today} onDone={() => setOpen(null)} />
                  </Suspense>
                </li>
              ) : (
                <li key={person.id} className="account-card person-card" data-person={person.id}>
                  <div className="flex items-start gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/api/avatar/${encodeURIComponent(person.id)}.svg`} alt="" width={48} height={48} className="size-12 rounded-full bg-muted" />
                    <div className="min-w-0 flex-1">
                      <h3 className="text-[0.9375rem] font-semibold">
                        <bdi>{person.name[locale]}</bdi>
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        {t(`form.relationships.${person.relationship}`)}
                        {separator(locale)}
                        {t(`genders.${person.gender}`)}
                        {separator(locale)}
                        {t("age", { count: ageOn(person.dateOfBirth, today) })}
                      </p>
                    </div>
                  </div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[0.8125rem]">
                    <div>
                      <dt className="text-xs text-muted-foreground">{t("born")}</dt>
                      <dd>{formatDay(locale, person.dateOfBirth)}</dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">{t("nationality")}</dt>
                      <dd className="flex items-center gap-1.5">
                        <Flag code={person.nationality} className="h-3.5 w-5 rounded-[2px]" />
                        <span dir="ltr">{person.nationality.toUpperCase()}</span>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">{t("passport")}</dt>
                      <dd dir="ltr" className="text-start font-mono" data-masked="">
                        {person.passport.masked || "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-muted-foreground">{t("expires")}</dt>
                      <dd className="grid justify-items-start gap-1">
                        {formatDay(locale, person.passport.expiry)}
                        {(() => {
                          const state = expiryState(person.passport.expiry, today, "passport", tripEndOf(person.id))
                          return (
                            <ExpiryChip state={state} data-passport={state}>
                              {state === "expired" ? t("vault.chips.expired") : state === "short" ? t("vault.chips.passportShort") : t("vault.chips.ok")}
                            </ExpiryChip>
                          )
                        })()}
                      </dd>
                    </div>
                  </dl>
                  <ul className="grid grid-cols-1 gap-1 text-[0.8125rem]">
                    <li className="flex items-start gap-2">
                      <UtensilsCrossed aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                      {person.dietary.length ? person.dietary.map((need) => td(`diet.${need}`)).join(locale === "fa" ? "، " : ", ") : t("noDiet")}
                    </li>
                    <li className="flex items-start gap-2">
                      <Accessibility aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                      {person.accessibilityFlag ? t("accessYes") : t("accessNo")}
                    </li>
                  </ul>
                  <div className="mt-auto flex flex-wrap gap-2 border-t border-border pt-3">
                    <Button type="button" variant="outline" size="sm" className="h-10" onClick={() => setOpen(person.id)} onPointerEnter={preloadForm} onFocus={preloadForm} aria-label={t("editOf", { name: person.name[locale] })} data-profile-edit={person.id}>
                      <PencilLine aria-hidden="true" className="size-4" />
                      {t("edit")}
                    </Button>
                    {person.relationship !== "self" ? (
                      <ConfirmInline
                        label={t("remove")}
                        icon={<Trash2 aria-hidden="true" className="size-4" />}
                        question={t("removeAsk")}
                        confirm={t("removeYes")}
                        keep={t("keep")}
                        data-profile-remove={person.id}
                        onConfirm={async () => {
                          try {
                            await myKarvanApi.removeTraveler(customerId, person.id)
                            toast.success(t("removed", { name: person.name[locale] }))
                          } catch {
                            toast.error(t("failed"))
                          }
                        }}
                      />
                    ) : null}
                  </div>
                </li>
              ),
            )}
          </ul>
        )}
      </section>
      <Vault entries={entries} travelers={saved} customerId={customerId} today={today} />
    </div>
  )
}

function Skeleton() {
  return (
    <div className="account-page">
      <Bone className="h-16 w-full max-w-lg" />
      <div className="people-grid">
        {[0, 1, 2].map((key) => (
          <Bone key={key} className="h-72 w-full" />
        ))}
      </div>
    </div>
  )
}

/** §9.8: saved co-travelers and the document vault. */
export function TravelersPage() {
  return <AccountGate skeleton={<Skeleton />}>{(rows, customerId) => <Travelers rows={rows} customerId={customerId} />}</AccountGate>
}
