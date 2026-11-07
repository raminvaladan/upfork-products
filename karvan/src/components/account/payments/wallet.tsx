"use client"

import { AlertTriangle, CircleCheck, CreditCard, Plus, Star, Trash2 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { lazy, Suspense, useState } from "react"
import { toast } from "sonner"

import { ConfirmInline } from "@/components/account/kit"
import { CardMark } from "@/components/site/checkout/card-mark"
import { Button } from "@/components/ui/button"
import { myKarvanApi } from "@/lib/api/people"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { SavedPaymentMethod } from "@/lib/schemas/people"
import { cn } from "@/lib/utils"

const AddCardDialog = lazy(() => import("./add-card-dialog"))

/** How a saved card stands today: months left before its last day (the end of its expiry month), "soon" within three. */
export function expiryOf(card: Pick<SavedPaymentMethod, "expiryMonth" | "expiryYear">, today: string) {
  const [year, month] = [Number(today.slice(0, 4)), Number(today.slice(5, 7))]
  const months = (card.expiryYear - year) * 12 + (card.expiryMonth - month)
  return { months, state: months < 0 ? "expired" : months <= 3 ? "soon" : "ok" } as const
}

const two = (locale: Locale, value: number) => formatNumber(locale, value, { minimumIntegerDigits: 2, useGrouping: false })

/**
 * A saved card as a card (§12 row 38): the proportions of a bank card, the single-colour brand mark (DECISIONS P1.16), four digits and
 * the expiry, on the night band's colours in both themes. No bank's name, no card art, no hologram: it reads as a card without
 * pretending to be anyone's (LESSONS P6b.4).
 */
export function WalletCard({ card, today }: { card: SavedPaymentMethod; today: string }) {
  const t = useTranslations("account.payments.cards")
  const locale = useLocale() as Locale
  const expiry = expiryOf(card, today)
  return (
    <div dir="ltr" className="wallet-card" data-brand={card.brand} data-expiry={expiry.state} aria-hidden="true">
      <div className="flex items-start justify-between">
        <span className="wallet-chip" />
        <CardMark brand={card.brand} className="size-10" />
      </div>
      <p className="wallet-number">{`•••• •••• •••• ${card.last4}`}</p>
      <div className="flex items-end justify-between gap-3 text-[0.75rem]">
        <span className="wallet-label">{t("valid")}</span>
        <span className="font-medium">
          {two(locale, card.expiryMonth)}/{two(locale, card.expiryYear % 100)}
        </span>
      </div>
    </div>
  )
}

function CardRow({ card, today, customerId }: { card: SavedPaymentMethod; today: string; customerId: string }) {
  const t = useTranslations("account.payments.cards")
  const locale = useLocale() as Locale
  const expiry = expiryOf(card, today)
  const name = t("name", { brand: t(`brands.${card.brand}`), last4: card.last4 })
  return (
    <li className="wallet-item" data-card={card.id} data-default={card.isDefault ? "" : undefined}>
      <WalletCard card={card} today={today} />
      <div className="grid grid-cols-1 gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[0.9375rem] font-semibold">
            <bdi>{name}</bdi>
          </p>
          {card.isDefault ? (
            <span className="account-chip bg-primary-soft text-primary-text" data-default-chip="">
              <CircleCheck aria-hidden="true" className="size-3.5" />
              {t("default")}
            </span>
          ) : null}
        </div>
        <p className={cn("flex items-center gap-1.5 text-[0.8125rem]", expiry.state === "ok" ? "text-muted-foreground" : expiry.state === "soon" ? "text-warning-text" : "text-destructive-text")} data-expiry-note={expiry.state}>
          {expiry.state !== "ok" ? <AlertTriangle aria-hidden="true" className="size-3.5" /> : null}
          {expiry.state === "expired" ? t("expired") : expiry.state === "soon" ? t("soon", { count: Math.max(expiry.months, 0) }) : t("until", { month: two(locale, card.expiryMonth), year: formatNumber(locale, card.expiryYear, { useGrouping: false }) })}
        </p>
        <div className="flex flex-wrap gap-2">
          {!card.isDefault && expiry.state !== "expired" ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-10"
              onClick={async () => {
                try {
                  await myKarvanApi.setDefaultCard(customerId, card.id)
                  toast.success(t("madeDefault", { name }))
                } catch {
                  toast.error(t("failed"))
                }
              }}
              data-make-default={card.id}
            >
              <Star aria-hidden="true" className="size-4" />
              {t("makeDefault")}
            </Button>
          ) : null}
          <ConfirmInline
            label={t("remove")}
            icon={<Trash2 aria-hidden="true" className="size-4" />}
            question={card.isDefault ? t("removeDefaultAsk") : t("removeAsk")}
            confirm={t("removeYes")}
            keep={t("keep")}
            data-remove-card={card.id}
            onConfirm={async () => {
              try {
                await myKarvanApi.removeCard(customerId, card.id)
                toast.success(t("removed", { name }))
              } catch {
                toast.error(t("failed"))
              }
            }}
          />
        </div>
      </div>
    </li>
  )
}

