"use client"

import { Copy, Download, KeyRound, ShieldCheck } from "lucide-react"
import dynamic from "next/dynamic"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"
import { toast } from "sonner"

import { OtpField } from "@/components/auth/otp-field"
import { Button } from "@/components/ui/button"
import { setAccountTwoFactor } from "@/lib/auth/accounts"
import { enableTwoStep, newRecoveryCodes } from "@/lib/auth/security"
import { matchTotp, newTotpSecret, otpauthUri, stepOf, totpAt, TOTP_STEP_SECONDS } from "@/lib/auth/totp"
import { nowMs } from "@/lib/clock"
import { useSecondNow } from "@/lib/clock-react"
import { copyText } from "@/lib/copy-text"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

const Qr = dynamic(() => import("@/components/site/checkout/booking-qr").then((module) => module.BookingQr), { ssr: false, loading: () => <span className="block size-44 rounded-control bg-muted" /> })

/** "What your app shows now", for a visitor trying the demo without an authenticator app: the same six digits, said to be the demo's. */
function DemoCode({ secret }: { secret: string }) {
  const t = useTranslations("account.settings.security.setup")
  const locale = useLocale() as Locale
  const now = useSecondNow()
  if (now === null) return null
  const left = TOTP_STEP_SECONDS - (Math.floor(now / 1000) % TOTP_STEP_SECONDS)
  return (
    <p className="rounded-control bg-muted/70 px-3 py-2 text-[0.8125rem]" data-demo-totp="">
      {t.rich("demoCode", {
        code: () => (
          <code dir="ltr" className="font-mono font-semibold" data-demo-totp-code="">
            {totpAt(secret, stepOf(now)).replace(/^(\d{3})(\d{3})$/, "$1 $2")}
          </code>
        ),
        seconds: formatNumber(locale, left),
      })}
    </p>
  )
}

/**
 * Turning on two-step sign-in (§9.11): scan the QR (or type the key), prove the app has it with one code, then keep the recovery codes.
 * Nothing changes until the code matches; the codes are shown once and kept only as fingerprints (`security.ts`). Arrives on "Turn on"
 * with its QR (P6b, "Weight").
 */
export default function TwoStepSetup({ customerId, accountId, email, onDone, onCancel }: { customerId: string; accountId: string | null; email: string; onDone: () => void; onCancel: () => void }) {
  const t = useTranslations("account.settings.security.setup")
  const [secret] = useState(newTotpSecret)
  const [codes] = useState(() => newRecoveryCodes())
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [code, setCode] = useState("")
  const [matched, setMatched] = useState<number | null>(null)
  const [problem, setProblem] = useState<string | undefined>()
  const [kept, setKept] = useState(false)
  const uri = otpauthUri(secret, email, "Karvan")
  const check = (value: string) => {
    const at = matchTotp(secret, value, nowMs(), null)
    if (at === null) {
      setCode("")
      setProblem("codeWrong")
      return
    }
    setMatched(at)
    setProblem(undefined)
    setStep(3)
  }
  const text = [t("fileTitle"), "", ...codes, "", t("fileNote")].join("\n")
  return (
    <section className="account-card grid content-start gap-4" aria-labelledby="setup-title" data-two-step-setup={step}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 id="setup-title" className="type-h4">
          {t("title")}
        </h3>
        <ol className="setup-steps" aria-label={t("stepsLabel")}>
          {[1, 2, 3].map((index) => (
            <li key={index} className={cn(index === step && "setup-step-now", index < step && "setup-step-done")} aria-current={index === step ? "step" : undefined}>
              {t(`steps.${index as 1 | 2 | 3}`)}
            </li>
          ))}
        </ol>
      </div>
      {step === 1 ? (
        <div className="grid gap-4 md:grid-cols-[auto_minmax(0,1fr)] md:items-start" data-setup-step="scan">
          <div className="justify-self-center rounded-card bg-muted p-3">
            <Qr value={uri} label={t("qrLabel")} size={176} />
          </div>
          <div className="grid gap-3">
            <p className="text-[0.875rem]">{t("scan")}</p>
            <div className="grid gap-1">
              <span className="text-xs text-muted-foreground">{t("keyLabel")}</span>
              <code dir="ltr" className="gift-code text-start" data-totp-secret="">
                {secret.replace(/(.{4})/g, "$1 ").trim()}
              </code>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="button" className="h-11" onClick={() => setStep(2)} data-setup-next="">
                {t("scanned")}
              </Button>
              <Button type="button" variant="ghost" className="h-11" onClick={onCancel}>
                {t("cancel")}
              </Button>
            </div>
          </div>
        </div>
      ) : step === 2 ? (
        <form
          className="grid max-w-md gap-3"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            if (code.length < 6) return setProblem("codeShort")
            check(code)
          }}
          data-setup-step="code"
        >
          <OtpField id="setup-code" label={t("codeLabel")} value={code} onValue={(value) => { setCode(value); setProblem(undefined) }} onComplete={check} problem={problem} />
          <DemoCode secret={secret} />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" className="h-11" data-setup-verify="">
              <ShieldCheck aria-hidden="true" className="size-4" />
              {t("verify")}
            </Button>
            <Button type="button" variant="ghost" className="h-11" onClick={() => setStep(1)}>
              {t("back")}
            </Button>
          </div>
        </form>
      ) : (
        <div className="grid gap-3" data-setup-step="codes">
          <p className="flex items-start gap-2 text-[0.875rem]">
            <KeyRound aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary-text" />
            {t("codesLead")}
          </p>
          <ul className="recovery-codes" dir="ltr" data-recovery-codes="">
            {codes.map((item) => (
              <li key={item}>
                <code>{item}</code>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" className="h-10" onClick={async () => (await copyText(codes.join("\n"))) && toast.success(t("copied"))}>
              <Copy aria-hidden="true" className="size-4" />
              {t("copy")}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-10"
              onClick={() => {
                const link = document.createElement("a")
                link.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }))
                link.download = "karvan-recovery-codes.txt"
                link.click()
                URL.revokeObjectURL(link.href)
              }}
              data-codes-download=""
            >
              <Download aria-hidden="true" className="size-4" />
              {t("download")}
            </Button>
          </div>
          <label className="flex items-start gap-2 text-[0.875rem]">
            <input type="checkbox" checked={kept} onChange={(event) => setKept(event.target.checked)} className="mt-0.5 size-4 accent-primary" data-codes-kept="" />
            {t("kept")}
          </label>
          <Button
            type="button"
            className="h-11 justify-self-start"
            disabled={!kept || matched === null}
            onClick={() => {
              enableTwoStep(customerId, secret, codes, matched as number)
              if (accountId) setAccountTwoFactor(accountId, true)
              toast.success(t("on"))
              onDone()
            }}
            data-setup-finish=""
          >
            {t("finish")}
          </Button>
        </div>
      )}
    </section>
  )
}
