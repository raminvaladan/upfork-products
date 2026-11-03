"use client"

import { useLocale, useMessages, useTranslations } from "next-intl"
import { useEffect, useMemo, useState } from "react"
import Lightbox from "yet-another-react-lightbox"
import Captions from "yet-another-react-lightbox/plugins/captions"
import Thumbnails from "yet-another-react-lightbox/plugins/thumbnails"
import Zoom from "yet-another-react-lightbox/plugins/zoom"
import "yet-another-react-lightbox/styles.css"
import "yet-another-react-lightbox/plugins/captions.css"
import "yet-another-react-lightbox/plugins/thumbnails.css"

import { resolvePhoto } from "@/lib/mock/photos"
import type { Locale } from "@/lib/i18n/locales"
import type { DayStop, PhotoExtra } from "@/lib/site/tour-page"

import { RouteStill } from "./route-still"

const WIDTHS = [640, 1080, 1920]

/** Next's optimizer behind the lightbox too, so a phone doesn't get the 1600 px original. Its `alt` and credit come on open: the page doesn't carry them for photos it doesn't show. */
const toSlide = (id: string, extra: PhotoExtra | undefined) => {
  const photo = resolvePhoto(id)
  return {
    src: photo.src,
    width: photo.width,
    height: photo.height,
    alt: extra?.alt ?? "",
    description: extra ? [extra.alt, extra.credit].filter(Boolean).join(" · ") : undefined,
    srcSet: WIDTHS.filter((width) => width <= photo.width).map((width) => ({
      src: `/_next/image?url=${encodeURIComponent(photo.src)}&w=${width}&q=75`,
      width,
      height: Math.round((photo.height / photo.width) * width),
    })),
  }
}

const THEME = {
  // Solid, both of them: at 96% the page's own heading read through the strip under the photo.
  container: { backgroundColor: "var(--night)" },
  thumbnailsContainer: { backgroundColor: "var(--night)" },
  captionsTitleContainer: { background: "none" },
  captionsDescriptionContainer: { background: "linear-gradient(to top, rgb(0 0 0 / 55%), transparent)" },
} as const

/** The fullscreen lightbox of §8.3: zoom, thumbnails, captions and a Map tab. No video tab: the book has no video, and a dead tab is worse than none (DECISIONS P4a.6, P4b.9). */
export function TourLightbox({
  slug,
  photos,
  index,
  open,
  onClose,
  route,
  routeLabel,
  extras: given,
}: {
  slug: string
  photos: string[]
  index: number
  open: boolean
  onClose: () => void
  route: DayStop[]
  routeLabel: string
  /** The words, when the page already has them: nothing to fetch. */
  extras?: PhotoExtra[]
}) {
  const t = useTranslations("tour.gallery")
  const locale = useLocale() as Locale
  useMessages()
  const [fetched, setExtras] = useState<PhotoExtra[]>([])
  const extras = given ?? fetched
  const hasMap = route.length > 0
  const [tab, setTab] = useState<"photos" | "map">("photos")
  useEffect(() => {
    if (given) return
    let cancelled = false
    void fetch(`/api/tours/${locale}/${slug}/photos`)
      .then((response) => (response.ok ? (response.json() as Promise<PhotoExtra[]>) : []))
      .then((list) => {
        if (!cancelled) setExtras(list)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [locale, slug, given])
  const slides = useMemo(
    () =>
      photos.map((id) =>
        toSlide(
          id,
          extras.find((item) => item.id === id),
        ),
      ),
    [photos, extras],
  )
  const tabs = (
    <div key="tabs" role="tablist" aria-label={t("tabsLabel")} className="lightbox-tabs" data-lightbox-tabs="">
      {(["photos", "map"] as const).map((item) => (
        <button
          key={item}
          type="button"
          role="tab"
          aria-selected={tab === item}
          onClick={() => setTab(item)}
          className="lightbox-tab"
          data-lightbox-tab={item}
        >
          {t(item === "photos" ? "tabPhotos" : "tabMap")}
        </button>
      ))}
    </div>
  )
  return (
    <Lightbox
      open={open}
      close={() => {
        setTab("photos")
        onClose()
      }}
      index={index}
      slides={slides}
      plugins={[Captions, Thumbnails, Zoom]}
      thumbnails={{ width: 88, height: 60, border: 0, gap: 8, padding: 0, imageFit: "cover", vignette: false }}
      captions={{ descriptionTextAlign: "center", descriptionMaxLines: 2, showToggle: false }}
      zoom={{ maxZoomPixelRatio: 3, scrollToZoom: true }}
      animation={{ fade: 240, swipe: 300 }}
      carousel={{ finite: false, preload: 1 }}
      styles={THEME}
      toolbar={{ buttons: hasMap ? [tabs, "zoom", "close"] : ["zoom", "close"] }}
      labels={{
        Previous: t("previous"),
        Next: t("next"),
        Close: t("close"),
        "Zoom in": t("zoomIn"),
        "Zoom out": t("zoomOut"),
        Lightbox: t("lightbox"),
        Carousel: t("lightbox"),
        Slide: t("slide"),
        "Photo gallery": t("lightbox"),
        "{index} of {total}": t("indexOfTotal"),
      }}
      render={{
        controls: () =>
          tab === "map" ? (
            <div className="lightbox-map" data-lightbox-map="">
              <div className="lightbox-map-frame">
                <RouteStill stops={route} drawn label={routeLabel} />
              </div>
            </div>
          ) : null,
      }}
    />
  )
}
