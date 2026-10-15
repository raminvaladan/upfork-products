"use client"

import { memo, useCallback, useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react"
import useEmblaCarousel from "embla-carousel-react"
import { ChevronLeft, ChevronRight, GitCompareArrows, Navigation } from "lucide-react"
import { useReducedMotion } from "motion/react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { Property } from "../types"
import { typeMeta } from "../lib/meta"
import { distanceKm, formatDistance, formatPrice } from "../lib/format"
import { useExplorer } from "../store"
import {
  AgentAvatar,
  HeartButton,
  Location,
  Photo,
  PriceTag,
  Rating,
  SavingsChip,
  Specs,
  StatusBadge,
  TypePill,
  VisitedMark,
} from "../parts"

type GalleryProps = {
  property: Property
  sizes: string
  compact?: boolean
  eager?: boolean
  className?: string
  onOpen?: () => void
}

/** Card photos: swipe or drag, arrows on hover, dots and a counter. Only the first photo loads until you interact. */
export function PropertyGallery({ property, sizes, compact, eager, className, onOpen }: GalleryProps) {
  const reduce = useReducedMotion()
  const [ref, embla] = useEmblaCarousel({ loop: false, duration: reduce ? 10 : 24 })
  const [index, setIndex] = useState(0)
  const [armed, setArmed] = useState(false)
  const arm = () => setArmed(true)

  useEffect(() => {
    if (!embla) return
    const onSelect = () => setIndex(embla.selectedScrollSnap())
    embla.on("select", onSelect).on("pointerDown", arm)
    return () => {
      embla.off("select", onSelect).off("pointerDown", arm)
    }
  }, [embla])

  const go = (e: MouseEvent, dir: -1 | 1) => {
    e.stopPropagation()
    arm()
    if (dir < 0) embla?.scrollPrev()
    else embla?.scrollNext()
  }
  const count = property.photos.length

  return (
    <div
      className={cn("group/gallery relative isolate overflow-hidden bg-muted", className)}
      onPointerEnter={arm}
      onFocus={arm}
      onDoubleClick={(e) => {
        e.stopPropagation()
        onOpen?.()
      }}
    >
      <div ref={ref} className="h-full overflow-hidden">
        <div className="flex h-full touch-pan-y">
          {property.photos.map((photo, i) => (
            <div
              key={photo}
              className="relative h-full min-w-0 flex-[0_0_100%]"
              role="group"
              aria-roledescription="slide"
              aria-label={`Photo ${i + 1} of ${count}`}
            >
              {i === 0 || armed ? (
                <Photo photo={photo} alt={i === 0 ? property.name : ""} sizes={sizes} eager={i === 0 && eager} className="size-full" />
              ) : (
                <span className="block size-full bg-muted" />
              )}
            </div>
          ))}
        </div>
      </div>

      {!compact && (
        <>
          <GalleryArrow side="left" disabled={index === 0} onClick={(e) => go(e, -1)} />
          <GalleryArrow side="right" disabled={index === count - 1} onClick={(e) => go(e, 1)} />
        </>
      )}

      <div
        className={cn("pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2", compact ? "p-1.5" : "p-2.5")}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {!compact && <StatusBadge property={property} />}
          {!compact && <SavingsChip property={property} className="h-6 bg-card/90 px-2 shadow-sm backdrop-blur-md dark:bg-card/90" />}
        </div>
        <div className="pointer-events-auto">
          <HeartButton property={property} className={compact ? "size-7" : undefined} />
        </div>
      </div>

      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/35 to-transparent",
          compact ? "h-9 px-1.5 pb-1.5" : "h-14 px-2.5 pb-2.5",
        )}
      >
        {compact ? <StatusBadge property={property} className="h-5 px-2 text-[10px]" /> : <TypePill type={property.type} />}
        {!compact && (
          <span className="rounded-full bg-black/45 px-2 py-0.5 font-mono text-[11px] text-white tabular-nums backdrop-blur-sm" aria-hidden>
            {index + 1}/{count}
          </span>
        )}
      </div>
      <div
        className={cn("absolute left-1/2 flex -translate-x-1/2 gap-1", compact ? "bottom-2 hidden" : "bottom-3.5")}
        role="tablist"
        aria-label="Photos"
      >
        {property.photos.map((photo, i) => (
          <button
            key={photo}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={`Show photo ${i + 1}`}
            tabIndex={-1}
            onClick={(e) => {
              e.stopPropagation()
              arm()
              embla?.scrollTo(i)
            }}
            className={cn("size-1.5 rounded-full bg-white/60 shadow-sm transition-all", i === index && "w-3 bg-white")}
          />
        ))}
      </div>
    </div>
  )
}

