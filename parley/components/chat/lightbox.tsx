"use client"

import * as React from "react"
import Image from "next/image"
import { ChevronLeftIcon, ChevronRightIcon, DownloadIcon, XIcon, ZoomInIcon, ZoomOutIcon } from "lucide-react"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"
import { PersonAvatar } from "./avatars"
import { formatFullDate } from "./format"
import { IconButton } from "./icon-button"
import { downloadAttachment } from "./message-parts"
import { chat, useChat } from "./store"

const ZOOMS = [1, 1.5, 2, 3]

/** Full-screen image viewer: ← / → move, + / − (or a click) zoom, drag to look around when zoomed. */
export function Lightbox() {
  const lightbox = useChat((s) => s.lightbox)
  const contacts = useChat((s) => s.contacts)
  const me = useChat((s) => s.me)
  const [index, setIndex] = React.useState(0)
  const [zoom, setZoom] = React.useState(0)
  const [pan, setPan] = React.useState({ x: 0, y: 0 })
  const drag = React.useRef<{ x: number; y: number; px: number; py: number; moved: boolean } | null>(null)

  const [last, setLast] = React.useState(lightbox)
  if (lightbox !== last) {
    setLast(lightbox)
    if (lightbox) {
      setIndex(lightbox.index)
      setZoom(0)
      setPan({ x: 0, y: 0 })
    }
  }

  const images = lightbox?.images ?? []
  const a = images[index]
  const go = React.useCallback(
    (d: number) => {
      if (images.length < 2) return
      setIndex((i) => (i + d + images.length) % images.length)
      setZoom(0)
      setPan({ x: 0, y: 0 })
    },
    [images.length]
  )
  const zoomBy = (d: number) => {
    setZoom((z) => {
      const next = Math.max(0, Math.min(ZOOMS.length - 1, z + d))
      if (next === 0) setPan({ x: 0, y: 0 })
      return next
    })
  }

  const sender = lightbox?.senderId === "me" ? me : lightbox?.senderId ? contacts[lightbox.senderId] : undefined
  const scale = ZOOMS[zoom]

  return (
    <Dialog open={!!lightbox && !!a} onOpenChange={(o) => !o && chat.ui({ lightbox: null })}>
      <DialogContent
        showCloseButton={false}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1)
          if (e.key === "ArrowLeft") go(-1)
          if (e.key === "+" || e.key === "=") zoomBy(1)
          if (e.key === "-") zoomBy(-1)
        }}
        className="flex h-dvh w-dvw max-w-none flex-col gap-0 rounded-none bg-background/95 p-0 ring-0 backdrop-blur-md sm:max-w-none"
      >
        {a && (
          <>
            <header className="relative z-10 flex h-16 shrink-0 items-center gap-3 px-3 sm:px-4">
              {sender && <PersonAvatar person={sender} size={36} presenceTooltip={false} />}
              <div className="min-w-0 flex-1">
                <DialogTitle className="truncate text-sm font-semibold">{sender?.name ?? "Image"}</DialogTitle>
                <DialogDescription className="truncate text-xs text-muted-foreground">
                  {lightbox?.at ? formatFullDate(lightbox.at) : a.name}
                </DialogDescription>
              </div>
              {images.length > 1 && (
                <span className="mr-1 font-mono text-xs text-muted-foreground tabular-nums">
                  {index + 1} / {images.length}
                </span>
              )}
              <IconButton label="Zoom out" icon={<ZoomOutIcon />} disabled={zoom === 0} onClick={() => zoomBy(-1)} />
              <IconButton label="Zoom in" icon={<ZoomInIcon />} disabled={zoom === ZOOMS.length - 1} onClick={() => zoomBy(1)} />
              <IconButton label="Download" icon={<DownloadIcon />} onClick={() => downloadAttachment(a)} />
              <IconButton label="Close" icon={<XIcon />} onClick={() => chat.ui({ lightbox: null })} />
            </header>

            <div
              className={cn("relative min-h-0 flex-1 touch-none overflow-hidden select-none", zoom ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in")}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y, moved: false }
              }}
              onPointerMove={(e) => {
                if (!drag.current || !zoom) return
                const dx = e.clientX - drag.current.x
                const dy = e.clientY - drag.current.y
                if (Math.abs(dx) + Math.abs(dy) > 3) drag.current.moved = true
                setPan({ x: drag.current.px + dx, y: drag.current.py + dy })
              }}
              onPointerUp={() => {
                if (drag.current && !drag.current.moved) {
                  if (zoom) {
                    setZoom(0)
                    setPan({ x: 0, y: 0 })
                  } else setZoom(2)
                }
                drag.current = null
              }}
              onWheel={(e) => {
                if (Math.abs(e.deltaY) > 4) zoomBy(e.deltaY < 0 ? 1 : -1)
              }}
            >
              <div
                className="absolute inset-4 transition-transform duration-200 ease-out motion-reduce:transition-none sm:inset-x-20 sm:inset-y-6"
                style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})` }}
              >
                {a.url && (
                  <Image
                    key={a.id}
                    src={a.url}
                    alt={a.caption ?? a.name}
                    fill
                    sizes="100vw"
                    quality={90}
                    unoptimized={!a.url.startsWith("/")}
                    placeholder={a.blurDataURL ? "blur" : "empty"}
                    blurDataURL={a.blurDataURL}
                    draggable={false}
                    className="object-contain"
                    style={{ objectFit: "contain" }}
                    priority
                  />
                )}
              </div>
              {images.length > 1 && (
                <>
                  <IconButton
                    label="Previous image"
                    icon={<ChevronLeftIcon />}
                    variant="outline"
                    size="icon-lg"
                    onPointerDown={(e) => e.stopPropagation()}
                    onPointerUp={(e) => e.stopPropagation()}
                    onClick={() => go(-1)}
                    className="absolute top-1/2 left-3 -translate-y-1/2 rounded-full bg-background/80 text-foreground"
                  />
                  <IconButton
                    label="Next image"
                    icon={<ChevronRightIcon />}
                    variant="outline"
                    size="icon-lg"
                    onPointerDown={(e) => e.stopPropagation()}
                    onPointerUp={(e) => e.stopPropagation()}
                    onClick={() => go(1)}
                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full bg-background/80 text-foreground"
                  />
                </>
              )}
            </div>

            <footer className="relative z-10 flex min-h-14 shrink-0 items-center justify-center px-4 pb-[env(safe-area-inset-bottom)] text-center">
              <p className="text-sm text-foreground/90">
                {a.caption ?? a.name}
                {a.width && a.height ? (
                  <span className="ml-2 font-mono text-xs text-muted-foreground tabular-nums">
                    {a.width}×{a.height}
                  </span>
                ) : null}
              </p>
            </footer>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
