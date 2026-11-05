"use client"

import { Check, CreditCard, Landmark, Wallet } from "lucide-react"
import { useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useRef, useState, type ReactNode } from "react"

import { BrandMark, type BrandMarkName } from "@/components/icons/marks"
import { Checkbox } from "@/components/ui/checkbox"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { RATES, type MoneyOptions } from "@/lib/currency"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { BillingDraft, FieldProblem, MethodId } from "@/lib/site/checkout"
import { METHODS, WALLETS } from "@/lib/site/checkout"
import { cn } from "@/lib/utils"

import { CountryPicker } from "./country-picker"
import { CardMark } from "./card-form"
import { FieldError, TextField } from "./fields"

const WalletStep = dynamic(() => import("./wallet-step").then((module) => module.WalletStep), { ssr: false })
export const BankPanel = dynamic(() => import("./transfer-panels").then((module) => module.BankPanel), { ssr: false, loading: () => <Skeleton className="h-64 rounded-base" /> })
export const UsdtPanel = dynamic(() => import("./transfer-panels").then((module) => module.UsdtPanel), { ssr: false, loading: () => <Skeleton className="h-64 rounded-base" /> })

const CARD_LOGOS = ["visa", "mastercard", "amex"] as const
const WALLET_MARKS: Partial<Record<MethodId, BrandMarkName>> = { paypal: "paypal", apple_pay: "applepay", google_pay: "googlepay", usdt: "tether" }

/** The ways to pay, as real radios, with those that can't be used here saying why. */
export function MethodPicker({ value, onChange, allowed, problem, amount, approved, onApprove, onDecline, lockedNote }: { value: MethodId | null; onChange: (method: MethodId) => void; allowed: readonly MethodId[]; problem?: FieldProblem; amount: string; approved: MethodId | null; onApprove: (method: MethodId) => void; onDecline: (method: MethodId) => void; lockedNote?: string }) {
  const t = useTranslations("checkout.payment")
  const [wallet, setWallet] = useState<MethodId | null>(null)
  const [walletWanted, setWalletWanted] = useState(false)
  const returnFocus = useRef<HTMLElement | null>(null)
  const icon = (method: MethodId): ReactNode => {
    if (method === "card") return <CreditCard aria-hidden="true" className="size-5 text-primary-text" />
    if (method === "bank_transfer") return <Landmark aria-hidden="true" className="size-5 text-primary-text" />
    const mark = WALLET_MARKS[method]
    return mark ? <BrandMark name={mark} className="size-5 text-muted-foreground" /> : <Wallet aria-hidden="true" className="size-5 text-primary-text" />
  }
  return (
    <fieldset id="method-field" aria-describedby={problem ? "method-error" : undefined} data-method-picker="">
      <legend className="sr-only">{t("methodLegend")}</legend>
      <div className="checkout-methods">
        {METHODS.map((method) => {
          const on = allowed.includes(method)
          return (
            <label key={method} className={cn("checkout-option", !on && "checkout-option-off")} data-checked={value === method ? "" : undefined} data-method={method} aria-disabled={on ? undefined : "true"}>
              <input type="radio" name="payment-method" className="checkout-radio" checked={value === method} disabled={!on} onChange={() => onChange(method)} data-method-radio={method} />
              <span aria-hidden="true" className="checkout-radio-dot" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  {icon(method)}
                  <span className="text-sm font-medium">{t(`methods.${method}`)}</span>
                  {method === "card" ? (
                    <span className="ms-auto flex items-center gap-1" aria-hidden="true">
                      {CARD_LOGOS.map((brand) => (
                        <CardMark key={brand} brand={brand} className="size-5 text-muted-foreground" />
                      ))}
                    </span>
                  ) : null}
                </span>
                <span className="mt-1 block text-xs text-muted-foreground">{on ? t(`methodNotes.${method}`) : lockedNote}</span>
              </span>
            </label>
          )
        })}
      </div>
      <FieldError id="method-error" problem={problem} />
      {value && WALLETS.includes(value) ? (
        <div className="checkout-transfer mt-3" data-wallet-panel={value}>
          {approved === value ? (
            <p className="flex items-center gap-2 text-sm font-medium text-success-text" data-wallet-approved={value}>
              <Check aria-hidden="true" className="size-4" />
              {t("walletApproved", { name: t(`methods.${value}`) })}
            </p>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">{t("walletLead", { name: t(`methods.${value}`) })}</p>
              <Button
                type="button"
                className="mt-3 h-11"
                data-wallet-open={value}
                onPointerEnter={() => setWalletWanted(true)}
                onFocus={() => setWalletWanted(true)}
                onClick={(event) => {
                  returnFocus.current = event.currentTarget
                  setWalletWanted(true)
                  setWallet(value)
                }}
              >
                {t("walletContinue", { name: t(`methods.${value}`) })}
              </Button>
            </>
          )}
        </div>
      ) : null}
      {walletWanted && value && WALLETS.includes(value) ? (
        <WalletStep
          method={value}
          amount={amount}
          open={wallet === value}
          returnFocus={returnFocus}
          onOpenChange={(open) => setWallet(open ? value : null)}
          onApprove={() => {
            setWallet(null)
            onApprove(value)
          }}
          onDecline={() => {
            setWallet(null)
            onDecline(value)
          }}
        />
      ) : null}
    </fieldset>
  )
}