function GalleryArrow({ side, disabled, onClick }: { side: "left" | "right"; disabled: boolean; onClick: (e: MouseEvent) => void }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight
  return (
    <button
      type="button"
      aria-label={side === "left" ? "Previous image" : "Next image"}
      disabled={disabled}
      onClick={onClick}
      onDoubleClick={(e) => e.stopPropagation()}
      className={cn(
        "absolute top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-full bg-card/90 text-foreground shadow-md backdrop-blur-md transition-opacity duration-200 outline-none",
        "opacity-0 group-focus-within/gallery:opacity-100 group-hover/gallery:opacity-100 hover:bg-card focus-visible:ring-2 focus-visible:ring-ring disabled:!opacity-0",
        side === "left" ? "left-2.5" : "right-2.5",
      )}
    >
      <Icon className="size-4" />
    </button>
  )
}

/** A title clamped to two lines that shows the whole of itself in a tooltip only when it was cut. */
function Title({ text, id, className }: { text: string; id: string; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null)
  const [open, setOpen] = useState(false)
  return (
    <Tooltip
      open={open}
      onOpenChange={(o) => setOpen(o && Boolean(ref.current && ref.current.scrollHeight > ref.current.clientHeight + 1))}
    >
      <TooltipTrigger asChild>
        <h3 ref={ref} className={cn("line-clamp-2 min-w-0 font-semibold tracking-tight", className)}>
          {text}
          <VisitedMark id={id} />
        </h3>
      </TooltipTrigger>
      <TooltipContent side="top">{text}</TooltipContent>
    </Tooltip>
  )
}

type ItemProps = {
  property: Property
  index: number
  focused: boolean
  onSelect: (p: Property) => void
  onOpen: (p: Property) => void
  onKeyDown: (e: KeyboardEvent<HTMLElement>, p: Property, index: number) => void
  onHover: (id: string | null) => void
  eager?: boolean
}

function useItemState(id: string) {
  const selected = useExplorer((s) => s.selectedId === id)
  const hovered = useExplorer((s) => s.hoveredId === id && s.hoverSource === "map")
  const compare = useExplorer((s) => (s.filters.showFavourites ? s.compareIds.includes(id) : null))
  return { selected, hovered, compare }
}

function DistanceChip({ property }: { property: Property }) {
  const here = useExplorer((s) => s.userLocation)
  const sorted = useExplorer((s) => s.filters.sortBy === "distance")
  if (!here || !sorted) return null
  return (
    <span className="inline-flex h-6 items-center gap-1 rounded-full bg-muted px-2 font-mono text-xs text-foreground/70 tabular-nums">
      <Navigation className="size-3" aria-hidden />
      {formatDistance(distanceKm(here, property.coordinates))}
    </span>
  )
}

function CompareToggle({ id, on }: { id: string; on: boolean }) {
  const toggle = useExplorer((s) => s.toggleCompare)
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={(e) => {
        e.stopPropagation()
        if (toggle(id) === "full") toast("Compare up to three properties at a time")
      }}
      className={cn(
        "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
        on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted",
      )}
    >
      <GitCompareArrows className="size-3.5" />
      {on ? "Comparing" : "Compare"}
    </button>
  )
}

const itemClass = (selected: boolean, hovered: boolean) =>
  cn(
    "group/card relative cursor-pointer rounded-2xl border bg-card text-card-foreground transition-[transform,box-shadow,border-color] duration-200 outline-none motion-reduce:transition-none",
    "hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card motion-reduce:hover:translate-y-0",
    selected ? "border-primary ring-2 ring-primary dark:border-chart-2 dark:ring-chart-2" : "border-border/70",
    hovered && !selected && "-translate-y-0.5 border-primary/50 shadow-md",
  )

