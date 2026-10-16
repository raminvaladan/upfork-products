"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
import { ChevronLeftIcon, ChevronRightIcon, DownloadIcon, Share2Icon, ThumbsDownIcon, ThumbsUpIcon } from "lucide-react"
import { toast } from "sonner"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import type { ImageResult } from "@/lib/chat/types"
import { cn } from "@/lib/utils"

export async function downloadImage(img: ImageResult) {
  try {
    const blob = await (await fetch(img.src)).blob()
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${img.alt.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40) || "image"}.webp`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch {}
}

const GRID: Record<number, string> = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-2 [&>li:first-child]:col-span-2", 4: "grid-cols-2" }

/**
 * Generated images: a blurred placeholder that sharpens as the image resolves, then a 1–4 grid with a hover
 * overlay (Like, Dislike, Share) and a lightbox.
 */
export function ImageResults({ images, progress = 1, feedback, onFeedback }: { images: ImageResult[]; progress?: number; feedback?: "like" | "dislike"; onFeedback?: (f: "like" | "dislike") => void }) {
  const t = useTranslations("chat")
  const [open, setOpen] = React.useState<number | null>(null)
  const done = progress >= 1
  if (!images.length && !done)
    return (
      <div className="grid max-w-xl grid-cols-2 gap-2">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="aspect-[4/3] animate-pulse rounded-xl bg-muted motion-reduce:animate-none" />
        ))}
      </div>
    )
  return (
    <>
      <ul className={cn("grid max-w-xl gap-2", GRID[Math.min(4, images.length)] ?? "grid-cols-2")} aria-busy={!done}>
        {images.map((img, i) => (
          <li key={img.id} className="group/img relative overflow-hidden rounded-xl border bg-muted">
            <button
              type="button"
              disabled={!done}
              onClick={() => setOpen(i)}
              aria-label={t("openImage", { n: i + 1 })}
              className="block w-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              style={{ aspectRatio: images.length === 3 && i === 0 ? "16 / 8" : "4 / 3", backgroundImage: `url(${img.blur})`, backgroundSize: "cover", backgroundPosition: "center" }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- local, pre-sized WebP with a blurred placeholder */}
              <img
                src={img.thumb}
                srcSet={`${img.thumb} 640w, ${img.src} 1600w`}
                sizes="(min-width: 768px) 288px, 50vw"
                alt={t("imageAlt", { alt: img.alt })}
                loading="lazy"
                decoding="async"
                className="size-full object-cover transition-[filter,opacity,transform] duration-300 ease-out group-hover/img:scale-[1.015]"
                style={{ filter: done ? "none" : `blur(${Math.round(24 * (1 - progress))}px) saturate(${0.6 + 0.4 * progress})`, opacity: 0.35 + 0.65 * progress }}
              />
            </button>
            {done && (
              <span className="absolute end-2 top-2 flex gap-1 opacity-0 transition-opacity group-focus-within/img:opacity-100 group-hover/img:opacity-100 pointer-coarse:opacity-100">
                {[
                  { k: "like" as const, icon: ThumbsUpIcon, label: t("like") },
                  { k: "dislike" as const, icon: ThumbsDownIcon, label: t("dislike") },
                ].map((b) => (
                  <button
                    key={b.k}
                    type="button"
                    aria-label={b.label}
                    aria-pressed={feedback === b.k}
                    onClick={() => onFeedback?.(b.k)}
                    className={cn("inline-flex size-8 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur outline-none hover:bg-black/65 focus-visible:ring-2 focus-visible:ring-white", feedback === b.k && "bg-white text-black hover:bg-white")}
                  >
                    <b.icon className="size-3.5" />
                  </button>
                ))}
                <button
                  type="button"
                  aria-label={t("shareImage")}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(new URL(img.src, window.location.href).href)
                    } catch {}
                    toast.success(t("messageLinkCopied"))
                  }}
                  className="inline-flex size-8 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur outline-none hover:bg-black/65 focus-visible:ring-2 focus-visible:ring-white"
                >
                  <Share2Icon className="size-3.5" />
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
      {!done && (
        <p className="text-shimmer mt-2 text-[13px] font-medium" aria-live="polite">
          {t("generating")}
        </p>
      )}
      <Lightbox images={images} index={open} onIndex={setOpen} />
    </>
  )
}

function Lightbox({ images, index, onIndex }: { images: ImageResult[]; index: number | null; onIndex: (i: number | null) => void }) {
  const t = useTranslations("chat")
  const img = index !== null ? images[index] : null
  const go = (d: number) => index !== null && onIndex((index + d + images.length) % images.length)
  return (
    <Dialog open={index !== null} onOpenChange={(o) => !o && onIndex(null)}>
      <DialogContent
        className="max-w-[min(72rem,calc(100vw-1.5rem))] gap-3 border-0 bg-transparent p-0 shadow-none sm:max-w-[min(72rem,calc(100vw-1.5rem))] [&>button]:text-white"
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(document.dir === "rtl" ? -1 : 1)
          if (e.key === "ArrowLeft") go(document.dir === "rtl" ? 1 : -1)
        }}
      >
        <DialogTitle className="sr-only">{index !== null && t("lightbox", { current: index + 1, total: images.length })}</DialogTitle>
        {img && (
          <figure className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element -- the full-size result */}
            <img src={img.src} alt={t("imageAlt", { alt: img.alt })} className="max-h-[80vh] w-full rounded-xl object-contain" style={{ backgroundImage: `url(${img.blur})`, backgroundSize: "cover" }} />
            <figcaption className="mt-3 flex items-center justify-between gap-3 text-sm text-white">
              <span className="min-w-0 truncate opacity-90">{img.alt}</span>
              <span className="flex shrink-0 items-center gap-1">
                {images.length > 1 && (
                  <>
                    <button type="button" onClick={() => go(-1)} aria-label={t("prevImage")} className="inline-flex size-9 items-center justify-center rounded-full bg-white/15 outline-none hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white">
                      <ChevronLeftIcon className="size-4 rtl:-scale-x-100" />
                    </button>
                    <span className="px-1 font-mono text-xs tabular-nums" dir="ltr">
                      {(index ?? 0) + 1}/{images.length}
                    </span>
                    <button type="button" onClick={() => go(1)} aria-label={t("nextImage")} className="inline-flex size-9 items-center justify-center rounded-full bg-white/15 outline-none hover:bg-white/25 focus-visible:ring-2 focus-visible:ring-white">
                      <ChevronRightIcon className="size-4 rtl:-scale-x-100" />
                    </button>
                  </>
                )}
                <button type="button" onClick={() => void downloadImage(img)} aria-label={t("download")} className="ms-1 inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3 text-xs font-medium text-black outline-none hover:bg-white/90 focus-visible:ring-2 focus-visible:ring-white">
                  <DownloadIcon className="size-3.5" />
                  {t("download")}
                </button>
              </span>
            </figcaption>
          </figure>
        )}
      </DialogContent>
    </Dialog>
  )
}
