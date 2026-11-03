"use client"

import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useRef, useState } from "react"

import { KarvanImage } from "@/components/media/karvan-image"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { PhotoExtra } from "@/lib/site/tour-page"

const Lightbox = dynamic(() => import("@/components/site/tours/detail/lightbox").then((module) => module.TourLightbox), { ssr: false })
const preload = () => {
  void import("@/components/site/tours/detail/lightbox")
}

type Photo = { id: string; alt: string; caption: string | null; credit?: string | null }

/** The highlights: each sentence the book has on a place, on a photograph of it. One wide and four, or as many equal as there are, so the mosaic has no holes. P4b's lightbox opens over it, without a map tab. */
export function DestinationGallery({ photos, name }: { photos: Photo[]; name: string }) {
  const t = useTranslations("destinations.ui.gallery")
  const locale = useLocale() as Locale
  const [opened, setOpened] = useState<number | null>(null)
  const [ever, setEver] = useState(false)
  const last = useRef<HTMLButtonElement | null>(null)
  const extras: PhotoExtra[] = photos.map((photo) => ({ id: photo.id, alt: photo.alt, credit: photo.credit ?? null }))
  return (
    <>
      <ul className="dest-gallery" data-count={photos.length} aria-label={t("label", { name })}>
        {photos.map((photo, index) => (
          <li key={photo.id} className="dest-gallery-item">
            <button
              type="button"
              className="dest-gallery-photo"
              data-gallery-photo={index}
              aria-label={t("open", { number: formatNumber(locale, index + 1), total: formatNumber(locale, photos.length), caption: photo.caption ?? photo.alt })}
              onPointerEnter={preload}
              onClick={(event) => {
                last.current = event.currentTarget
                setEver(true)
                setOpened(index)
              }}
            >
              <KarvanImage id={photo.id} alt={photo.alt} sizes={index === 0 ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 50vw"} ratio="fill" className="absolute! inset-0" />
              {photo.caption ? (
                <span className="dest-gallery-caption">
                  <span>{photo.caption}</span>
                </span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>
      {ever ? (
        <Lightbox
          slug=""
          photos={photos.map((photo) => photo.id)}
          index={opened ?? 0}
          open={opened !== null}
          route={[]}
          routeLabel=""
          extras={extras}
          onClose={() => {
            setOpened(null)
            last.current?.focus({ preventScroll: true })
          }}
        />
      ) : null}
    </>
  )
}
