"use client"

import { useEffect, useId, useRef, useState } from "react"
import { Camera, Eraser, ImagePlus, Loader2, PackageCheck, TriangleAlert, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { failAttempt, markDelivered } from "@/lib/api"
import type { LngLat, Shipment } from "@/lib/domain/types"
import { cn } from "@/lib/utils"
import { SignaturePad, type SignaturePadHandle } from "./signature-pad"

/** A bottom sheet that lives inside the app screen (and so inside the phone frame on desktop). */
export function PhoneSheet({ open, onClose, title, description, children, footer }: { open: boolean; onClose: () => void; title: string; description?: string; children: React.ReactNode; footer: React.ReactNode }) {
  const id = useId()
  const panel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    const t = setTimeout(() => panel.current?.querySelector<HTMLElement>("input, textarea, button[data-autofocus], [role=radio]")?.focus({ preventScroll: true }), 60)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKey)
    return () => {
      clearTimeout(t)
      window.removeEventListener("keydown", onKey)
      prev?.focus?.({ preventScroll: true })
    }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="absolute inset-0 z-40 flex flex-col justify-end">
      <button type="button" aria-label="Close" onClick={onClose} className="absolute inset-0 bg-[oklch(0.15_0.01_150/0.45)] animate-in fade-in-0 duration-200" />
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={`${id}-t`} className="relative flex max-h-[90%] flex-col rounded-t-[26px] border-t bg-surface shadow-float animate-in slide-in-from-bottom duration-300">
        <div className="mx-auto mt-2 h-1.5 w-10 shrink-0 rounded-full bg-border-strong" aria-hidden />
        <div className="flex items-start justify-between gap-3 px-5 pt-3 pb-2">
          <div className="min-w-0">
            <h2 id={`${id}-t`} className="text-[17px] font-semibold">
              {title}
            </h2>
            {description && <p className="text-[13px] text-muted-foreground">{description}</p>}
          </div>
          <Button variant="ghost" size="icon" className="-me-2 size-11 shrink-0" aria-label="Close" onClick={onClose}>
            <X />
          </Button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-3">{children}</div>
        <div className="border-t bg-surface px-5 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">{footer}</div>
      </div>
    </div>
  )
}

/** Proof of delivery: photo, signature and recipient name, then markDelivered through the API. */
export function DeliverSheet(props: { open: boolean; onClose: () => void; shipment: Shipment | null; lngLat: LngLat; place: string; packages: string }) {
  if (!props.open || !props.shipment) return null
  return <DeliverBody key={props.shipment.id} {...props} shipment={props.shipment} />
}

