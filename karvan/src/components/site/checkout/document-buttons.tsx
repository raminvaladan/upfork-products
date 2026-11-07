"use client"

import { CalendarPlus, Download, FileText, LoaderCircle, Receipt, ShieldCheck, Stamp, Ticket } from "lucide-react"
import { useLocale } from "next-intl"
import { useState } from "react"

import { siteConfig } from "@/config/site"
import { nowInstant } from "@/lib/clock"
import { buildIcs, saveFile } from "@/lib/site/booking-docs"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

/** The visa letter and the insurance certificate are a trip page's (P6a); the first three are the success page's and `/track-booking`'s too. */
export type DocumentKind = "voucher" | "invoice" | "ticket" | "visa" | "insurance"

const ICONS = { voucher: FileText, invoice: Receipt, ticket: Ticket, visa: Stamp, insurance: ShieldCheck, receipt: Receipt }

/**
 * A PDF on a click, and only on a click: this file holds a button, and the kit, the fonts and the book's rows all arrive when it's pressed. Used on the success page and on `/track-booking`, so both give the same document.
 */
export function DocumentButton({ reference, kind, label, making, failed, compact, payment, ariaLabel }: { reference: string; kind: DocumentKind | "receipt"; label: string; making: string; failed: string; compact?: boolean; payment?: string; ariaLabel?: string }) {
  const locale = useLocale() as Locale
  const [state, setState] = useState<"idle" | "making" | "failed">("idle")
  const Icon = compact ? Download : ICONS[kind]
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button
        type="button"
        className={cn(compact ? "filter-chip shrink-0 gap-1.5" : "checkout-doc-button")}
        disabled={state === "making"}
        data-document={kind}
        data-document-state={state}
        aria-label={ariaLabel}
        onClick={async () => {
          setState("making")
          try {
            const { downloadBookingDocument } = await import("@/lib/pdf/booking-docs")
            await downloadBookingDocument(reference, kind, locale, payment)
            setState("idle")
          } catch (error) {
            console.error(error)
            setState("failed")
          }
        }}
      >
        {state === "making" ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : <Icon aria-hidden="true" className="size-4" />}
        {state === "making" ? making : label}
      </button>
      {state === "failed" ? (
        <span role="alert" className="text-xs text-destructive-text">
          {failed}
        </span>
      ) : null}
    </span>
  )
}

/** The trip as a whole-day calendar event, in the reader's language. No library and no network. */
export function CalendarButton({ reference, title, description, location, start, end, label }: { reference: string; title: string; description: string; location: string; start: string; end: string; label: string }) {
  const locale = useLocale() as Locale
  return (
    <button
      type="button"
      className="checkout-doc-button"
      data-calendar=""
      onClick={() => {
        const url = `${window.location.origin}${locale === "fa" ? "/fa" : ""}/track-booking?ref=${reference}`
        saveFile(buildIcs({ ref: reference, title, description, location, start, end, url, stamp: nowInstant() }), `${siteConfig.name.en.toLowerCase()}-${reference}.ics`, "text/calendar;charset=utf-8")
      }}
    >
      <CalendarPlus aria-hidden="true" className="size-4" />
      {label}
    </button>
  )
}
