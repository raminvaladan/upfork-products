"use client"

import { QRCodeSVG } from "qrcode.react"

/** A real link to `/track-booking?ref=…`, and never a name: the reference alone finds nothing without a last name or an e-mail too. */
export function BookingQr({ value, label }: { value: string; label: string }) {
  return <QRCodeSVG value={value} size={112} level="M" marginSize={2} title={label} className="block rounded-[0.375rem]" />
}
