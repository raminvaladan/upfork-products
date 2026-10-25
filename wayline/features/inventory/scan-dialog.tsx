"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { CameraOff, Keyboard, Loader2, ScanLine } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useDb } from "@/lib/data/store"
import type { Product } from "@/lib/domain/types"

interface Detected {
  rawValue: string
}
interface Detector {
  detect: (source: CanvasImageSource) => Promise<Detected[]>
}
type DetectorCtor = new (opts?: { formats?: string[] }) => Detector

/** The Barcode Detection API where the browser has it (Chrome on Android, macOS, ChromeOS); null elsewhere. */
function detectorCtor(): DetectorCtor | null {
  if (typeof window === "undefined") return null
  return (window as unknown as { BarcodeDetector?: DetectorCtor }).BarcodeDetector ?? null
}

/** Finds a product by EAN-13 barcode or SKU (case-insensitive). */
export function findProduct(products: Product[], code: string): Product | undefined {
  const c = code.trim().toUpperCase()
  if (!c) return undefined
  return products.find((p) => p.barcode === c || p.sku === c)
}

type CamState = "idle" | "starting" | "live" | "unsupported" | "denied"

/**
 * Scan mode: reads a barcode with the camera when the browser supports it, with a typed fallback that always
 * works. A match opens the product (or calls `onFound` when given).
 */
export function ScanDialog({ open, onOpenChange, onFound, title = "Scan a product" }: { open: boolean; onOpenChange: (o: boolean) => void; onFound?: (p: Product) => void; title?: string }) {
  const db = useDb()
  const router = useRouter()
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const [cam, setCam] = useState<CamState>("idle")
  const [code, setCode] = useState("")
  const [error, setError] = useState<string | null>(null)

  const hit = useCallback(
    (raw: string) => {
      const p = findProduct(db.products, raw)
      if (!p) {
        setError(`No product has the code “${raw.trim()}”. Check the digits or search by name.`)
        return false
      }
      onOpenChange(false)
      if (onFound) onFound(p)
      else router.push(`/products/${p.sku}`)
      return true
    },
    [db.products, onFound, onOpenChange, router],
  )
  // The camera loop reads the latest handler without restarting the stream on every render.
  const hitRef = useRef(hit)
  useEffect(() => {
    hitRef.current = hit
  }, [hit])

  useEffect(() => {
    if (!open) return
    setError(null)
    setCode("")
    const Ctor = detectorCtor()
    if (!Ctor || !navigator.mediaDevices?.getUserMedia) {
      setCam("unsupported")
      return
    }
    let stop = false
    let timer: ReturnType<typeof setTimeout> | null = null
    setCam("starting")
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then(async (s) => {
        if (stop) return s.getTracks().forEach((t) => t.stop())
        stream.current = s
        if (video.current) {
          video.current.srcObject = s
          await video.current.play().catch(() => {})
        }
        setCam("live")
        const detector = new Ctor({ formats: ["ean_13", "ean_8", "upc_a", "code_128", "qr_code"] })
        const tick = async () => {
          if (stop || !video.current) return
          try {
            const found = await detector.detect(video.current)
            if (found[0]?.rawValue) {
              const raw = found[0].rawValue
              // QR codes on Wayline labels carry the product URL; take the SKU from its end.
              const sku = raw.includes("/products/") ? decodeURIComponent(raw.split("/products/")[1].split(/[?#/]/)[0]) : raw
              if (hitRef.current(sku)) return
            }
          } catch {
            // A frame that can't be read; try the next one.
          }
          timer = setTimeout(tick, 250)
        }
        tick()
      })
      .catch(() => setCam("denied"))
    return () => {
      stop = true
      if (timer) clearTimeout(timer)
      stream.current?.getTracks().forEach((t) => t.stop())
      stream.current = null
      setCam("idle")
    }
  }, [open])

  const sample = db.products[0]
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>Point the camera at the EAN-13 barcode on the carton or shelf label, or type the code.</DialogDescription>
        </DialogHeader>
        <div className="relative aspect-[4/3] overflow-hidden rounded-[12px] border bg-surface-sunken">
          <video ref={video} muted playsInline className={cam === "live" ? "h-full w-full object-cover" : "hidden"} aria-label="Camera preview" />
          {cam === "live" && (
            <div aria-hidden className="pointer-events-none absolute inset-x-8 top-1/2 h-24 -translate-y-1/2 rounded-[10px] border-2 border-signal shadow-[0_0_0_9999px_oklch(0_0_0/0.35)]">
              <span className="absolute inset-x-3 top-1/2 h-0.5 -translate-y-1/2 bg-signal/80 motion-safe:animate-pulse" />
            </div>
          )}
          {cam !== "live" && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center">
              {cam === "starting" ? <Loader2 className="size-6 animate-spin text-muted-foreground" /> : cam === "denied" || cam === "unsupported" ? <CameraOff className="size-6 text-muted-foreground" /> : <ScanLine className="size-6 text-muted-foreground" />}
              <p className="text-[13px] font-medium">{cam === "starting" ? "Starting the camera…" : cam === "denied" ? "Camera access was blocked" : cam === "unsupported" ? "This browser can't read barcodes with the camera" : "Camera off"}</p>
              <p className="max-w-[34ch] text-[12.5px] text-muted-foreground">{cam === "denied" ? "Allow camera access in the browser's site settings, or type the code below." : cam === "unsupported" ? "Barcode scanning needs Chrome on Android, macOS or ChromeOS. Type or paste the code below instead." : ""}</p>
            </div>
          )}
        </div>
        <form
          className="space-y-1.5"
          onSubmit={(e) => {
            e.preventDefault()
            hit(code)
          }}
        >
          <Label htmlFor="scan-code" className="text-[13px]">
            <Keyboard className="size-3.5" /> Barcode or SKU
          </Label>
          <div className="flex gap-2">
            <Input
              id="scan-code"
              value={code}
              onChange={(e) => {
                setCode(e.target.value)
                setError(null)
              }}
              placeholder={sample ? `e.g. ${sample.barcode} or ${sample.sku}` : "Barcode or SKU"}
              className="num h-10"
              inputMode="text"
              autoComplete="off"
              autoFocus={cam !== "live"}
              aria-invalid={!!error || undefined}
              aria-describedby={error ? "scan-err" : undefined}
            />
            <Button type="submit" className="h-10" disabled={!code.trim()}>
              Find
            </Button>
          </div>
          {error && (
            <p id="scan-err" role="alert" className="text-[12px] font-medium text-critical-fg">
              {error}
            </p>
          )}
          <p className="text-[12px] text-muted-foreground">USB and Bluetooth scanners type the code and press Enter — they work here too.</p>
        </form>
      </DialogContent>
    </Dialog>
  )
}
