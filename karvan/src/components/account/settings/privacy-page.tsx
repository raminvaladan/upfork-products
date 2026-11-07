"use client"

import { CircleCheck, Download, FileJson, ShieldAlert, Trash2 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"
import { toast } from "sonner"

import { AccountGate, Bone } from "@/components/account/parts"
import { Button } from "@/components/ui/button"
import { closeAccount, isSharedDemo } from "@/lib/account/close"
import type { AccountRows } from "@/lib/account/rows"
import { recoveryLeft, securityOf, signInsOf } from "@/lib/auth/security"
import { nowInstant } from "@/lib/clock"
import { useToday } from "@/lib/clock-react"
import { toLatinDigits } from "@/lib/digits"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { useRouter } from "@/lib/i18n/navigation"
import { useRoleStore } from "@/stores/shell"

/**
 * Everything the session's own rows hold, as one JSON file (§9.11): what `useAccount()` gave this page, so it can hold nobody else's.
 * Gift cards sent to someone keep the recipient's name and drop their e-mail; the two-step secret and the recovery codes' fingerprints
 * are left out (they're keys, not data about the person); a document is its record, not its file.
 */
export function exportOf(rows: AccountRows, customerId: string, at: string) {
  const email = rows.customer?.email.trim().toLowerCase() ?? ""
  const security = securityOf(customerId)
  return {
    exported: at,
    format: "karvan-my-data/1",
    customer: rows.customer,
    travelers: rows.travelers,
    bookings: rows.bookings,
    payments: rows.payments,
    refunds: rows.refunds,
    invoices: rows.invoices,
    messages: rows.threads,
    reviews: rows.reviews,
    points: rows.rewards,
    wishlist: rows.collections,
    notifications: rows.notifications,
    savedCards: rows.savedMethods,
    invitations: rows.referrals,
    documents: rows.documents,
    giftCards: rows.giftCards.map((card) => (card.recipientEmail.trim().toLowerCase() === email ? card : { ...card, recipientEmail: undefined, purchase: undefined })),
    requests: rows.leads,
    security: { twoStep: security.totp !== null, since: security.totp?.since ?? null, recoveryCodesLeft: recoveryLeft(customerId), devicesSignedOut: security.signedOut, signInsInThisBrowser: signInsOf(customerId).map((row) => row.at) },
  }
}

function Download_({ rows, customerId }: { rows: AccountRows; customerId: string }) {
  const t = useTranslations("account.settings.privacy.download")
  const today = useToday()
  const [done, setDone] = useState(false)
  const count = Object.values(rows).reduce((sum, value) => sum + (Array.isArray(value) ? value.length : 0), 0)
  const locale = useLocale() as Locale
  return (
    <section className="account-card grid content-start gap-3" aria-labelledby="download-title" data-download="">
      <h2 id="download-title" className="type-h4 flex items-center gap-2">
        <FileJson aria-hidden="true" className="size-5 text-primary-text" />
        {t("title")}
      </h2>
      <p className="max-w-prose text-[0.875rem] text-muted-foreground">{t("lead", { count: formatNumber(locale, count) })}</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          className="h-11"
          onClick={() => {
            const file = new Blob([JSON.stringify(exportOf(rows, customerId, nowInstant()), null, 2)], { type: "application/json" })
            const link = document.createElement("a")
            link.href = URL.createObjectURL(file)
            // Named by the day only: no name or e-mail in a download's name.
            link.download = `karvan-my-data-${today}.json`
            link.click()
            URL.revokeObjectURL(link.href)
            setDone(true)
          }}
          data-download-data=""
        >
          <Download aria-hidden="true" className="size-4" />
          {t("button")}
        </Button>
        {done ? (
          <span className="flex items-center gap-1.5 text-[0.8125rem] text-success-text" role="status">
            <CircleCheck aria-hidden="true" className="size-4" />
            {t("done")}
          </span>
        ) : null}
      </div>
      <p className="text-xs text-muted-foreground">{t("note")}</p>
    </section>
  )
}

/**
 * Deleting the account, in three calm steps that can't be mistaken (LESSONS P6b.8): what goes and what stays, then a typed word, then
 * one red button. Nothing is red until the last step; Keep my account is always the other choice, and Escape-free: it's a page, not a
 * dialog that a stray key could dismiss half-way.
 */
function Delete({ rows, customerId }: { rows: AccountRows; customerId: string }) {
  const t = useTranslations("account.settings.privacy.delete")
  const router = useRouter()
  const signOut = useRoleStore((state) => state.signOut)
  const [step, setStep] = useState<0 | 1 | 2>(0)
  const [typed, setTyped] = useState("")
  const [busy, setBusy] = useState(false)
  const demo = isSharedDemo(customerId)
  const word = t("word")
  const matches = [word, "DELETE"].some((target) => toLatinDigits(typed).trim().toLocaleUpperCase() === target.toLocaleUpperCase())
  return (
    <section className="account-card grid content-start gap-3 delete-card" aria-labelledby="delete-title" data-delete-step={step}>
      <h2 id="delete-title" className="type-h4 flex items-center gap-2">
        <ShieldAlert aria-hidden="true" className="size-5 text-muted-foreground" />
        {t("title")}
      </h2>
      {step === 0 ? (
        <>
          <p className="max-w-prose text-[0.875rem] text-muted-foreground">{demo ? t("leadDemo") : t("lead")}</p>
          <Button type="button" variant="outline" className="h-11 justify-self-start" onClick={() => setStep(1)} data-delete-start="">
            {t("start")}
          </Button>
        </>
      ) : null}
      {step >= 1 ? (
        <div className="grid gap-4 md:grid-cols-2" data-delete-what="">
          <div className="grid content-start gap-1.5">
            <p className="text-[0.875rem] font-semibold">{t("goes")}</p>
            <ul className="delete-list">
              {(demo ? (["demoChanges", "demoSettings", "demoFiles"] as const) : (["signIn", "profile", "saved", "settings", "files"] as const)).map((key) => (
                <li key={key}>{t(`gone.${key}`)}</li>
              ))}
            </ul>
          </div>
          <div className="grid content-start gap-1.5">
            <p className="text-[0.875rem] font-semibold">{t("stays")}</p>
            <ul className="delete-list">
              {(demo ? (["demoTraveler", "others"] as const) : (["bookings", "reviews", "others"] as const)).map((key) => (
                <li key={key}>{t(`kept.${key}`)}</li>
              ))}
            </ul>
          </div>
        </div>
      ) : null}
      {step === 1 ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" className="h-11" onClick={() => setStep(2)} data-delete-next="">
            {t("next")}
          </Button>
          <Button type="button" variant="ghost" className="h-11" onClick={() => setStep(0)}>
            {t("keep")}
          </Button>
        </div>
      ) : null}
      {step === 2 ? (
        <form
          className="grid max-w-md gap-3"
          noValidate
          onSubmit={async (event) => {
            event.preventDefault()
            if (!matches || busy) return
            setBusy(true)
            try {
              const result = await closeAccount(rows, customerId)
              signOut()
              toast.success(result === "reset" ? t("doneDemo") : t("done"))
              router.replace("/")
            } catch {
              toast.error(t("failed"))
              setBusy(false)
            }
          }}
          data-delete-form=""
        >
          <label htmlFor="delete-word" className="text-[0.875rem]">
            {t.rich("type", { word: () => <strong dir="auto">{word}</strong> })}
          </label>
          <input id="delete-word" value={typed} onChange={(event) => setTyped(event.target.value)} autoComplete="off" spellCheck={false} dir="auto" className="account-input" aria-describedby="delete-word-hint" data-delete-word="" />
          <p id="delete-word-hint" className="text-xs text-muted-foreground">
            {t("typeHint")}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="submit" variant="destructive" className="h-11" disabled={!matches || busy} aria-busy={busy || undefined} data-delete-confirm="">
              <Trash2 aria-hidden="true" className="size-4" />
              {demo ? t("confirmDemo") : t("confirm")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="h-11"
              onClick={() => {
                setStep(0)
                setTyped("")
              }}
            >
              {t("keep")}
            </Button>
          </div>
        </form>
      ) : null}
    </section>
  )
}

/** §9.11's Privacy (row 40): download my data, delete my account. */
export function PrivacyPage() {
  return (
    <AccountGate skeleton={<Bone className="h-96 w-full" />}>
      {(rows, customerId) => (
        <div className="grid grid-cols-1 gap-4" data-settings-page="privacy">
          <Download_ rows={rows} customerId={customerId} />
          <Delete rows={rows} customerId={customerId} />
        </div>
      )}
    </AccountGate>
  )
}
