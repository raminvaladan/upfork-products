"use client"

import Image from "next/image"
import type { ReactNode } from "react"

import { resolvePhoto } from "@/lib/mock/photos"
import { cn } from "@/lib/utils"

/**
 * The one way a photograph appears (brief §6.4): `next/image` over a box that already has its size, so nothing moves when
 * the picture arrives; the photo's dominant colour and a blurred 4 x 3 grid of its colours behind it, so the box is never
 * empty or grey; and a fade in once it has loaded. The focal point sets `object-position`, so every crop keeps the subject.
 *
 * It works in both themes because nothing here is the page's colour: the box is the photo's own. An optional `scrim` darkens
 * the edge where text sits, as a mask that reaches zero inside the box (no seam, in light or dark).
 *
 * Before hydration the picture is simply visible (no JavaScript, no problem); once it hydrates, an image that has not
 * loaded yet waits at `data-state="pending"` and fades in on `load`. `alt` is the page's job: use `photoAlt()` from
 * `lib/api/photos.server.ts`, or `""` where the title beside the picture already says it.
 */

type Scrim = "none" | "bottom" | "top" | "full"

export type KarvanImageProps = {
  id: string
  alt: string
  /** What the browser should download: `(min-width: 1024px) 33vw, 100vw`. Required, because a wrong guess costs a hero's weight on a card. */
  sizes: string
  /** `auto` is the photo's own shape, a number or `"4 / 3"` a fixed one, `fill` leaves the sizing to the parent. */
  ratio?: "auto" | "fill" | number | `${number} / ${number}`
  priority?: boolean
  /** Overrides the photo's own focal point, `[x, y]` in per cent. */
  focal?: readonly [number, number]
  scrim?: Scrim
  /** A credit line over the lower corner, for a hero that wants one. */
  caption?: string
  className?: string
  imgClassName?: string
  /** Content laid over the picture, above the scrim. */
  children?: ReactNode
  overlayClassName?: string
}

/** A scrim is a mask: an eased fall-off (smoothstep) so there is no visible step, reaching exactly zero at its far edge. */
const fade = (direction: "to top" | "to bottom", max: number) =>
  `linear-gradient(${direction}, ${Array.from({ length: 9 }, (_, i) => {
    const t = i / 8
    return `rgb(0 0 0 / ${(max * (1 - t * t * (3 - 2 * t))).toFixed(3)}) ${(t * 100).toFixed(1)}%`
  }).join(", ")})`

const SCRIMS = {
  bottom: { className: "inset-x-0 bottom-0 h-3/5", image: fade("to top", 0.72) },
  top: { className: "inset-x-0 top-0 h-2/5", image: fade("to bottom", 0.55) },
} as const

const markPending = (img: HTMLImageElement | null) => {
  if (img && !img.complete) img.parentElement?.setAttribute("data-state", "pending")
}
const markState = (state: "loaded" | "error") => (event: { currentTarget: HTMLImageElement }) => event.currentTarget.parentElement?.setAttribute("data-state", state)
const onLoad = markState("loaded")
const onError = markState("error")

export function KarvanImage({ id, alt, sizes, ratio = "auto", priority, focal, scrim = "none", caption, className, imgClassName, children, overlayClassName }: KarvanImageProps) {
  const photo = resolvePhoto(id)
  const [fx, fy] = focal ?? photo.focal
  const aspectRatio = ratio === "fill" ? undefined : ratio === "auto" ? `${photo.width} / ${photo.height}` : ratio
  return (
    <div
      data-slot="karvan-image"
      data-photo={id}
      className={cn("group/photo relative isolate overflow-hidden bg-muted", ratio === "fill" && "size-full", className)}
      style={{ aspectRatio, backgroundColor: photo.dominant ?? undefined }}
    >
      {photo.blurDataURL ? (
        <span
          aria-hidden="true"
          className="absolute inset-0 -z-10 scale-110 blur-2xl transition-opacity duration-500 group-data-[state=loaded]/photo:opacity-0 motion-reduce:transition-none"
          style={{ backgroundImage: `url("${photo.blurDataURL}")`, backgroundSize: "100% 100%" }}
        />
      ) : null}
      {photo.ready ? (
        <Image
          ref={markPending}
          src={photo.src}
          alt={alt}
          fill
          sizes={sizes}
          priority={priority}
          onLoad={onLoad}
          onError={onError}
          style={{ objectPosition: `${fx}% ${fy}%` }}
          className={cn("object-cover transition-opacity duration-500 group-data-[state=error]/photo:opacity-0 group-data-[state=pending]/photo:opacity-0 motion-reduce:transition-none", imgClassName)}
        />
      ) : (
        <PhotoFallback />
      )}
      {scrim === "full" ? <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-black/30" /> : null}
      {scrim === "bottom" || scrim === "top" || scrim === "full" ? (
        <span aria-hidden="true" className={cn("pointer-events-none absolute", SCRIMS[scrim === "top" ? "top" : "bottom"].className)} style={{ backgroundImage: SCRIMS[scrim === "top" ? "top" : "bottom"].image }} />
      ) : null}
      {caption ? (
        <span className="type-caption pointer-events-none absolute end-3 bottom-2 z-10 max-w-[80%] truncate text-white/80 [text-shadow:0_1px_2px_rgb(0_0_0/0.6)]">{caption}</span>
      ) : null}
      {children ? <div className={cn("absolute inset-0 z-10", overlayClassName ?? "flex flex-col justify-end p-5")}>{children}</div> : null}
    </div>
  )
}

/** A slot with no picture: the route-line motif, drawn with the page's own tokens. */
function PhotoFallback() {
  return (
    <svg aria-hidden="true" viewBox="0 0 160 107" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full text-border">
      <path d="M18 82C42 64 56 86 80 66S118 34 142 26" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="0.2 3" />
      <circle cx="18" cy="82" r="2" fill="currentColor" />
      <circle cx="142" cy="26" r="2" fill="currentColor" />
    </svg>
  )
}
