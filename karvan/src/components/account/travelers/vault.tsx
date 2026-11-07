"use client"

import { FileCheck2, FilePlus2, FileText, Plane, ShieldPlus, Stamp, Syringe, Trash2 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { lazy, Suspense, useEffect, useState } from "react"
import { toast } from "sonner"

import { ExpiryChip, expiryState } from "@/components/account/expiry-chip"
import { ConfirmInline } from "@/components/account/kit"
import { Bone } from "@/components/account/parts"
import { Flag } from "@/components/media/flag"
import { Button } from "@/components/ui/button"
import { FILES_EVENT, filesPersist, getFile, mb, removeFile } from "@/lib/account/file-store"
import { myKarvanApi } from "@/lib/api/people"
import { diffDays, type ISODate } from "@/lib/clock"
import { formatDay, formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { Traveler, TravelDocument } from "@/lib/schemas/people"
import { cn } from "@/lib/utils"

// The add form and the checkout's date and country fields arrive on intent (LESSONS P6b.16).
const DocumentForm = lazy(() => import("./document-form"))
const preloadForm = () => void import("./document-form")
const ICONS = { passport: Plane, visa: Stamp, vaccination: Syringe, insurance: ShieldPlus, other: FileText }

function useFilesPersist() {
  const [persist, setPersist] = useState<boolean | null>(null)
  useEffect(() => {
    let live = true
    void filesPersist().then((value) => live && setPersist(value))
    return () => {
      live = false
    }
  }, [])
  return persist
}

/** A document's file on this device: open it, or none here (another browser, or storage cleared). */
function FileState({ doc }: { doc: TravelDocument }) {
  const t = useTranslations("account.travelers.vault")
  const locale = useLocale() as Locale
  const [here, setHere] = useState<boolean | null>(null)
  useEffect(() => {
    let live = true
    if (!doc.file) {
      queueMicrotask(() => live && setHere(false))
      return
    }
    // The row can arrive before its bytes are stored (the write, then `putFile`): look again when a file lands.
    const look = () => void getFile(doc.id).then((blob) => live && setHere(blob !== null))
    look()
    window.addEventListener(FILES_EVENT, look)
    return () => {
      live = false
      window.removeEventListener(FILES_EVENT, look)
    }
  }, [doc.id, doc.file])
  if (!doc.file) return <span className="text-xs text-muted-foreground">{t("noScan")}</span>
  return here ? (
    <button
      type="button"
      className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-text underline-offset-4 hover:underline"
      onClick={async () => {
        const blob = await getFile(doc.id)
        if (blob) window.open(URL.createObjectURL(blob), "_blank", "noopener")
      }}
      data-doc-open={doc.id}
    >
      <FileCheck2 aria-hidden="true" className="size-3.5" />
      {t("scanHere", { type: (doc.file.type.split("/")[1] ?? "").toUpperCase(), size: formatNumber(locale, mb(doc.file.size)) })}
    </button>
  ) : here === false ? (
    <span className="text-xs text-muted-foreground">{t("scanElsewhere")}</span>
  ) : (
    <span className="text-xs text-muted-foreground">…</span>
  )
}

export type VaultEntry = { id: string; traveler: Traveler; kind: TravelDocument["kind"]; label: string; country: string | null; expiry: ISODate | null; masked: string | null; doc: TravelDocument | null; tripEnd: ISODate | null }

/** The document vault (§9.8): each traveler's passport from their own row, then what's been added for them, with expiry reminders. */
export function Vault({ entries, travelers, customerId, today }: { entries: VaultEntry[]; travelers: Traveler[]; customerId: string; today: ISODate }) {
  const t = useTranslations("account.travelers.vault")
  const locale = useLocale() as Locale
  const [adding, setAdding] = useState(false)
  const persist = useFilesPersist()
  return (
    <section className="grid grid-cols-1 gap-3" aria-labelledby="vault-title" data-vault={entries.length}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="vault-title" className="type-h3">
            {t("title")}
          </h2>
          <p className="mt-0.5 max-w-prose text-[0.8125rem] text-muted-foreground" data-files-note={persist === false ? "memory" : "browser"}>
            {persist === false ? t("leadMemory") : t("lead")}
          </p>
        </div>
        {!adding && travelers.length ? (
          <Button type="button" className="h-11" onClick={() => setAdding(true)} onPointerEnter={preloadForm} onFocus={preloadForm} data-doc-add="">
            <FilePlus2 aria-hidden="true" className="size-4" />
            {t("add")}
          </Button>
        ) : null}
      </div>
      {adding ? (
        <Suspense fallback={<Bone className="block h-80 rounded-[var(--radius-card)]" />}>
          <DocumentForm travelers={travelers} customerId={customerId} today={today} onDone={() => setAdding(false)} />
        </Suspense>
      ) : null}
      {entries.length === 0 ? (
        <p className="account-card text-[0.875rem] text-muted-foreground" data-empty="vault">
          {t("none")}
        </p>
      ) : (
        <ul className="vault-grid">
          {entries.map((entry) => {
            const Icon = ICONS[entry.kind]
            const state = expiryState(entry.expiry, today, entry.kind === "passport" ? "passport" : "document", entry.tripEnd)
            const days = entry.expiry ? diffDays(today, entry.expiry) : null
            return (
              <li key={entry.id} className="account-card vault-item" data-vault-entry={entry.id} data-expiry={state}>
                <div className="flex items-start gap-3">
                  <span className="earn-icon" aria-hidden="true">
                    <Icon className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[0.9375rem] font-semibold">{entry.label}</h3>
                    <p className="text-xs text-muted-foreground">
                      <bdi>{entry.traveler.name[locale]}</bdi>
                    </p>
                  </div>
                  {entry.country ? <Flag code={entry.country} className="h-4 w-6 rounded-[2px]" /> : null}
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[0.8125rem]">
                  {entry.masked ? (
                    <div>
                      <dt className="text-xs text-muted-foreground">{t("number")}</dt>
                      <dd dir="ltr" className="text-start font-mono" data-masked="">
                        {entry.masked}
                      </dd>
                    </div>
                  ) : null}
                  <div>
                    <dt className="text-xs text-muted-foreground">{t("expiry")}</dt>
                    <dd className="grid justify-items-start gap-1">
                      {entry.expiry ? formatDay(locale, entry.expiry) : t("forLife")}
                      <ExpiryChip state={state} data-expiry-chip={state}>
                        {state === "expired" ? t("chips.expired") : state === "short" ? (entry.kind === "passport" ? t("chips.passportShort") : t("chips.soon", { count: days ?? 0 })) : state === "none" ? t("chips.none") : t("chips.ok")}
                      </ExpiryChip>
                    </dd>
                  </div>
                </dl>
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  {entry.doc ? <FileState doc={entry.doc} /> : <span className="text-xs text-muted-foreground">{t("fromProfile")}</span>}
                  {entry.doc ? (
                    <ConfirmInline
                      label={t("remove")}
                      icon={<Trash2 aria-hidden="true" className="size-4" />}
                      question={t("removeAsk")}
                      confirm={t("removeYes")}
                      keep={t("keep")}
                      data-doc-remove={entry.id}
                      onConfirm={async () => {
                        try {
                          await myKarvanApi.removeDocument(customerId, entry.id)
                          await removeFile(entry.id)
                          toast.success(t("removed"))
                        } catch {
                          toast.error(t("failed"))
                        }
                      }}
                    />
                  ) : null}
                </div>
              </li>
            )
          })}
        </ul>
      )}
      <p className={cn("text-xs text-muted-foreground")}>{t("reminders")}</p>
    </section>
  )
}
