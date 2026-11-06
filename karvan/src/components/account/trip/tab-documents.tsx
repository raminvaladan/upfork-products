"use client"

import { CircleCheck, FileText, Receipt, ShieldCheck, Stamp, Ticket, WifiOff, type LucideIcon } from "lucide-react"
import { useTranslations } from "next-intl"

import { DocumentButton, type DocumentKind } from "@/components/site/checkout/document-buttons"
import { IntentLink } from "@/components/site/intent-link"
import { isInsuranceExtra, timelineOf } from "@/lib/account/trips"

import type { TripTabProps } from "./tab-props"

const ICONS: Record<DocumentKind, LucideIcon> = { voucher: FileText, ticket: Ticket, invoice: Receipt, visa: Stamp, insurance: ShieldCheck }

/**
 * §9.3's Documents: the e-tickets with their QR, the voucher, the invoice, a visa support letter and the insurance certificate, each a
 * PDF made on the press by P5a's kit. A document waits until it has something true to say: the voucher, tickets and letter come with the
 * first payment, the certificate with insurance on the booking. "Offline" says only what's true: a downloaded PDF is a file on the
 * device; nothing here is kept for offline use (DECISIONS P5b.14).
 */
export default function DocumentsTab({ trip, today }: TripTabProps) {
  const t = useTranslations("account.trip.documents")
  const ready = trip.phase === "cancelled" ? false : timelineOf(trip, today).find((step) => step.id === "documents")?.state === "done"
  const insured = trip.booking.lines.some((line) => line.kind === "extra" && isInsuranceExtra(line.extraId))
  const rows: { kind: DocumentKind; available: boolean; why: string | null }[] = [
    { kind: "ticket", available: ready, why: ready ? null : t("waitPayment") },
    { kind: "voucher", available: ready, why: ready ? null : t("waitPayment") },
    { kind: "invoice", available: true, why: null },
    { kind: "visa", available: ready, why: ready ? null : t("waitPayment") },
    { kind: "insurance", available: insured && trip.phase !== "cancelled", why: insured ? (trip.phase === "cancelled" ? t("cancelled") : null) : t("noInsurance") },
  ]
  return (
    <div className="grid grid-cols-1 gap-4" data-documents="">
      <div className="account-offline" data-offline-badge="">
        <WifiOff aria-hidden="true" className="size-4 shrink-0" />
        <p className="text-[0.8125rem]">
          <span className="font-semibold">{t("offlineTitle")}</span> {t("offlineBody")}
        </p>
      </div>
      <ul className="account-docs">
        {rows.map(({ kind, available, why }) => {
          const Icon = ICONS[kind]
          return (
            <li key={kind} className="account-card account-doc" data-doc={kind} data-available={available ? "" : undefined}>
              <span className="account-doc-icon" aria-hidden="true">
                <Icon className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-[0.9375rem] font-semibold">{t(`${kind}.title`)}</h3>
                <p className="text-[0.8125rem] text-muted-foreground">{why ?? t(`${kind}.body`)}</p>
              </div>
              <div className="account-doc-action">
                {available ? (
                  <DocumentButton reference={trip.booking.id} kind={kind} label={t("download")} making={t("making")} failed={t("failed")} />
                ) : kind === "insurance" && !insured && trip.phase === "upcoming" ? (
                  <IntentLink href={`/account/trips/${trip.booking.id}?tab=addons` as never} className="filter-chip shrink-0" data-doc-addon="">
                    {t("addInsurance")}
                  </IntentLink>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                    <CircleCheck aria-hidden="true" className="size-4 opacity-50" />
                    {t("notYet")}
                  </span>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
