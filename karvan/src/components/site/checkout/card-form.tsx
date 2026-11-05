"use client"

import { CreditCard, Lock } from "lucide-react"
import { useTranslations } from "next-intl"
import { useId, useState } from "react"

import { BrandMark, type BrandMarkName } from "@/components/icons/marks"

import { brandInfo, cardBrand, cardDigits, cardProblems, DEMO_CARDS, formatExpiry, groupCardNumber, maxCardLength, previewCardNumber, type CardBrand, type CardField, type CardFields } from "@/lib/site/card"
import type { FieldProblem } from "@/lib/site/checkout"
import { cn } from "@/lib/utils"

import { TextField } from "./fields"

const MARK_OF: Partial<Record<CardBrand, BrandMarkName>> = { visa: "visa", mastercard: "mastercard", amex: "americanexpress" }

/** P1's single-colour marks (DECISIONS P1.16): they take the text colour, so the card brand is named and nothing here wears another company's livery. A brand without a mark gets the card icon; its name is in the sentence for a screen reader. */
export function CardMark({ brand, className }: { brand: CardBrand; className?: string }) {
  const mark = MARK_OF[brand]
  return mark ? <BrandMark name={mark} className={className} /> : <CreditCard aria-hidden="true" className={cn("opacity-70", className)} />
}

/** What the brand on a card shows from the first digits. Inside `dir="ltr"`: a card reads left to right on a Persian page too, because the card does. */
function CardPreview({ card, flipped, brand }: { card: CardFields; flipped: boolean; brand: CardBrand }) {
  const t = useTranslations("checkout.card")
  const digits = cardDigits(card.number)
  const info = brandInfo(brand)
  const cvc = cardDigits(card.cvc).padEnd(info.cvc, "•")
  const front = info.cvcSide === "front"
  return (
    <div dir="ltr" className="card-preview" data-flipped={flipped ? "" : undefined} data-card-brand={brand} aria-hidden="true">
      <div className="card-preview-inner">
        <div className="card-face card-face-front">
          <div className="flex items-start justify-between">
            <span className="card-chip" />
            <CardMark brand={brand} className="size-9" />
          </div>
          <div className="relative">
            {front ? <span className="card-front-cvc">{cvc}</span> : null}
            <p className="card-number" data-preview-number="">
              {previewCardNumber(digits, brand)}
            </p>
          </div>
          <div className="flex items-end justify-between gap-3 text-[0.75rem]">
            <span className="min-w-0">
              <span className="card-face-label">{t("previewName")}</span>
              <span className="block truncate font-medium uppercase" data-preview-name="">
                {card.name || "•••• ••••"}
              </span>
            </span>
            <span className="shrink-0">
              <span className="card-face-label">{t("previewExpiry")}</span>
              <span className="block font-medium" data-preview-expiry="">
                {card.expiry || "••/••"}
              </span>
            </span>
          </div>
        </div>
        <div className="card-face card-face-back">
          <span className="card-stripe" />
          <div className="card-sign">
            <span className="card-sign-strip" />
            <span className="card-back-cvc" data-preview-cvc="">
              {front ? "" : cvc}
            </span>
          </div>
          <p dir="auto" className="px-5 text-[0.6875rem] leading-snug opacity-80">
            {t(front ? "cvcOnFront" : "previewBack")}
          </p>
        </div>
      </div>
    </div>
  )
}

const ORDER: CardField[] = ["number", "name", "expiry", "cvc"]

/**
 * The card form (§8.15): a preview that follows what's typed and flips for the code on the back, brand detection, Luhn, and Persian digits read as digits. The number is `dir="ltr"` inside RTL. **Nothing here is ever stored:** the fields live in the page's memory, never in session, local storage, the address, the overlay or a log, and the booking keeps a brand and four digits.
 */
export function CardForm({ card, onChange, attempted, today }: { card: CardFields; onChange: (card: CardFields) => void; attempted: boolean; today: string }) {
  const t = useTranslations("checkout.card")
  const base = useId()
  const [cvcFocus, setCvcFocus] = useState(false)
  const digits = cardDigits(card.number)
  const brand = cardBrand(digits)
  const info = brandInfo(brand)
  const problems = attempted ? cardProblems(card, today) : {}
  const problem = (field: CardField): FieldProblem | undefined => {
    const code = problems[field]
    return code ? { code: `card_${field}_${code}`, values: { digits: info.cvc } } : undefined
  }
  const set = (patch: Partial<CardFields>) => onChange({ ...card, ...patch })
  return (
    <div className="checkout-card-grid" data-card-form="">
      <div className="order-first min-w-0">
        <CardPreview card={card} flipped={cvcFocus && info.cvcSide === "back"} brand={brand} />
        <p className="checkout-note mt-3 text-xs" data-demo-cards="">
          {t("demoNote")}
          <span dir="ltr" className="mt-1 block font-mono text-[0.75rem]" data-demo-card="pays">
            {DEMO_CARDS.pays}
          </span>
          <span className="block">{t("demoPays")}</span>
          <span dir="ltr" className="mt-1 block font-mono text-[0.75rem]" data-demo-card="declines">
            {DEMO_CARDS.declines}
          </span>
          <span className="block">{t("demoDeclines")}</span>
        </p>
      </div>
      <div className="flex min-w-0 flex-col gap-3">
        <div className="relative">
          <TextField
            id={`${base}-number`}
            name="cardnumber"
            label={t("number")}
            value={groupCardNumber(digits.slice(0, maxCardLength(brand)), brand)}
            onValue={(text) => set({ number: cardDigits(text) })}
            autoComplete="cc-number"
            inputMode="numeric"
            placeholder={t("numberPlaceholder")}
            problem={problem("number")}
            ltr
            data-card-field="number"
          />
          <span className="pointer-events-none absolute end-2.5 top-[2.0625rem]" data-brand-mark={brand}>
            <CardMark brand={brand} className="size-6 text-muted-foreground" />
          </span>
          <span className="sr-only" aria-live="polite" data-brand-name="">
            {info.name}
          </span>
        </div>
        <TextField id={`${base}-name`} name="ccname" label={t("name")} value={card.name} onValue={(name) => set({ name })} autoComplete="cc-name" placeholder={t("namePlaceholder")} problem={problem("name")} ltr data-card-field="name" />
        <div className="checkout-grid checkout-grid-two">
          <TextField id={`${base}-expiry`} name="cc-exp" label={t("expiry")} value={card.expiry} onValue={(text) => set({ expiry: formatExpiry(text) })} autoComplete="cc-exp" inputMode="numeric" placeholder={t("expiryPlaceholder")} problem={problem("expiry")} ltr data-card-field="expiry" />
          <TextField
            id={`${base}-cvc`}
            name="cvc"
            label={t("cvc")}
            value={card.cvc}
            onValue={(text) => set({ cvc: cardDigits(text).slice(0, info.cvc) })}
            autoComplete="cc-csc"
            inputMode="numeric"
            placeholder={"•".repeat(info.cvc)}
            problem={problem("cvc")}
            hint={t(info.cvcSide === "front" ? "cvcFront" : "cvcBack", { digits: info.cvc })}
            ltr
            onFocus={() => setCvcFocus(true)}
            onBlur={() => setCvcFocus(false)}
            data-card-field="cvc"
          />
        </div>
        <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
          <Lock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
          {t("kept")}
        </p>
      </div>
    </div>
  )
}

export const firstCardProblem = (card: CardFields, today: string) => ORDER.find((field) => cardProblems(card, today)[field]) ?? null