/** The address an invoice is made out to. A gift buyer's name and e-mail come here too, since a gift has no travelers. */
export function BillingFields({ billing, onChange, problems, askName, title }: { billing: BillingDraft; onChange: (patch: Partial<BillingDraft>) => void; problems: Record<string, FieldProblem>; askName: boolean; title: string }) {
  const t = useTranslations("checkout.billing")
  return (
    <section aria-labelledby="billing-title" data-billing="">
      <h3 id="billing-title" className="type-h4">
        {title}
      </h3>
      <div className="checkout-grid checkout-grid-two mt-3">
        {askName ? (
          <>
            <TextField id="billing-name" name="name" autoComplete="name" label={t("name")} value={billing.name} onValue={(name) => onChange({ name })} placeholder={t("namePlaceholder")} problem={problems.name} />
            <TextField id="billing-email" type="email" name="email" autoComplete="email" label={t("email")} value={billing.email} onValue={(email) => onChange({ email })} placeholder="info@example.com" problem={problems.email} ltr inputMode="email" />
          </>
        ) : null}
        <CountryPicker id="billing-country" label={t("country")} value={billing.country} onValue={(country) => onChange({ country })} placeholder={t("countryPlaceholder")} problem={problems.country} />
        <TextField id="billing-city" dir="auto" autoComplete="address-level2" name="city" label={t("city")} value={billing.city} onValue={(city) => onChange({ city })} placeholder={t("cityPlaceholder")} problem={problems.city} />
        <TextField id="billing-address" dir="auto" autoComplete="street-address" name="address" label={t("address")} value={billing.address} onValue={(address) => onChange({ address })} placeholder={t("addressPlaceholder")} problem={problems.address} />
        <TextField id="billing-postal" autoComplete="postal-code" name="postal" label={t("postal")} value={billing.postal} onValue={(postal) => onChange({ postal })} placeholder={t("postalPlaceholder")} optional={t("optional")} ltr />
      </div>
    </section>
  )
}

/** Acceptance is never ticked for anyone, and the documents open in another tab, so reading them can't lose the form. */
export function TermsCheck({ checked, onChange, problem, locale }: { checked: boolean; onChange: (checked: boolean) => void; problem?: FieldProblem; locale: Locale }) {
  const t = useTranslations("checkout.payment")
  const prefix = locale === "fa" ? "/fa" : ""
  return (
    <div id="terms-field" data-terms="">
      <label className="flex items-start gap-2.5 text-sm">
        <Checkbox checked={checked} onCheckedChange={(next) => onChange(Boolean(next))} aria-describedby={problem ? "terms-error" : undefined} aria-invalid={problem ? true : undefined} data-terms-box="" />
        <span>
          {t.rich("terms", {
            terms: (chunks) => (
              <a href={`${prefix}/legal/terms`} target="_blank" rel="noreferrer" className="font-medium text-primary-text underline underline-offset-2" onClick={(event) => event.stopPropagation()} data-terms-link="">
                {chunks}
              </a>
            ),
            conditions: (chunks) => (
              <a href={`${prefix}/legal/booking-conditions`} target="_blank" rel="noreferrer" className="font-medium text-primary-text underline underline-offset-2" onClick={(event) => event.stopPropagation()}>
                {chunks}
              </a>
            ),
          })}
        </span>
      </label>
      <FieldError id="terms-error" problem={problem} />
    </div>
  )
}

/** Which currency the money really moves in, in one sentence, with the rate behind it. Prices are set in dollars, so a dollar charge has nothing to convert. */
export function ChargeNote({ currency, amount, method, locale, usdtAmount }: { currency: MoneyOptions["currency"]; amount: string; method: MethodId | null; locale: Locale; usdtAmount: string }) {
  const t = useTranslations("checkout.payment")
  const rate = formatNumber(locale, RATES[currency])
  return (
    <p className="checkout-note text-sm" data-charge-note={method === "usdt" ? "usdt" : currency}>
      {method === "usdt" ? t("chargeUsdt", { amount: usdtAmount }) : currency === "USD" ? t("chargeUsd", { amount }) : t("chargeOther", { amount, code: t(`currencyNames.${currency}`), rate })}
    </p>
  )
}
