"use client"

import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Dialog as DialogPrimitive } from "radix-ui"
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { useExplorer, useExplorerStore } from "../store"
import { Photo } from "../parts"
import { photoUrl } from "../lib/photos"

/** Full-screen photos: ← / → or swipe to move, click to zoom (the zoomed photo follows the pointer). */
export function Lightbox() {
  const store = useExplorerStore()
  const lb = useExplorer((s) => s.lightbox)
  const property = useExplorer((s) => (s.lightbox ? s.byId.get(s.lightbox.id) : undefined))
  const base = useExplorer((s) => s.assetBase)
  const [zoom, setZoom] = useState(false)
  const [origin, setOrigin] = useState({ x: 50, y: 50 })
  const [dir, setDir] = useState(0)
  const open = Boolean(lb && property)
  const count = property?.photos.length ?? 0
  const index = lb?.index ?? 0
  const go = (delta: number) => {
    if (!lb || !count) return
    setZoom(false)
    setDir(delta)
    store.getState().set({ lightbox: { id: lb.id, index: (index + delta + count) % count } })
  }

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(o) => {
        if (!o) {
          store.getState().set({ lightbox: null })
          setZoom(false)
        }
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-[60] bg-background/95 backdrop-blur-md data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <DialogPrimitive.Content
          className="fixed inset-0 z-[60] flex flex-col outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") go(1)
            if (e.key === "ArrowLeft") go(-1)
          }}
        >
          {property && (
            <>
              <DialogPrimitive.Title className="sr-only">Photos of {property.name}</DialogPrimitive.Title>
              <DialogPrimitive.Description className="sr-only">
                Use the left and right arrow keys to move between photos.
              </DialogPrimitive.Description>
              <div className="flex h-16 shrink-0 items-center gap-3 px-4 pt-[env(safe-area-inset-top)]">
                <p className="min-w-0 flex-1 truncate text-sm">
                  <span className="font-medium">{property.name}</span>
                  <span className="ml-2 font-mono text-muted-foreground tabular-nums">
                    {index + 1} / {count}
                  </span>
                </p>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full"
                  aria-label={zoom ? "Zoom out" : "Zoom in"}
                  aria-pressed={zoom}
                  onClick={() => setZoom((z) => !z)}
                >
                  {zoom ? <ZoomOut /> : <ZoomIn />}
                </Button>
                <DialogPrimitive.Close asChild>
                  <Button variant="ghost" size="icon" className="rounded-full" aria-label="Close photos">
                    <X />
                  </Button>
                </DialogPrimitive.Close>
              </div>
              <div className="relative min-h-0 flex-1 overflow-hidden">
                <AnimatePresence initial={false} custom={dir} mode="popLayout">
                  <motion.div
                    key={index}
                    custom={dir}
                    initial={{ opacity: 0, x: dir * 60 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: dir * -60 }}
                    transition={{ duration: 0.28, ease: "easeOut" }}
                    drag={zoom ? false : "x"}
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.6}
                    onDragEnd={(_, info) => {
                      if (info.offset.x < -70 || info.velocity.x < -400) go(1)
                      else if (info.offset.x > 70 || info.velocity.x > 400) go(-1)
                    }}
                    className="absolute inset-0 flex items-center justify-center px-4 pb-4 sm:px-20"
                  >
                    <img
                      src={photoUrl(property.photos[index], 1600, base)}
                      alt={`${property.name}, photo ${index + 1} of ${count}`}
                      draggable={false}
                      onClick={(e) => {
                        const r = e.currentTarget.getBoundingClientRect()
                        setOrigin({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 })
                        setZoom((z) => !z)
                      }}
                      onPointerMove={(e) => {
                        if (!zoom || e.pointerType !== "mouse") return
                        const r = e.currentTarget.getBoundingClientRect()
                        setOrigin({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 })
                      }}
                      className={cn(
                        "max-h-full max-w-full rounded-2xl object-contain shadow-2xl transition-transform duration-300 select-none motion-reduce:transition-none",
                        zoom ? "cursor-zoom-out" : "cursor-zoom-in",
                      )}
                      style={{ transform: zoom ? "scale(2.2)" : "scale(1)", transformOrigin: `${origin.x}% ${origin.y}%` }}
                    />
                  </motion.div>
                </AnimatePresence>
                <Button
                  variant="secondary"
                  size="icon"
                  className="absolute top-1/2 left-4 hidden size-11 -translate-y-1/2 rounded-full shadow-lg sm:flex"
                  aria-label="Previous photo"
                  onClick={() => go(-1)}
                >
                  <ChevronLeft />
                </Button>
                <Button
                  variant="secondary"
                  size="icon"
                  className="absolute top-1/2 right-4 hidden size-11 -translate-y-1/2 rounded-full shadow-lg sm:flex"
                  aria-label="Next photo"
                  onClick={() => go(1)}
                >
                  <ChevronRight />
                </Button>
              </div>
              <div className="flex shrink-0 justify-center gap-2 px-4 pt-1 pb-[max(1rem,env(safe-area-inset-bottom))]">
                {property.photos.map((photo, i) => (
                  <button
                    key={photo}
                    type="button"
                    aria-label={`Show photo ${i + 1}`}
                    aria-current={i === index}
                    onClick={() => go(i - index)}
                    className={cn(
                      "overflow-hidden rounded-lg ring-offset-2 ring-offset-background transition-opacity outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      i === index ? "ring-2 ring-foreground" : "opacity-50 hover:opacity-100",
                    )}
                  >
                    <Photo photo={photo} alt="" sizes="80px" className="h-11 w-16" />
                  </button>
                ))}
              </div>
            </>
          )}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}

/** "Show all photos": every photo in a masonry grid; each opens the lightbox. */
export function AllPhotos() {
  const store = useExplorerStore()
  const property = useExplorer((s) => (s.allPhotosId ? s.byId.get(s.allPhotosId) : undefined))
  return (
    <Dialog open={Boolean(property)} onOpenChange={(o) => !o && store.getState().set({ allPhotosId: null })}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl p-4 sm:max-w-3xl sm:p-6">
        {property && (
          <>
            <DialogTitle>All photos</DialogTitle>
            <DialogDescription>
              {property.name} · {property.photos.length} photos
            </DialogDescription>
            <div className="columns-1 gap-3 sm:columns-2 [&>*]:mb-3">
              {property.photos.map((photo, i) => (
                <button
                  key={photo}
                  type="button"
                  onClick={() => store.getState().set({ lightbox: { id: property.id, index: i } })}
                  className="block w-full break-inside-avoid overflow-hidden rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={`Open photo ${i + 1}`}
                >
                  <Photo
                    photo={photo}
                    alt=""
                    sizes="(max-width: 640px) 100vw, 380px"
                    large={i === 0}
                    className={cn(
                      "w-full transition-transform duration-500 hover:scale-[1.02]",
                      i % 3 === 0 ? "aspect-[4/5]" : "aspect-[16/10]",
                    )}
                  />
                </button>
              ))}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
