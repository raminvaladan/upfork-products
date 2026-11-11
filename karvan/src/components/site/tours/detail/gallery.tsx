"use client"

import { Images, Share2 } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useRef, useState } from "react"

import { KarvanImage } from "@/components/media/karvan-image"
import { CompareTourButton, SaveTourButton } from "@/components/site/save-tour"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { DayStop } from "@/lib/site/tour-page"

const Lightbox = dynamic(() => import("./lightbox").then((module) => module.TourLightbox), { ssr: false })
const ShareMenu = dynamic(() => import("./share-menu").then((module) => module.ShareMenu), { ssr: false })

const preload = () => {
  void import("./lightbox")
}

function PhotoButton({
  id,
  alt,
  index,
  sizes,
  priority,
  onOpen,
  label,
  focal,
}: {
  id: string
  alt: string
  index: number
  sizes: string
  priority?: boolean
  focal?: readonly [number, number]
  onOpen: (index: number) => void
  label: string
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={() => onOpen(index)}
      onPointerEnter={preload}
      className="gallery-photo"
      data-gallery-photo={index}
    >
      <KarvanImage id={id} alt={alt} sizes={sizes} ratio="fill" priority={priority} focal={focal} className="absolute inset-0" />
    </button>
  )
}

/**
 * §8.3's gallery. One large and four, or a swipe with a counter on a phone: the same five photos in one list, laid out by CSS, so a phone doesn't download a second set. The lightbox and the
 * share menu arrive on the first reach for them. "Show all" says the count the tour really has.
 */
export function TourGallery({
  tourId,
  slug,
  name,
  photos,
  alts,
  route,
  routeLabel,
  focal,
}: {
  tourId: string
  slug: string
  name: string
  photos: string[]
  alts: string[]
  route: DayStop[]
  routeLabel: string
  /** The tour's own crops by photo id (P7c's media step); a photograph without one keeps its own focal point. */
  focal?: Readonly<Record<string, readonly [number, number]>>
}) {
  const t = useTranslations("tour.gallery")
  const locale = useLocale() as Locale
  const [opened, setOpened] = useState<number | null>(null)
  const [everOpened, setEverOpened] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [position, setPosition] = useState(0)
  const rail = useRef<HTMLUListElement>(null)
  const showAll = useRef<HTMLButtonElement>(null)
  const shareButton = useRef<HTMLButtonElement>(null)
  const lastTrigger = useRef<HTMLElement | null>(null)
  const open = (index: number) => {
    lastTrigger.current = document.activeElement as HTMLElement | null
    setEverOpened(true)
    setOpened(index)
  }
  const onScroll = () => {
    const element = rail.current
    if (!element) return
    setPosition(Math.round(Math.abs(element.scrollLeft) / Math.max(1, element.clientWidth)))
  }
  return (
    <div className="tour-gallery" data-tour-gallery="">
      <ul ref={rail} onScroll={onScroll} tabIndex={-1} aria-label={t("label", { name })} className="tour-gallery-grid">
        {photos.slice(0, 5).map((id, index) => (
          <li key={id} className={index === 0 ? "tour-gallery-main" : undefined}>
            <PhotoButton
              id={id}
              focal={focal?.[id]}
              alt={alts[index] ?? ""}
              index={index}
              priority={index === 0}
              sizes={index === 0 ? "(min-width: 1024px) 50vw, 100vw" : "(min-width: 1024px) 25vw, 100vw"}
              onOpen={open}
              label={t("openPhoto", {
                number: formatNumber(locale, index + 1),
                total: formatNumber(locale, photos.length),
              })}
            />
          </li>
        ))}
      </ul>
      <span aria-hidden="true" className="tour-gallery-count sm:hidden" data-gallery-counter="">
        {`${formatNumber(locale, position + 1)} / ${formatNumber(locale, Math.min(5, photos.length))}`}
      </span>
      <div className="tour-gallery-actions">
        <SaveTourButton tourId={tourId} name={name} />
        <button
          ref={shareButton}
          type="button"
          aria-label={t("share")}
          aria-haspopup="menu"
          aria-expanded={shareOpen}
          onPointerEnter={() => void import("./share-menu")}
          onClick={() => setShareOpen((value) => !value)}
          className="glass grid size-10 place-items-center rounded-full shadow-md transition-transform duration-150 hover:scale-105"
          data-share=""
        >
          <Share2 aria-hidden="true" className="size-4" />
        </button>
        <CompareTourButton tourId={tourId} name={name} className="glass h-10 rounded-full! border-0 shadow-md" />
        {shareOpen ? (
          <ShareMenu
            title={name}
            onClose={() => {
              setShareOpen(false)
              shareButton.current?.focus({ preventScroll: true })
            }}
          />
        ) : null}
      </div>
      <button
        ref={showAll}
        type="button"
        onClick={() => open(0)}
        onPointerEnter={preload}
        className="tour-gallery-all glass"
        data-show-all={photos.length}
      >
        <Images aria-hidden="true" className="size-4" />
        {t("showAll", { count: photos.length })}
      </button>
      {everOpened ? (
        <Lightbox
          slug={slug}
          photos={photos}
          index={opened ?? 0}
          open={opened !== null}
          route={route}
          routeLabel={routeLabel}
          onClose={() => {
            setOpened(null)
            ;(lastTrigger.current ?? showAll.current)?.focus({ preventScroll: true })
          }}
        />
      ) : null}
    </div>
  )
}
