"use client"

import { useLocale, useTranslations } from "next-intl"

import { Logo } from "@/components/brand/logo"
import type { GiftDesignId } from "@/lib/content/types"
import { formatDay } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"

export type GiftTicketData = {
  design: GiftDesignId
  line: string
  /** Already formatted, in the currency chosen. */
  amount: string
  to: string
  from: string
  message: string
  deliverOn: string | null
}

/**
 * The gift card, and the one definition of it: the live preview on /gift-cards, and the finished card that checkout (P5a) shows and sends, are this component with this data, so the preview can't promise anything the card doesn't do. The shape is the ticket coupon's: `.ticket-coupon` and its two pieces in cards.css, with their real perforation, mirrored by `--is-rtl`. Each design only sets colours and a motif.
 */
export function GiftTicket({ data, className }: { data: GiftTicketData; className?: string }) {
  const t = useTranslations("gift.ui")
  const locale = useLocale() as Locale
  return (
    <div className={`ticket-coupon gift-ticket ${className ?? ""}`} data-gift-ticket={data.design} data-design={data.design} data-status="idle">
      <div className="ticket-coupon-main gift-ticket-main">
        <span aria-hidden="true" className="gift-ticket-motif" />
        <div className="relative flex items-center justify-between gap-3">
          <Logo variant="mono" locale={locale} size={1.125} />
          <span className="gift-ticket-kind">{t("kind")}</span>
        </div>
        <p className="gift-ticket-line">{data.line}</p>
        <div className="gift-ticket-names">
          <p>
            <span className="gift-ticket-label">{t("cardTo")}</span>
            <bdi data-gift-to="">{data.to || t("cardToEmpty")}</bdi>
          </p>
          <p>
            <span className="gift-ticket-label">{t("cardFrom")}</span>
            <bdi data-gift-from="">{data.from || t("cardFromEmpty")}</bdi>
          </p>
        </div>
        {data.message ? (
          <p className="gift-ticket-message" data-gift-message="">
            {data.message}
          </p>
        ) : null}
      </div>
      <div className="ticket-coupon-stub gift-ticket-stub">
        <span className="gift-ticket-label">{t("cardValue")}</span>
        <span className="gift-ticket-amount" data-gift-amount="">
          {data.amount}
        </span>
        {data.deliverOn ? (
          <span className="gift-ticket-date">
            <span className="gift-ticket-label">{t("cardOn")}</span>
            <span data-gift-date="">{formatDay(locale, data.deliverOn)}</span>
          </span>
        ) : null}
      </div>
    </div>
  )
}