function DeliverBody({ onClose, shipment, lngLat, place, packages }: { onClose: () => void; shipment: Shipment; lngLat: LngLat; place: string; packages: string }) {
  const [photo, setPhoto] = useState<{ url: string; name: string } | null>(null)
  const [signed, setSigned] = useState(false)
  const [recipient, setRecipient] = useState("")
  const [note, setNote] = useState("")
  const [tried, setTried] = useState(false)
  const [busy, setBusy] = useState(false)
  const pad = useRef<SignaturePadHandle>(null)
  const file = useRef<HTMLInputElement>(null)

  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.url)
    },
    [photo],
  )

  const nameError = recipient.trim().length < 2 ? "Enter who received the goods." : undefined
  const proofError = !signed && !photo ? "Add a signature or a photo as proof." : undefined

  return (
    <PhoneSheet
      open
      onClose={onClose}
      title="Proof of delivery"
      description={`${place} · ${packages}`}
      footer={
        <Button
          size="lg"
          className="h-12 w-full text-[15px]"
          disabled={busy}
          onClick={async () => {
            setTried(true)
            if (nameError || proofError) return
            setBusy(true)
            try {
              await markDelivered(shipment, { recipient: recipient.trim(), photos: photo ? 1 : 0, signed, lngLat, note: note.trim() })
              onClose()
            } catch {
              // Failure toast already shown.
            } finally {
              setBusy(false)
            }
          }}
        >
          {busy ? <Loader2 className="animate-spin" /> : <PackageCheck />} Confirm delivery
        </Button>
      }
    >
      <div className="space-y-4">
        <section>
          <p className="mb-1.5 text-[13px] font-medium">Photo</p>
          <input
            ref={file}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            aria-label="Take a photo of the delivered goods"
            onChange={(e) => {
              const fl = e.target.files?.[0]
              if (!fl) return
              setPhoto((p) => {
                if (p) URL.revokeObjectURL(p.url)
                return { url: URL.createObjectURL(fl), name: fl.name }
              })
              e.target.value = ""
            }}
          />
          {photo ? (
            <div className="relative overflow-hidden rounded-[16px] border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.url} alt="Delivery photo preview" className="h-44 w-full object-cover" />
              <div className="absolute inset-x-2 bottom-2 flex gap-2">
                <Button size="sm" variant="secondary" className="h-10 flex-1 bg-surface/90 backdrop-blur" onClick={() => file.current?.click()}>
                  <Camera /> Retake
                </Button>
                <Button size="sm" variant="secondary" className="h-10 bg-surface/90 backdrop-blur" aria-label="Remove photo" onClick={() => setPhoto(null)}>
                  <X />
                </Button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => file.current?.click()} className={cn("flex h-28 w-full flex-col items-center justify-center gap-1.5 rounded-[16px] border border-dashed text-[13px] text-muted-foreground transition-colors active:bg-accent", tried && proofError && "border-critical-line")}>
              <ImagePlus className="size-6" />
              <span className="font-medium text-foreground">Take a photo</span>
              <span className="text-[12px]">Goods at the door or with the recipient</span>
            </button>
          )}
        </section>
        <section>
          <div className="mb-1.5 flex items-center justify-between">
            <p className="text-[13px] font-medium">Signature</p>
            <Button variant="ghost" size="sm" className="-me-2 h-9" onClick={() => pad.current?.clear()} disabled={!signed}>
              <Eraser /> Clear
            </Button>
          </div>
          <div className={cn("relative overflow-hidden rounded-[16px] border bg-surface-sunken", tried && proofError && "border-critical-line")}>
            <SignaturePad ref={pad} onInk={setSigned} label="Signature pad: the recipient signs with a finger" className="block h-36 w-full cursor-crosshair text-foreground" />
            {!signed && <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-[13px] text-faint-foreground">Recipient signs here</span>}
            <span aria-hidden className="pointer-events-none absolute inset-x-6 bottom-7 border-b border-dashed border-border-strong" />
          </div>
          {tried && proofError && <p className="mt-1.5 text-[12.5px] font-medium text-critical-fg">{proofError}</p>}
        </section>
        <section className="space-y-1.5">
          <label htmlFor="pod-name" className="text-[13px] font-medium">
            Received by
          </label>
          <Input id="pod-name" value={recipient} onChange={(e) => setRecipient(e.target.value)} placeholder="Name of the person who signed" className="h-12 text-[15px]" autoComplete="off" aria-invalid={tried && !!nameError} />
          {tried && nameError && <p className="text-[12.5px] font-medium text-critical-fg">{nameError}</p>}
        </section>
        <section className="space-y-1.5">
          <label htmlFor="pod-note" className="text-[13px] font-medium">
            Note <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <Textarea id="pod-note" value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Left with reception, side entrance…" className="text-[15px]" />
        </section>
      </div>
    </PhoneSheet>
  )
}

const REASONS = ["Customer not available", "Business closed", "Access restricted", "Address incomplete", "Refused by recipient", "Damaged in transit"]

/** Failed attempt: pick a reason, confirm → failAttempt through the API (re-attempt is booked). */
export function FailSheet(props: { open: boolean; onClose: () => void; shipment: Shipment | null; place: string }) {
  if (!props.open || !props.shipment) return null
  return <FailBody key={props.shipment.id} onClose={props.onClose} shipment={props.shipment} place={props.place} />
}

function FailBody({ onClose, shipment, place }: { onClose: () => void; shipment: Shipment; place: string }) {
  const [reason, setReason] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  return (
    <PhoneSheet
      open
      onClose={onClose}
      title="Failed attempt"
      description={place}
      footer={
        <Button
          size="lg"
          variant="destructive"
          className="h-12 w-full text-[15px]"
          disabled={!reason || busy}
          onClick={async () => {
            if (!reason) return
            setBusy(true)
            try {
              await failAttempt(shipment, reason)
              onClose()
            } catch {
              // Failure toast already shown.
            } finally {
              setBusy(false)
            }
          }}
        >
          {busy ? <Loader2 className="animate-spin" /> : <TriangleAlert />} Record failed attempt
        </Button>
      }
    >
      <fieldset>
        <legend className="mb-2 text-[13px] text-muted-foreground">Why couldn&apos;t you deliver?</legend>
        <div className="space-y-2" role="radiogroup" aria-label="Reason">
          {REASONS.map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={reason === r}
              onClick={() => setReason(r)}
              className={cn("flex min-h-[52px] w-full items-center justify-between gap-3 rounded-[14px] border px-4 text-start text-[15px] transition-colors active:bg-accent", reason === r && "border-critical-line bg-critical-bg font-medium")}
            >
              {r}
              <span className={cn("flex size-5 items-center justify-center rounded-full border-2", reason === r ? "border-critical-line" : "border-border-strong")} aria-hidden>
                {reason === r && <span className="size-2.5 rounded-full bg-critical-line" />}
              </span>
            </button>
          ))}
        </div>
      </fieldset>
      <p className="mt-3 rounded-[12px] bg-surface-sunken p-3 text-[12.5px] text-muted-foreground">
        The customer gets a message and a re-attempt is booked for tomorrow. Dispatch sees it in Exceptions and on the shipment timeline straight away.
      </p>
    </PhoneSheet>
  )
}
