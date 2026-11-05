"use client"

import { Check, Copy, TriangleAlert } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { QRCodeSVG } from "qrcode.react"
import { useState, type ReactNode } from "react"

import { siteConfig } from "@/config/site"
import { copyText } from "@/lib/copy-text"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { BANK_HOLD_WORKING_DAYS, USDT_WINDOW_MINUTES } from "@/lib/pricing"

/** A value someone will paste into their bank or their wallet: read left to right, in mono, with a copy that says honestly whether it worked. */
export function CopyRow({ label, value, sample, name }: { label: string; value: string; sample?: boolean; name: string }) {
  const t = useTranslations("checkout.transfer")
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle")
  return (
    <div className="checkout-copy-row" data-copy-row={name}>
      <dt className="text-xs text-muted-foreground">
        {label}
        {sample ? <span className="checkout-sample" data-sample-chip="">{t("sample")}</span> : null}
      </dt>
      <dd className="flex min-w-0 items-center justify-between gap-2">
        <span dir="ltr" className="min-w-0 font-mono text-[0.8125rem] font-medium break-all" data-copy-value={name}>
          {value}
        </span>
        <button
          type="button"
          className="checkout-chip shrink-0"
          aria-label={t("copy", { label })}
          data-copy={name}
          onClick={async () => {
            setState((await copyText(value)) ? "copied" : "failed")
            window.setTimeout(() => setState("idle"), 2400)
          }}
        >
          {state === "copied" ? <Check aria-hidden="true" className="size-3.5" /> : <Copy aria-hidden="true" className="size-3.5" />}
          <span aria-live="polite">{state === "copied" ? t("copied") : state === "failed" ? t("copyFailed") : t("copyShort")}</span>
        </button>
      </dd>
    </div>
  )
}

/** What a transfer needs, from `siteConfig.payment` and nowhere else. The IBAN is a sample that fails its own check, and says so. */
export function BankPanel({ amount, reference, children }: { amount: string; reference?: string; children?: ReactNode }) {
  const t = useTranslations("checkout.transfer")
  const locale = useLocale() as Locale
  const { bank } = siteConfig.payment
  return (
    <div className="checkout-transfer" data-bank-panel="">
      <p className="text-sm">{t("bankLead", { days: formatNumber(locale, BANK_HOLD_WORKING_DAYS) })}</p>
      <dl className="mt-3 flex flex-col gap-2.5">
        <CopyRow label={t("iban")} value={bank.iban} sample name="iban" />
        <div className="checkout-copy-row">
          <dt className="text-xs text-muted-foreground">{t("beneficiary")}</dt>
          <dd className="text-sm font-medium">{bank.beneficiary[locale]}</dd>
        </div>
        <div className="checkout-copy-row">
          <dt className="text-xs text-muted-foreground">{t("bank")}</dt>
          <dd className="text-sm font-medium">{bank.bankName[locale]}</dd>
        </div>
        <div className="checkout-copy-row">
          <dt className="text-xs text-muted-foreground">{t("amount")}</dt>
          <dd className="text-sm font-medium" data-transfer-amount="">
            {amount}
          </dd>
        </div>
        {reference ? <CopyRow label={t("reference")} value={reference} name="reference" /> : null}
      </dl>
      {reference ? null : <p className="checkout-hint mt-2.5">{t("referenceLater")}</p>}
      <p className="checkout-hint mt-1.5">{t("sampleNote")}</p>
      {children}
    </div>
  )
}

/** The QR holds exactly the address beside it: the same sample, failing the same check. */
export function UsdtPanel({ amount, booked, children }: { amount: string; booked?: boolean; children?: ReactNode }) {
  const t = useTranslations("checkout.transfer")
  const locale = useLocale() as Locale
  const address = siteConfig.payment.usdtTrc20
  return (
    <div className="checkout-transfer" data-usdt-panel="">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <span className="checkout-qr" data-usdt-qr="">
          <QRCodeSVG value={address} size={128} level="M" marginSize={1} title={t("qrTitle")} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm">{booked ? t("usdtLeadBooked") : t("usdtLead", { minutes: formatNumber(locale, USDT_WINDOW_MINUTES) })}</p>
          <dl className="mt-3 flex flex-col gap-2.5">
            <CopyRow label={t("address")} value={address} sample name="usdt" />
            <div className="checkout-copy-row">
              <dt className="text-xs text-muted-foreground">{t("amount")}</dt>
              <dd className="text-sm font-medium" data-transfer-amount="">
                {amount}
              </dd>
            </div>
          </dl>
        </div>
      </div>
      <p className="checkout-warning mt-3">
        <TriangleAlert aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        <span>{t("usdtNetwork")}</span>
      </p>
      <p className="checkout-hint mt-1.5">{t("sampleNote")}</p>
      {children}
    </div>
  )
}
