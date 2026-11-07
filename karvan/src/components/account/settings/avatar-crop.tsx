"use client"

import { Minus, Plus } from "lucide-react"
import { useTranslations } from "next-intl"
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"

/** The kept square, and the frame it's chosen in. 256 px is twice the largest avatar the pages draw. */
export const AVATAR_PX = 256
const FRAME = 288

/**
 * The photo's crop (§9.11): drag the picture inside a round frame, zoom with the buttons, the slider or the wheel, and keep a 256 px
 * square JPEG. Arrives when a photo is chosen (P6b, "Weight"). Everything happens on a canvas in this page: the photo is never sent.
 */
export default function AvatarCrop({ file, open, onOpenChange, onDone }: { file: File; open: boolean; onOpenChange: (open: boolean) => void; onDone: (dataUrl: string) => void }) {
  const t = useTranslations("account.settings.profile.crop")
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const drag = useRef<{ x: number; y: number; start: { x: number; y: number } } | null>(null)
  useEffect(() => {
    const url = URL.createObjectURL(file)
    const next = new Image()
    next.onload = () => setImage(next)
    next.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])
  // The smallest scale that covers the frame, so there's never an empty corner.
  const base = image ? FRAME / Math.min(image.naturalWidth, image.naturalHeight) : 1
  const scale = base * zoom
  const clamp = (value: { x: number; y: number }) => {
    if (!image) return value
    const maxX = Math.max(0, (image.naturalWidth * scale - FRAME) / 2)
    const maxY = Math.max(0, (image.naturalHeight * scale - FRAME) / 2)
    return { x: Math.min(maxX, Math.max(-maxX, value.x)), y: Math.min(maxY, Math.max(-maxY, value.y)) }
  }
  const shown = clamp(offset)
  const setZoomTo = (value: number) => setZoom(Math.min(4, Math.max(1, Math.round(value * 100) / 100)))
  const keep = () => {
    if (!image) return
    const canvas = document.createElement("canvas")
    canvas.width = AVATAR_PX
    canvas.height = AVATAR_PX
    const context = canvas.getContext("2d")
    if (!context) return
    const ratio = AVATAR_PX / FRAME
    context.imageSmoothingQuality = "high"
    context.translate(AVATAR_PX / 2 + shown.x * ratio, AVATAR_PX / 2 + shown.y * ratio)
    context.scale(scale * ratio, scale * ratio)
    context.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2)
    onDone(canvas.toDataURL("image/jpeg", 0.86))
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-avatar-crop="">
        <DialogTitle>{t("title")}</DialogTitle>
        <DialogDescription>{t("lead")}</DialogDescription>
        <div
          className="avatar-frame"
          style={{ inlineSize: FRAME, blockSize: FRAME }}
          onPointerDown={(event: ReactPointerEvent<HTMLDivElement>) => {
            event.currentTarget.setPointerCapture(event.pointerId)
            drag.current = { x: event.clientX, y: event.clientY, start: shown }
          }}
          onPointerMove={(event) => {
            if (!drag.current) return
            setOffset(clamp({ x: drag.current.start.x + event.clientX - drag.current.x, y: drag.current.start.y + event.clientY - drag.current.y }))
          }}
          onPointerUp={() => {
            drag.current = null
          }}
          onWheel={(event) => setZoomTo(zoom - event.deltaY / 500)}
          data-avatar-frame=""
        >
          {image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={image.src} alt="" draggable={false} className="avatar-frame-image" style={{ inlineSize: image.naturalWidth * scale, blockSize: image.naturalHeight * scale, transform: `translate(calc(-50% + ${shown.x}px), calc(-50% + ${shown.y}px))` }} />
          ) : null}
          <span className="avatar-frame-ring" aria-hidden="true" />
        </div>
        <div className="flex items-center gap-2" dir="ltr">
          <Button type="button" variant="ghost" size="icon" className="size-10" aria-label={t("zoomOut")} onClick={() => setZoomTo(zoom - 0.2)} disabled={zoom <= 1}>
            <Minus aria-hidden="true" className="size-4" />
          </Button>
          <input type="range" min={1} max={4} step={0.01} value={zoom} onChange={(event) => setZoomTo(Number(event.target.value))} aria-label={t("zoom")} className="avatar-zoom flex-1" data-avatar-zoom="" />
          <Button type="button" variant="ghost" size="icon" className="size-10" aria-label={t("zoomIn")} onClick={() => setZoomTo(zoom + 0.2)} disabled={zoom >= 4}>
            <Plus aria-hidden="true" className="size-4" />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">{t("kept")}</p>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="ghost" className="h-11" onClick={() => onOpenChange(false)}>
            {t("cancel")}
          </Button>
          <Button type="button" className="h-11" disabled={!image} onClick={keep} data-avatar-keep="">
            {t("keep")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
