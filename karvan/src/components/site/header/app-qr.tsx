"use client"

import { QRCodeSVG } from "qrcode.react"

import { siteConfig } from "@/config/site"

/** Dark modules on a light tile in either theme, or a phone's camera can't read it. Its own chunk: nothing else needs the encoder. */
export function AppQr({ label, size = 144 }: { label: string; size?: number }) {
  return (
    <span role="img" aria-label={label} className="inline-grid rounded-control bg-night-foreground p-2 text-night">
      <QRCodeSVG aria-hidden="true" value={siteConfig.url} size={size - 16} level="M" bgColor="transparent" fgColor="currentColor" />
    </span>
  )
}
