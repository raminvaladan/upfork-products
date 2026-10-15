"use client"

import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { ChevronLeft, ChevronRight, ChevronUp, ChevronDown, Expand, Images, MapPin, Share2, Shrink, X } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { Property } from "../types"
import { DETAIL_W, INSET, useMapApi, useResults } from "../context"
import { surface, typeMeta } from "../lib/meta"
import { availability, formatArea, formatLongDate, formatPrice, plural } from "../lib/format"
import { urlFor } from "../lib/url"
import { useExplorer, useExplorerStore, type DetailTab } from "../store"
import { HeartButton, Hint, Photo, Rating, StatusBadge, TypePill } from "../parts"
import { AgentCard, AmenitiesGrid, KeyFacts, LocationTab, PriceBlock, ReviewsSection, SimilarCarousel } from "./sections"
import { RequestVisitForm, type VisitRequest } from "./request-visit"

function DetailGallery({ property, tall }: { property: Property; tall: boolean }) {
  const store = useExplorerStore()
  const index = useExplorer((s) => s.detailPhoto)
  const [dir, setDir] = useState(1)
  const count = property.photos.length
  const go = (i: number) => {
    setDir(i > index ? 1 : -1)
    store.getState().set({ detailPhoto: (i + count) % count })
  }
  return (
    <div>
      <div className={cn("group/hero relative overflow-hidden bg-muted", tall ? "aspect-[16/8]" : "aspect-[16/10]")}>
        <AnimatePresence initial={false} custom={dir}>
          <motion.div
            key={index}
            className="absolute inset-0"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.25}
            onDragEnd={(_, info) => {
              if (info.offset.x < -60) go(index + 1)
              else if (info.offset.x > 60) go(index - 1)
            }}
          >
            <button
              type="button"
              className="block size-full cursor-zoom-in outline-none"
              aria-label={`Open photo ${index + 1} full screen`}
              onClick={() => store.getState().set({ lightbox: { id: property.id, index } })}
            >
              <Photo
                photo={property.photos[index]}
                alt={`${property.name}, photo ${index + 1} of ${count}`}
                sizes="460px"
                large
                eager={index === 0}
                className="size-full"
              />
            </button>
          </motion.div>
        </AnimatePresence>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/40 to-transparent" />
        {(["left", "right"] as const).map((side) => (
          <button
            key={side}
            type="button"
            aria-label={side === "left" ? "Previous image" : "Next image"}
            onClick={() => go(index + (side === "left" ? -1 : 1))}
            className={cn(
              "absolute top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-card/90 shadow-md backdrop-blur-md transition-opacity outline-none hover:bg-card focus-visible:ring-2 focus-visible:ring-ring sm:opacity-0 sm:group-hover/hero:opacity-100 sm:focus-visible:opacity-100",
              side === "left" ? "left-3" : "right-3",
            )}
          >
            {side === "left" ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />}
          </button>
        ))}
        <div className="absolute bottom-3 left-3 flex gap-1.5">
          <StatusBadge property={property} long />
          <TypePill type={property.type} />
        </div>
        <div className="absolute right-3 bottom-3 flex items-center gap-2">
          <span className="rounded-full bg-black/50 px-2 py-0.5 font-mono text-xs text-white tabular-nums backdrop-blur-sm">
            {index + 1} / {count}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-2 px-5 pt-3">
        <div className="flex min-w-0 flex-1 gap-1.5" role="tablist" aria-label="Photos">
          {property.photos.map((photo, i) => (
            <button
              key={photo}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Photo ${i + 1}`}
              onClick={() => go(i)}
              className={cn(
                "min-w-0 flex-1 overflow-hidden rounded-lg ring-offset-2 ring-offset-card transition-opacity outline-none focus-visible:ring-2 focus-visible:ring-ring",
                i === index ? "ring-2 ring-primary dark:ring-chart-2" : "opacity-60 hover:opacity-100",
              )}
            >
              <Photo photo={photo} alt="" sizes="96px" className="aspect-[4/3]" />
            </button>
          ))}
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-auto shrink-0 self-stretch rounded-lg px-2.5 text-xs"
          onClick={() => store.getState().set({ allPhotosId: property.id })}
        >
          <Images />
          <span className="hidden sm:inline">Show all photos</span>
          <span className="sm:hidden">All</span>
        </Button>
      </div>
    </div>
  )
}

function TopBar({ property, mobile, scrolled }: { property: Property; mobile: boolean; scrolled: boolean }) {
  const store = useExplorerStore()
  const results = useResults()
  const api = useMapApi()
  const expanded = useExplorer((s) => s.detailExpanded)
  const canExpand = useExplorer((s) => s.layout === "desktop" || s.layout === "wide")
  const list = results.some((r) => r.id === property.id) ? results : store.getState().properties
  const i = list.findIndex((r) => r.id === property.id)
  const step = (d: number) => {
    const next = list[(i + d + list.length) % list.length]
    if (!next) return
    store.getState().openDetail(next.id)
    if (!mobile) api.flyToProperty(next.id)
  }
  const share = async () => {
    const s = store.getState()
    const url = new URL(urlFor({ ...s, detailId: property.id }), window.location.href).toString()
    try {
      await navigator.clipboard.writeText(url)
      toast.success("Link copied", { description: "Anyone with the link opens this property." })
    } catch {
      toast("Copy this link", { description: url })
    }
  }
  const btn = "rl-hit relative size-9 rounded-full bg-card/90 shadow-sm backdrop-blur-md hover:bg-card"
  return (
    // A zero-height sticky row: the buttons float over the photo, then over the content as it scrolls.
    <div className="pointer-events-none sticky top-0 z-10 h-0">
      <div
        className={cn(
          "flex items-center justify-between gap-2 p-3 pt-[max(0.75rem,env(safe-area-inset-top))] transition-[background-color,border-color,box-shadow] duration-200",
          scrolled ? "pointer-events-auto border-b border-border/60 bg-card/95 shadow-sm backdrop-blur-xl" : "border-b border-transparent",
        )}
      >
        <div className="pointer-events-auto flex gap-1.5">
          {mobile ? (
            <Button variant="ghost" size="icon" className={btn} aria-label="Back to the map" onClick={() => store.getState().closeDetail()}>
              <ChevronLeft />
            </Button>
          ) : (
            <>
              <Hint label="Previous property" keys={["K"]}>
                <Button variant="ghost" size="icon" className={btn} aria-label="Previous property" onClick={() => step(-1)}>
                  <ChevronUp />
                </Button>
              </Hint>
              <Hint label="Next property" keys={["J"]}>
                <Button variant="ghost" size="icon" className={btn} aria-label="Next property" onClick={() => step(1)}>
                  <ChevronDown />
                </Button>
              </Hint>
            </>
          )}
        </div>
        {scrolled && <p className="min-w-0 flex-1 truncate text-center text-sm font-semibold">{property.name}</p>}
        <div className="pointer-events-auto flex gap-1.5">
          <Hint label="Share (copy link)">
            <Button variant="ghost" size="icon" className={btn} aria-label="Share: copy link" onClick={share}>
              <Share2 />
            </Button>
          </Hint>
          <HeartButton property={property} className="size-9" />
          {canExpand && (
            <Hint label={expanded ? "Back to the side panel" : "Open full listing"}>
              <Button
                variant="ghost"
                size="icon"
                className={btn}
                aria-label={expanded ? "Back to the side panel" : "Open full listing"}
                aria-pressed={expanded}
                onClick={() => store.getState().set({ detailExpanded: !expanded })}
              >
                {expanded ? <Shrink /> : <Expand />}
              </Button>
            </Hint>
          )}
          {!mobile && (
            <Hint label="Close" keys={["Esc"]}>
              <Button
                variant="ghost"
                size="icon"
                className={btn}
                aria-label="Close property details"
                onClick={() => store.getState().closeDetail()}
              >
                <X />
              </Button>
            </Hint>
          )}
        </div>
      </div>
    </div>
  )
}

function DetailSkeleton() {
  return (
    <div aria-hidden>
      <Skeleton className="aspect-[16/10] w-full rounded-none" />
      <div className="space-y-4 p-5">
        <Skeleton className="h-6 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-28 w-full rounded-2xl" />
        <div className="grid grid-cols-3 gap-2">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-16 rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  )
}

function StickyActionBar({ property }: { property: Property }) {
  const set = useExplorer((s) => s.set)
  return (
    <div className="flex shrink-0 items-center gap-3 border-t border-border/60 bg-card/95 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl">
      <div className="min-w-0 flex-1">
        <p className="font-mono text-lg leading-tight font-semibold tabular-nums">
          {formatPrice(property.price)}
          <span className="font-sans text-sm font-normal text-muted-foreground"> / month</span>
        </p>
        <p className="truncate text-xs text-muted-foreground">{availability(property)}</p>
      </div>
      <HeartButton property={property} variant="outline" className="size-11 shrink-0" />
      <Button
        className="h-11 rounded-full px-5"
        onClick={() => {
          set({ visitOpen: true })
          requestAnimationFrame(() => {
            document.getElementById("rl-visit")?.scrollIntoView({ behavior: "smooth", block: "start" })
            setTimeout(() => document.getElementById("rl-name")?.focus({ preventScroll: true }), 400)
          })
        }}
      >
        Request a Visit
      </Button>
    </div>
  )
}

function DetailBody({ property, onRequestVisit }: { property: Property; onRequestVisit?: (r: VisitRequest) => Promise<void> | void }) {
  const store = useExplorerStore()
  const api = useMapApi()
  const unit = useExplorer((s) => s.unit)
  const tab = useExplorer((s) => s.detailTab)
  const expanded = useExplorer((s) => s.detailExpanded)
  const tabsRef = useRef<HTMLDivElement>(null)
  const meta = typeMeta[property.type]
  const chips = [
    meta.label,
    property.bedrooms ? `${property.bedrooms} BHK` : null,
    plural(property.bathrooms, "bath"),
    formatArea(property.sqft, unit),
  ].filter(Boolean)
  return (
    <div className={cn("space-y-5 p-5", expanded && "mx-auto max-w-3xl")}>
      <header className="space-y-2">
        <h2 id="rl-detail-title" className="text-2xl leading-tight font-semibold tracking-tight text-balance">
          {property.name}
        </h2>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <button
            type="button"
            onClick={() => api.flyToProperty(property.id)}
            className="inline-flex items-center gap-1 rounded-md text-sm text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
            title="Show on the map"
          >
            <MapPin className="size-3.5" aria-hidden />
            {property.neighbourhood}, {property.city}, {property.country}
          </button>
          <Rating
            rating={property.rating}
            count={property.reviewCount}
            onClick={() => {
              store.getState().set({ detailTab: "reviews" })
              tabsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
            }}
          />
        </div>
        <ul className="flex flex-wrap gap-1.5 pt-1" aria-label="Summary">
          {chips.map((c) => (
            <li key={c} className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
              {c}
            </li>
          ))}
        </ul>
      </header>

      <PriceBlock property={property} />
      <KeyFacts property={property} />

      <div ref={tabsRef} className="scroll-mt-4">
        <Tabs value={tab} onValueChange={(v) => store.getState().set({ detailTab: v as DetailTab })}>
          <TabsList className="grid h-10 w-full grid-cols-4 rounded-xl">
            <TabsTrigger value="overview" className="rounded-lg">
              Overview
            </TabsTrigger>
            <TabsTrigger value="location" className="rounded-lg">
              Location
            </TabsTrigger>
            <TabsTrigger value="reviews" className="rounded-lg">
              Reviews
            </TabsTrigger>
            <TabsTrigger value="similar" className="rounded-lg">
              Similar
            </TabsTrigger>
          </TabsList>
          <TabsContent value="overview" className="space-y-5 pt-4">
            <section>
              <h3 className="mb-2 text-sm font-semibold">About this property</h3>
              <p className="text-sm leading-relaxed text-pretty text-muted-foreground">{property.description}</p>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
                <dt className="text-muted-foreground">Built</dt>
                <dd className="font-mono tabular-nums">{property.yearBuilt}</dd>
                <dt className="text-muted-foreground">{property.type === "villa" ? "Floors" : "Floor"}</dt>
                <dd>
                  {property.floor === 0
                    ? "Whole house"
                    : `${property.floor}${["th", "st", "nd", "rd"][property.floor % 10 > 3 || [11, 12, 13].includes(property.floor % 100) ? 0 : property.floor % 10]}`}
                </dd>
                <dt className="text-muted-foreground">Listed</dt>
                <dd>{formatLongDate(property.listedAt)}</dd>
              </dl>
            </section>
            <section>
              <h3 className="mb-2 text-sm font-semibold">Amenities</h3>
              <AmenitiesGrid property={property} />
            </section>
            <section>
              <h3 className="mb-2 text-sm font-semibold">Tags</h3>
              <ul className="flex flex-wrap gap-1.5">
                {property.tags.map((t) => (
                  <li key={t} className="rounded-full border border-border px-2.5 py-1 text-xs">
                    {t}
                  </li>
                ))}
              </ul>
            </section>
          </TabsContent>
          <TabsContent value="location" className="pt-4">
            <LocationTab property={property} />
          </TabsContent>
          <TabsContent value="reviews" className="pt-4">
            <ReviewsSection property={property} />
          </TabsContent>
          <TabsContent value="similar" className="pt-4">
            <SimilarCarousel property={property} />
          </TabsContent>
        </Tabs>
      </div>

      <AgentCard property={property} />
      <RequestVisitForm key={property.id} property={property} onSubmit={onRequestVisit} />
    </div>
  )
}

/** The property detail: a floating right panel (full screen on phones), or a full-height listing when expanded. */
export function PropertyDetailPanel({ onRequestVisit }: { onRequestVisit?: (r: VisitRequest) => Promise<void> | void }) {
  const property = useExplorer((s) => (s.detailId ? s.byId.get(s.detailId) : undefined))
  const layout = useExplorer((s) => s.layout)
  const expanded = useExplorer((s) => s.detailExpanded && (s.layout === "desktop" || s.layout === "wide"))
  const close = useExplorer((s) => s.closeDetail)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [readyId, setReadyId] = useState<string | null>(null)
  const [scrolled, setScrolled] = useState(false)
  const mobile = layout === "mobile"

  // A short loading state per property, where a real app would fetch the full listing.
  useEffect(() => {
    if (!property) return
    scrollRef.current?.scrollTo({ top: 0 })
    const t = window.setTimeout(() => setReadyId(property.id), 220)
    return () => window.clearTimeout(t)
  }, [property])

  const style = mobile
    ? { inset: 0 }
    : expanded
      ? { top: INSET, bottom: INSET, left: INSET, right: INSET }
      : layout === "tablet"
        ? // Beside the narrowed list panel, never over it.
          { top: INSET, bottom: INSET, right: INSET, left: `max(${INSET + 320 + INSET}px, calc(100% - ${INSET + 540}px))` }
        : { top: INSET, bottom: INSET, right: INSET, width: DETAIL_W }

  return (
    <AnimatePresence>
      {property && (
        <motion.div
          key="detail"
          role="dialog"
          aria-labelledby="rl-detail-title"
          initial={mobile ? { y: "100%" } : { opacity: 0, x: 32 }}
          animate={mobile ? { y: 0 } : { opacity: 1, x: 0 }}
          exit={mobile ? { y: "100%" } : { opacity: 0, x: 32 }}
          transition={{ type: "spring", stiffness: 340, damping: 34 }}
          onKeyDown={(e) => {
            if (e.key === "Escape" && !e.defaultPrevented) {
              e.stopPropagation()
              close()
            }
          }}
          className={cn(surface, "absolute z-40 flex flex-col overflow-hidden", mobile && "z-50 rounded-none border-0 bg-card")}
          style={style}
        >
          <div
            ref={scrollRef}
            onScroll={(e) => setScrolled(e.currentTarget.scrollTop > 220)}
            className="rl-scroll relative min-h-0 flex-1 overflow-y-auto"
          >
            <TopBar property={property} mobile={mobile} scrolled={scrolled} />
            {readyId !== property.id ? (
              <DetailSkeleton />
            ) : (
              <>
                <DetailGallery property={property} tall={expanded} />
                <DetailBody property={property} onRequestVisit={onRequestVisit} />
              </>
            )}
          </div>
          <StickyActionBar property={property} />
        </motion.div>
      )}
    </AnimatePresence>
  )
}
