"use client"

import { useEffect, useRef, useState } from "react"
import JsBarcode from "jsbarcode"
import QRCode from "qrcode"
import { cn } from "@/lib/utils"

/** EAN-13 as crisp SVG bars. Always dark on a white tile: scanners need the contrast in either theme. */
export function Ean13({ value, className, height = 64 }: { value: string; className?: string; height?: number }) {
  const ref = useRef<SVGSVGElement>(null)
  const [invalid, setInvalid] = useState(false)
  useEffect(() => {
    if (!ref.current) return
    try {
      JsBarcode(ref.current, value, {
        format: "EAN13",
        height,
        width: 2,
        margin: 8,
        fontSize: 15,
        font: "ui-monospace, SFMono-Regular, monospace",
        textMargin: 2,
        background: "#ffffff",
        lineColor: "#111311",
        valid: (ok) => setInvalid(!ok),
      })
    } catch {
      setInvalid(true)
    }
  }, [value, height])
  if (invalid) return <p className="text-[12.5px] text-critical-fg">“{value}” isn&apos;t a valid EAN-13 barcode.</p>
  return <svg ref={ref} role="img" aria-label={`Barcode ${value}`} className={cn("h-auto max-w-full rounded-[6px]", className)} />
}

/** QR code as a PNG data URL (dark on white). */
export function useQrDataUrl(text: string, size = 160) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    let live = true
    QRCode.toDataURL(text, { margin: 1, width: size, errorCorrectionLevel: "M", color: { dark: "#111311", light: "#ffffff" } })
      .then((u) => live && setUrl(u))
      .catch(() => live && setUrl(null))
    return () => {
      live = false
    }
  }, [text, size])
  return url
}

/**
 * Prints a shelf label (barcode + QR + name) through a hidden frame, so the rest of the page isn't printed.
 * Uses the browser's print dialog, which also saves as PDF.
 */
export function printLabel({ svg, qr, name, sku, price }: { svg: SVGSVGElement | null; qr: string | null; name: string; sku: string; price: string }) {
  const frame = document.createElement("iframe")
  frame.setAttribute("aria-hidden", "true")
  frame.style.cssText = "position:fixed;inset-inline-end:0;bottom:0;width:0;height:0;border:0;"
  document.body.appendChild(frame)
  const doc = frame.contentDocument
  if (!doc) return
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;")
  doc.open()
  doc.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(sku)} label</title><style>
    @page { size: 4in 2in; margin: 0.12in; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, sans-serif; color: #111311; }
    .label { display: flex; gap: 0.12in; align-items: center; height: 1.76in; }
    .bars svg { width: 2.3in; height: auto; }
    .meta { flex: 1; min-width: 0; }
    .name { font-weight: 600; font-size: 11pt; line-height: 1.2; margin: 0 0 4pt; }
    .sku { font-family: ui-monospace, monospace; font-size: 9pt; margin: 0; }
    .price { font-family: ui-monospace, monospace; font-size: 13pt; font-weight: 700; margin: 6pt 0 0; }
    img { width: 0.9in; height: 0.9in; }
  </style></head><body><div class="label"><div class="bars">${svg ? svg.outerHTML : ""}</div><div class="meta"><p class="name">${esc(name)}</p><p class="sku">${esc(sku)}</p><p class="price">${esc(price)}</p>${qr ? `<img alt="" src="${qr}">` : ""}</div></div></body></html>`)
  doc.close()
  const go = () => {
    frame.contentWindow?.focus()
    frame.contentWindow?.print()
    setTimeout(() => frame.remove(), 1000)
  }
  if (qr) {
    const img = doc.querySelector("img")
    if (img && !img.complete) img.onload = go
    else setTimeout(go, 50)
  } else setTimeout(go, 50)
}