export const PropertyCard = memo(function PropertyCard({
  property,
  index,
  focused,
  onSelect,
  onOpen,
  onKeyDown,
  onHover,
  eager,
}: ItemProps) {
  const { selected, hovered, compare } = useItemState(property.id)
  const open = useCallback(() => onOpen(property), [onOpen, property])
  return (
    <article
      data-index={index}
      data-id={property.id}
      tabIndex={focused ? 0 : -1}
      aria-label={`${property.name}, ${typeMeta[property.type].label}, ${formatPrice(property.price)} per month`}
      aria-current={selected || undefined}
      onClick={() => onSelect(property)}
      onKeyDown={(e) => onKeyDown(e, property, index)}
      onMouseEnter={() => onHover(property.id)}
      onMouseLeave={() => onHover(null)}
      className={cn(itemClass(selected, hovered), "p-1.5")}
    >
      <PropertyGallery
        property={property}
        sizes="(max-width: 767px) 100vw, 440px"
        eager={eager}
        onOpen={open}
        className="aspect-[16/10] rounded-xl"
      />
      <div className="space-y-1.5 px-1.5 pt-2.5 pb-1">
        <div className="flex items-start justify-between gap-3">
          <Title text={property.name} id={property.id} className="text-lg leading-snug" />
          <Rating rating={property.rating} count={property.reviewCount} className="shrink-0 pt-0.5" />
        </div>
        <Location property={property} />
        <Specs property={property} />
        <div className="flex items-end justify-between gap-2 pt-1">
          <PriceTag property={property} />
          <div className="flex items-center gap-2">
            <DistanceChip property={property} />
            {compare !== null && <CompareToggle id={property.id} on={compare} />}
            <AgentAvatar property={property} className="size-7 ring-2 ring-card" />
          </div>
        </div>
      </div>
    </article>
  )
})

export const PropertyRow = memo(function PropertyRow({ property, index, focused, onSelect, onOpen, onKeyDown, onHover, eager }: ItemProps) {
  const { selected, hovered, compare } = useItemState(property.id)
  const open = useCallback(() => onOpen(property), [onOpen, property])
  return (
    <article
      data-index={index}
      data-id={property.id}
      tabIndex={focused ? 0 : -1}
      aria-label={`${property.name}, ${typeMeta[property.type].label}, ${formatPrice(property.price)} per month`}
      aria-current={selected || undefined}
      onClick={() => onSelect(property)}
      onKeyDown={(e) => onKeyDown(e, property, index)}
      onMouseEnter={() => onHover(property.id)}
      onMouseLeave={() => onHover(null)}
      className={cn(itemClass(selected, hovered), "flex gap-3 p-1.5")}
    >
      <PropertyGallery
        property={property}
        sizes="240px"
        compact
        eager={eager}
        onOpen={open}
        className="h-auto min-h-28 w-[120px] shrink-0 self-stretch rounded-xl"
      />
      <div className="min-w-0 flex-1 space-y-1 py-1 pr-1">
        <Title text={property.name} id={property.id} className="text-[15px] leading-snug" />
        <div className="flex items-center gap-2 text-xs">
          <Rating rating={property.rating} count={property.reviewCount} className="text-xs" />
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <span className={cn("size-1.5 rounded-full", typeMeta[property.type].bg)} aria-hidden />
            {typeMeta[property.type].label}
          </span>
        </div>
        <Location property={property} className="text-xs" />
        <Specs property={property} className="gap-x-2.5 text-xs" />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <PriceTag property={property} className="[&>span:first-child]:text-base" />
          <SavingsChip property={property} />
          {compare !== null && <CompareToggle id={property.id} on={compare} />}
        </div>
      </div>
    </article>
  )
})

export function CardSkeleton({ list }: { list?: boolean }) {
  if (list)
    return (
      <div className="flex gap-3 rounded-2xl border border-border/70 p-1.5" aria-hidden>
        <Skeleton className="h-28 w-[120px] rounded-xl" />
        <div className="flex-1 space-y-2 py-1">
          <Skeleton className="h-4 w-4/5" />
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-3 w-2/3" />
          <Skeleton className="h-5 w-1/3" />
        </div>
      </div>
    )
  return (
    <div className="space-y-3 rounded-2xl border border-border/70 p-1.5" aria-hidden>
      <Skeleton className="aspect-[16/10] w-full rounded-xl" />
      <div className="space-y-2 px-1.5 pb-2">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-3.5 w-1/2" />
        <Skeleton className="h-3.5 w-2/3" />
        <Skeleton className="h-6 w-1/3" />
      </div>
    </div>
  )
}
