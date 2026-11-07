"use client"

import { Camera, Mail, Trash2 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { lazy, Suspense, useRef, useState } from "react"
import { toast } from "sonner"

import { AccountGate, Bone } from "@/components/account/parts"
import { CountryPicker } from "@/components/site/checkout/country-picker"
import { TextField } from "@/components/site/checkout/fields"
import { MiniSelect } from "@/components/site/tours/mini-select"
import { Button } from "@/components/ui/button"
import { avatarSrc, setAvatar, useAvatar } from "@/lib/account/avatar"
import type { AccountRows } from "@/lib/account/rows"
import { patchCustomer } from "@/lib/auth/customer-patch"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { Customer } from "@/lib/schemas/people"
import { VISITOR_CITIES } from "@/lib/site/visitor-cities"

const AvatarCrop = lazy(() => import("./avatar-crop"))
const PHOTO_LIMIT = 8 * 1024 * 1024
const BIO_LIMIT = 280

function Photo({ customer }: { customer: Customer }) {
  const t = useTranslations("account.settings.profile")
  const locale = useLocale() as Locale
  const photo = useAvatar(customer.id)
  const [file, setFile] = useState<File | null>(null)
  const [refused, setRefused] = useState<string | null>(null)
  const picker = useRef<HTMLInputElement>(null)
  return (
    <section className="account-card profile-photo" aria-labelledby="photo-title" data-avatar={photo ? "photo" : "drawing"}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={avatarSrc(photo, customer.avatarSeed)} alt="" width={96} height={96} className="size-24 rounded-full bg-muted object-cover" data-avatar-image="" />
      <div className="grid min-w-0 flex-1 gap-2">
        <h2 id="photo-title" className="type-h4">
          {t("photo")}
        </h2>
        <p className="text-[0.8125rem] text-muted-foreground">{t("photoNote", { limit: formatNumber(locale, 8) })}</p>
        <div className="flex flex-wrap gap-2">
          <input
            ref={picker}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            tabIndex={-1}
            aria-label={t("choose")}
            onChange={(event) => {
              const chosen = event.target.files?.[0]
              if (picker.current) picker.current.value = ""
              if (!chosen) return
              if (chosen.size > PHOTO_LIMIT) return setRefused(t("tooBig", { limit: formatNumber(locale, 8) }))
              setRefused(null)
              setFile(chosen)
            }}
            data-avatar-input=""
          />
          <Button type="button" variant="outline" className="h-10" onClick={() => picker.current?.click()} onPointerEnter={() => void import("./avatar-crop")} data-avatar-choose="">
            <Camera aria-hidden="true" className="size-4" />
            {photo ? t("change") : t("choose")}
          </Button>
          {photo ? (
            <Button
              type="button"
              variant="ghost"
              className="h-10"
              onClick={() => {
                setAvatar(customer.id, null)
                toast.success(t("removed"))
              }}
              data-avatar-remove=""
            >
              <Trash2 aria-hidden="true" className="size-4" />
              {t("remove")}
            </Button>
          ) : null}
        </div>
        {refused ? (
          <p role="alert" className="text-[0.8125rem] text-destructive-text" data-avatar-refused="">
            {refused}
          </p>
        ) : null}
      </div>
      {file ? (
        <Suspense fallback={null}>
          <AvatarCrop
            file={file}
            open
            onOpenChange={(open) => !open && setFile(null)}
            onDone={(dataUrl) => {
              setAvatar(customer.id, dataUrl)
              setFile(null)
              toast.success(t("saved"))
            }}
          />
        </Suspense>
      ) : null}
    </section>
  )
}

/** Personal details, the home airport and a few words: one form, one Save. The e-mail is the sign-in's and isn't changed here. */
function Details({ customer }: { customer: Customer }) {
  const t = useTranslations("account.settings.profile")
  const tc = useTranslations("checkout.travelers")
  const locale = useLocale() as Locale
  const [name, setName] = useState(customer.name[locale] || customer.name.en)
  const [phone, setPhone] = useState(customer.phone)
  const [country, setCountry] = useState<string | null>(customer.countryCode || null)
  const [city, setCity] = useState(customer.city[locale] || customer.city.en)
  const [home, setHome] = useState<string | null>(customer.preferences.homeCity ?? null)
  const [bio, setBio] = useState(customer.preferences.bio ?? "")
  const [attempted, setAttempted] = useState(false)
  const nameProblem = attempted && !name.trim() ? { code: "givenName" } : undefined
  return (
    <form
      className="account-card grid grid-cols-1 content-start gap-4"
      noValidate
      data-profile-details=""
      onSubmit={(event) => {
        event.preventDefault()
        setAttempted(true)
        if (!name.trim()) return
        try {
          const clean = name.trim().replace(/\s+/g, " ")
          patchCustomer(customer.id, {
            name: { ...customer.name, [locale]: clean, ...(locale === "en" || !customer.name.en ? { en: clean } : {}) },
            phone: phone.trim(),
            countryCode: country ?? customer.countryCode,
            city: { ...customer.city, [locale]: city.trim() },
            preferences: { ...customer.preferences, homeCity: home ?? undefined, bio: bio.trim().slice(0, BIO_LIMIT) },
          })
          toast.success(t("detailsSaved"))
        } catch {
          toast.error(t("failed"))
        }
      }}
    >
      <h2 className="type-h4">{t("details")}</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <TextField id="profile-name" label={t("name")} value={name} onValue={setName} problem={nameProblem} placeholder={t("namePlaceholder")} autoComplete="name" />
        <div className="grid gap-1.5">
          <span className="text-sm font-medium">{t("email")}</span>
          <p className="flex min-h-11 items-center gap-2 rounded-control border border-dashed border-border px-3 text-[0.875rem]" dir="ltr" data-profile-email="">
            <Mail aria-hidden="true" className="size-4 text-muted-foreground" />
            <span className="truncate">{customer.email}</span>
          </p>
          <p className="text-xs text-muted-foreground">{t("emailNote")}</p>
        </div>
        <TextField id="profile-phone" label={t("phone")} value={phone} onValue={setPhone} placeholder="+1 555 0100" autoComplete="tel" inputMode="tel" ltr optional={t("optional")} />
        <CountryPicker id="profile-country" label={t("country")} value={country} onValue={setCountry} placeholder={tc("placeholders.country")} />
        <TextField id="profile-city" label={t("city")} value={city} onValue={setCity} placeholder={t("cityPlaceholder")} autoComplete="address-level2" optional={t("optional")} />
        <div className="grid gap-1.5">
          <span id="profile-home-label" className="text-sm font-medium">
            {t("home")}
          </span>
          <MiniSelect
            label={t("home")}
            value={home}
            placeholder={t("homePlaceholder")}
            options={VISITOR_CITIES.map((item) => ({ id: item.id, label: `${item[locale]} (${item.airport})` }))}
            onChange={setHome}
            className="w-full"
            align="start"
          />
          <p className="text-xs text-muted-foreground">{t("homeNote")}</p>
        </div>
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="profile-bio" className="text-sm font-medium">
          {t("bio")}
        </label>
        <textarea id="profile-bio" value={bio} onChange={(event) => setBio(event.target.value.slice(0, BIO_LIMIT))} rows={3} dir="auto" placeholder={t("bioPlaceholder")} className="account-composer-input" data-profile-bio="" />
        <p className="text-xs text-muted-foreground">{t("bioNote", { left: formatNumber(locale, BIO_LIMIT - bio.length) })}</p>
      </div>
      <Button type="submit" className="h-11 justify-self-start" data-profile-save-details="">
        {t("save")}
      </Button>
    </form>
  )
}

function Profile({ rows }: { rows: AccountRows }) {
  const customer = rows.customer
  if (!customer) return <Bone className="h-96 w-full" />
  return (
    <div className="grid grid-cols-1 gap-4" data-settings-page="profile">
      <Photo customer={customer} />
      <Details customer={customer} />
    </div>
  )
}

/** §9.11's Profile (row 40). */
export function ProfilePage() {
  return (
    <AccountGate
      skeleton={
        <div className="grid gap-4">
          <Bone className="h-36 w-full" />
          <Bone className="h-96 w-full" />
        </div>
      }
    >
      {(rows) => <Profile rows={rows} />}
    </AccountGate>
  )
}