/** §9.5's saved methods. The add dialog and its card form arrive on the press (P6b, "Weight"). */
export function Wallet({ cards, today, customerId }: { cards: SavedPaymentMethod[]; today: string; customerId: string }) {
  const t = useTranslations("account.payments.cards")
  const [adding, setAdding] = useState<boolean | null>(null)
  // The default first, then by expiry, as the page first draws them; after that the order holds, so "Make default" doesn't move the
  // card from under the pointer. A new card joins at the end and a removed one leaves (LESSONS P6b.14).
  const [order, setOrder] = useState<string[]>([])
  const fresh = [...cards].filter((card) => !order.includes(card.id)).sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || b.expiryYear - a.expiryYear || b.expiryMonth - a.expiryMonth)
  const ids = [...order.filter((id) => cards.some((card) => card.id === id)), ...fresh.map((card) => card.id)]
  if (ids.join(" ") !== order.join(" ")) setOrder(ids)
  const sorted = ids.map((id) => cards.find((card) => card.id === id)).filter((card): card is SavedPaymentMethod => card !== undefined)
  return (
    <section className="grid grid-cols-1 gap-3" aria-labelledby="cards-title" data-wallet={cards.length}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="cards-title" className="type-h3">
            {t("title")}
          </h2>
          <p className="mt-0.5 text-[0.8125rem] text-muted-foreground">{t("lead")}</p>
        </div>
        <Button type="button" className="h-11" onClick={() => setAdding(true)} onPointerEnter={() => void import("./add-card-dialog")} onFocus={() => void import("./add-card-dialog")} data-add-card="">
          <Plus aria-hidden="true" className="size-4" />
          {t("add")}
        </Button>
      </div>
      {cards.length === 0 ? (
        <div className="account-card wallet-empty" data-empty="cards">
          <span className="wallet-empty-card" aria-hidden="true">
            <CreditCard className="size-8" />
          </span>
          <div className="grid gap-1">
            <p className="text-[0.9375rem] font-semibold">{t("emptyTitle")}</p>
            <p className="text-[0.8125rem] text-muted-foreground">{t("emptyBody")}</p>
          </div>
          <Button type="button" variant="outline" className="h-11" onClick={() => setAdding(true)}>
            {t("add")}
          </Button>
        </div>
      ) : (
        <ul className="wallet">
          {sorted.map((card) => (
            <CardRow key={card.id} card={card} today={today} customerId={customerId} />
          ))}
        </ul>
      )}
      <p className="text-xs text-muted-foreground" data-card-rule="">
        {t("kept")}
      </p>
      {adding !== null ? (
        <Suspense fallback={null}>
          <AddCardDialog open={adding} onOpenChange={setAdding} customerId={customerId} today={today} first={cards.length === 0} />
        </Suspense>
      ) : null}
    </section>
  )
}
