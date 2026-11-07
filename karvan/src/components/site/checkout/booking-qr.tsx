"use client"

import { QRCodeSVG } from "qrcode.react"

/**
 * A real link to `/track-booking?ref=…`, and never a name: the reference alone finds nothing without a last name or an e-mail too. My
 * Karvan (P6b) draws its referral link and the two-step setup's `otpauth://` address with it too, at their own size.
 */
export function BookingQr({ value, label, size = 112 }: { value: string; label: string; size?: number }) {
  return <QRCodeSVG value={value} size={size} level="M" marginSize={2} title={label} className="block rounded-[0.375rem]" />
}
