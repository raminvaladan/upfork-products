"use client"

import { Upload } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useRef, useState } from "react"
import { toast } from "sonner"

import { CountryPicker } from "@/components/site/checkout/country-picker"
import { DateField } from "@/components/site/checkout/date-field"
import { TextField } from "@/components/site/checkout/fields"
import { Button } from "@/components/ui/button"
import { FILE_LIMIT_BYTES, FILE_TYPES, mb, putFile } from "@/lib/account/file-store"
import { myKarvanApi } from "@/lib/api/people"
import { addMonths, type ISODate } from "@/lib/clock"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { Traveler } from "@/lib/schemas/people"

const KINDS = ["passport", "visa", "vaccination", "insurance", "other"] as const
/** A kept file's name says what it is, never what the traveler called it: a photo named after a passport number keeps the number out. */
const neutralName = (kind: string, type: string) => `${kind}.${type === "application/pdf" ? "pdf" : type.split("/")[1] ?? "jpg"}`

/** The vault's add form (§9.8), its own chunk: it brings the checkout's date and country fields, which the vault's list doesn't need. */
export default function DocumentForm({ travelers, customerId, today, onDone }: { travelers: Traveler[]; customerId: string; today: ISODate; onDone: () => void }) {
  const t = useTranslations("account.travelers.vault")
  const tc = useTranslations("checkout.travelers")
  const locale = useLocale() as Locale
  const [traveler, setTraveler] = useState(travelers[0]?.id ?? "")
  const [kind, setKind] = useState<(typeof KINDS)[number]>("visa")
  const [label, setLabel] = useState("")
  const [country, setCountry] = useState<string | null>(null)
  const [expiry, setExpiry] = useState<ISODate | null>(null)
  const [noEnd, setNoEnd] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [refused, setRefused] = useState<string | null>(null)
  const [attempted, setAttempted] = useState(false)
  const [busy, setBusy] = useState(false)
  const picker = useRef<HTMLInputElement>(null)
  const needsCountry = kind === "visa" || kind === "passport"
  const problem = { label: !label.trim() && kind !== "passport", country: needsCountry && !country, expiry: !noEnd && !expiry }
  const pick = (list: FileList | null) => {
    const chosen = list?.[0]
    if (picker.current) picker.current.value = ""
    if (!chosen) return
    if (chosen.size > FILE_LIMIT_BYTES) return setRefused(t("tooBig", { size: formatNumber(locale, mb(chosen.size)), limit: formatNumber(locale, mb(FILE_LIMIT_BYTES)) }))
    if (!FILE_TYPES.includes(chosen.type)) return setRefused(t("wrongType"))
    setRefused(null)
    setFile(chosen)
  }
  const save = async () => {
    setAttempted(true)
    if (Object.values(problem).some(Boolean) || !traveler) return
    setBusy(true)
    try {
      const doc = await myKarvanApi.saveDocument(customerId, {
        travelerId: traveler,
        kind,
        country: needsCountry ? country : null,
        label: { en: label.trim() || t(`kinds.${kind}`), fa: label.trim() || t(`kinds.${kind}`) },
        expiry: noEnd ? null : expiry,
        file: file ? { name: neutralName(kind, file.type), size: file.size, type: file.type } : null,
      })
      if (file) await putFile(doc.id, file)
      toast.success(t("added"))
      onDone()
    } catch {
      toast.error(t("failed"))
    } finally {
      setBusy(false)
    }
  }
  return (
    <form
      className="account-card grid grid-cols-1 content-start gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        void save()
      }}
      data-doc-form=""
    >
      <h3 className="type-h4">{t("addTitle")}</h3>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">{t("whose")}</legend>
        <div className="flex flex-wrap gap-2">
          {travelers.map((person) => (
            <button key={person.id} type="button" aria-pressed={traveler === person.id} onClick={() => setTraveler(person.id)} className="filter-chip">
              <bdi>{person.name[locale]}</bdi>
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">{t("kind")}</legend>
        <div className="flex flex-wrap gap-2">
          {KINDS.map((item) => (
            <button key={item} type="button" aria-pressed={kind === item} onClick={() => setKind(item)} className="filter-chip" data-doc-kind={item}>
              {t(`kinds.${item}`)}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {kind !== "passport" ? <TextField id="doc-label" label={t("label")} value={label} onValue={setLabel} placeholder={t(`placeholders.${kind}`)} problem={attempted && problem.label ? { code: "docLabel" } : undefined} /> : null}
        {needsCountry ? <CountryPicker id="doc-country" label={t("country")} value={country} onValue={setCountry} placeholder={tc("placeholders.country")} problem={attempted && problem.country ? { code: "docCountry" } : undefined} /> : null}
        {!noEnd ? <DateField id="doc-expiry" label={t("expiry")} value={expiry} onValue={setExpiry} placeholder={tc("placeholders.date")} problem={attempted && problem.expiry ? { code: "docExpiry" } : undefined} from={addMonths(today, -24)} to={addMonths(today, 12 * 12)} defaultDay={addMonths(today, 6)} /> : null}
      </div>
      {kind !== "passport" ? (
        <label className="flex items-center gap-2 text-[0.875rem]">
          <input type="checkbox" checked={noEnd} onChange={(event) => setNoEnd(event.target.checked)} className="size-4 accent-primary" data-doc-no-end="" />
          {t("noEnd")}
        </label>
      ) : null}
      <div className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <input ref={picker} type="file" accept={FILE_TYPES.join(",")} className="sr-only" tabIndex={-1} aria-label={t("attach")} onChange={(event) => pick(event.target.files)} data-doc-file="" />
          <Button type="button" variant="outline" className="h-11" onClick={() => picker.current?.click()} data-doc-attach="">
            <Upload aria-hidden="true" className="size-4" />
            {file ? t("replace") : t("attach")}
          </Button>
          <span className="text-xs text-muted-foreground" data-doc-chosen={file ? "" : undefined}>
            {file ? t("chosen", { type: (file.type.split("/")[1] ?? "").toUpperCase(), size: formatNumber(locale, mb(file.size)) }) : t("attachNote", { limit: formatNumber(locale, mb(FILE_LIMIT_BYTES)) })}
          </span>
        </div>
        {refused ? (
          <p role="alert" className="text-[0.8125rem] text-destructive-text" data-doc-refused="">
            {refused}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="h-11" disabled={busy} aria-busy={busy || undefined} data-doc-save="">
          {t("save")}
        </Button>
        <Button type="button" variant="ghost" className="h-11" onClick={onDone}>
          {t("cancel")}
        </Button>
      </div>
    </form>
  )
}
