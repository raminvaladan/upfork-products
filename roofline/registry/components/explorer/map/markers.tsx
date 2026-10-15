"use client"

import { motion } from "motion/react"
import { cn } from "@/lib/utils"
import type { LngLat, Property, PropertyType } from "../types"
import { propertyTypes, statusMeta, typeMeta } from "../lib/meta"
import { formatPriceCompact, markerLabel, plural } from "../lib/format"
import { useExplorer } from "../store"
import { Photo, Rating, StatusBadge } from "../parts"
import { MapMarker, useMap } from "./map"

export type TypeCounts = Record<PropertyType, number>
export type Offset = { x: number; y: number }
type Placement = "top" | "bottom"

const pop = (from?: Offset) => ({
  initial: from ? { x: from.x, y: from.y, scale: 0.5, opacity: 0 } : { scale: 0.6, opacity: 0 },
  animate: { x: 0, y: 0, scale: 1, opacity: 1 },
  transition: { type: "spring" as const, stiffness: 420, damping: 32, mass: 0.7 },
})

function AvailabilityDot({ className }: { className?: string }) {
  return <span className={cn("absolute size-2.5 rounded-full border-2 border-white bg-emerald-400", className)} aria-hidden />
}

/** The marker's face: a 32px circle below zoom 11, a price pill from zoom 11. */
export function PointFace({
  property,
  pill,
  selected,
  hovered,
  visited,
}: {
  property: Property
  pill: boolean
  selected: boolean
  hovered: boolean
  visited: boolean
}) {
  const meta = typeMeta[property.type]
  const Icon = meta.icon
  const available = property.status === "available"
  if (!pill)
    return (
      <span
        className={cn(
          "relative block transition-transform duration-200 motion-reduce:transition-none",
          hovered ? "scale-[1.15]" : selected && "scale-110",
        )}
      >
        <span
          className={cn(
            "relative flex size-8 items-center justify-center rounded-full border-2 border-white text-white shadow-lg",
            meta.bg,
            selected && "rl-pulse",
          )}
        >
          <Icon className="size-4" strokeWidth={2.25} />
        </span>
        {available && <AvailabilityDot className="-top-0.5 -right-0.5" />}
      </span>
    )
  return (
    <span
      className={cn(
        "relative block transition-transform duration-200 motion-reduce:transition-none",
        (hovered || selected) && "scale-[1.08]",
      )}
    >
      <span
        className={cn(
          "relative flex h-8 items-center gap-1.5 rounded-full border pr-2.5 pl-1 text-[13px] font-semibold whitespace-nowrap shadow-md transition-colors",
          selected
            ? "rl-pulse border-primary bg-primary text-primary-foreground"
            : visited
              ? "border-border bg-muted text-foreground/65"
              : "border-border/70 bg-card text-card-foreground",
          hovered && !selected && "border-foreground/30 shadow-lg",
        )}
      >
        <span
          className={cn("flex size-6 items-center justify-center rounded-full", selected ? "bg-white" : "bg-muted dark:bg-background/60")}
        >
          <Icon className={cn("size-3.5", meta.text, visited && !selected && "opacity-70")} strokeWidth={2.25} />
        </span>
        <span className="font-mono tracking-tight tabular-nums">{formatPriceCompact(property.price)}</span>
      </span>
      {available && <AvailabilityDot className="-top-1 -right-1" />}
    </span>
  )
}

export function MarkerPreview({ property, placement }: { property: Property; placement: Placement }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: placement === "top" ? 6 : -6, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.16 }}
      className={cn(
        "pointer-events-none absolute left-1/2 z-10 w-60 -translate-x-1/2 overflow-hidden rounded-2xl border border-border/60 bg-popover text-left text-popover-foreground shadow-2xl",
        placement === "top" ? "bottom-full mb-3" : "top-full mt-3",
      )}
      role="tooltip"
    >
      <div className="relative">
        <Photo photo={property.photos[0]} alt="" sizes="240px" className="aspect-[16/10]" eager />
        <StatusBadge property={property} className="absolute top-2 left-2" />
      </div>
      <div className="space-y-1 p-3">
        <p className="line-clamp-1 text-sm font-semibold">{property.name}</p>
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-sm font-semibold tabular-nums">
            {formatPriceCompact(property.price)}
            <span className="font-sans text-xs font-normal text-muted-foreground"> /mo</span>
          </p>
          <Rating rating={property.rating} count={property.reviewCount} className="text-xs" />
        </div>
      </div>
    </motion.div>
  )
}

type PointMarkerProps = {
  property: Property
  pill: boolean
  from?: Offset
  onActivate: (id: string) => void
  onHover: (id: string | null) => void
}

export function PointMarker({ property, pill, from, onActivate, onHover }: PointMarkerProps) {
  const map = useMap()
  const id = property.id
  const selected = useExplorer((s) => s.selectedId === id)
  const hovered = useExplorer((s) => s.hoveredId === id)
  const preview = useExplorer((s) => s.hoveredId === id && s.hoverSource === "map" && s.layout !== "mobile")
  const visited = useExplorer((s) => s.visited.includes(id))
  const placement: Placement = preview && map.project(property.coordinates).y < 250 ? "bottom" : "top"
  const label = markerLabel(property, typeMeta[property.type].label, statusMeta[property.status].label, pill)
  return (
    <MapMarker lngLat={property.coordinates} zIndex={hovered ? 40 : selected ? 30 : visited ? 1 : 2}>
      <div className="relative" onMouseEnter={() => onHover(id)} onMouseLeave={() => onHover(null)}>
        <motion.button
          type="button"
          {...pop(from)}
          aria-label={label}
          aria-pressed={selected}
          onClick={(e) => {
            e.stopPropagation()
            onActivate(id)
          }}
          onFocus={() => onHover(id)}
          onBlur={() => onHover(null)}
          className="block cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <span aria-hidden>
            <PointFace property={property} pill={pill} selected={selected} hovered={hovered} visited={visited} />
          </span>
        </motion.button>
        {preview && <MarkerPreview property={property} placement={placement} />}
      </div>
    </MapMarker>
  )
}

/** The type breakdown as a ring of four coloured arcs around the cluster. */
function BreakdownRing({ counts, size }: { counts: TypeCounts; size: number }) {
  const total = propertyTypes.reduce((n, t) => n + counts[t], 0)
  const r = size / 2 + 5
  const c = 2 * Math.PI * r
  const gap = 3
  const starts = propertyTypes.map((_, i) => propertyTypes.slice(0, i).reduce((n, t) => n + (counts[t] / total) * c, 0))
  return (
    <svg
      className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-90 overflow-visible"
      width={r * 2 + 8}
      height={r * 2 + 8}
      viewBox={`${-r - 4} ${-r - 4} ${r * 2 + 8} ${r * 2 + 8}`}
      aria-hidden
    >
      {propertyTypes.map((t, i) => {
        if (!counts[t]) return null
        const len = (counts[t] / total) * c
        return (
          <circle
            key={t}
            r={r}
            fill="none"
            strokeWidth={5}
            strokeLinecap="round"
            className={cn("stroke-current", typeMeta[t].text)}
            strokeDasharray={`${Math.max(len - gap, 1)} ${c}`}
            strokeDashoffset={-starts[i]}
          />
        )
      })}
    </svg>
  )
}

export function breakdownText(counts: TypeCounts) {
  return propertyTypes
    .filter((t) => counts[t])
    .map((t) => (t === "commercial" ? `${counts[t]} commercial` : plural(counts[t], typeMeta[t].label.toLowerCase())))
    .join(", ")
}

type ClusterMarkerProps = {
  lngLat: LngLat
  count: number
  counts: TypeCounts
  from?: Offset
  /** All its listings share one address: it fans out instead of zooming. */
  stacked: boolean
  minPrice: number
  pill: boolean
  /** Its listings, so hovering one in the list highlights the cluster that holds it. */
  leaves: string[]
  hovered: boolean
  onHover: (on: boolean) => void
  onActivate: () => void
}

export function ClusterMarker({
  lngLat,
  count,
  counts,
  from,
  stacked,
  minPrice,
  pill,
  leaves,
  hovered,
  onHover,
  onActivate,
}: ClusterMarkerProps) {
  const highlighted = useExplorer((s) => s.hoveredId !== null && leaves.includes(s.hoveredId))
  const size = Math.round(34 + Math.min(count, 30) * 0.9)
  const ring = Math.round(5 + Math.min(count, 30) * 0.45)
  const label = stacked
    ? `${count} listings at one address from ${formatPriceCompact(minPrice)} a month: ${breakdownText(counts)}. Show them`
    : `${count} properties: ${breakdownText(counts)}. Zoom in`
  return (
    <MapMarker lngLat={lngLat} zIndex={hovered || highlighted ? 35 : 3}>
      <div className="relative" onMouseEnter={() => onHover(true)} onMouseLeave={() => onHover(false)}>
        <motion.button
          type="button"
          {...pop(from)}
          aria-label={label}
          onClick={(e) => {
            e.stopPropagation()
            onActivate()
          }}
          onFocus={() => onHover(true)}
          onBlur={() => onHover(false)}
          className="relative block cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <span aria-hidden>
            {stacked && pill ? (
              <span
                className={cn(
                  "relative flex h-8 items-center gap-1.5 rounded-full border border-border/70 bg-card pr-2.5 pl-1 text-[13px] font-semibold text-card-foreground shadow-md transition-transform duration-200",
                  (hovered || highlighted) && "scale-[1.08] shadow-lg",
                )}
              >
                <span
                  className="absolute inset-x-2 -bottom-1 -z-10 h-full rounded-full border border-border/60 bg-card shadow-sm"
                  aria-hidden
                />
                <span className="flex size-6 items-center justify-center rounded-full bg-primary font-mono text-xs text-primary-foreground tabular-nums">
                  {count}
                </span>
                <span className="font-mono tracking-tight tabular-nums">{formatPriceCompact(minPrice)}+</span>
              </span>
            ) : (
              <span
                className={cn(
                  "relative block transition-transform duration-200 motion-reduce:transition-none",
                  (hovered || highlighted) && "scale-110",
                )}
              >
                <span className="absolute rounded-full bg-primary/20 dark:bg-chart-2/25" style={{ inset: -ring }} aria-hidden />
                {(hovered || highlighted) && <BreakdownRing counts={counts} size={size + ring * 2} />}
                <span
                  className="relative flex items-center justify-center rounded-full border-2 border-white bg-primary font-mono text-sm font-semibold text-primary-foreground tabular-nums shadow-lg dark:border-chart-2/60"
                  style={{ width: size, height: size }}
                >
                  {count}
                </span>
              </span>
            )}
          </span>
        </motion.button>
        {hovered && (
          <div
            className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-4 -translate-x-1/2 rounded-xl border border-border/60 bg-popover px-3 py-2 text-xs whitespace-nowrap text-popover-foreground shadow-xl"
            role="tooltip"
          >
            <p className="mb-1.5 font-semibold">{stacked ? `${count} listings, same address` : plural(count, "property", "properties")}</p>
            <div className="mb-1.5 flex h-1.5 w-40 gap-0.5 overflow-hidden rounded-full">
              {propertyTypes.map((t) => (counts[t] ? <span key={t} className={typeMeta[t].bg} style={{ flex: counts[t] }} /> : null))}
            </div>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-muted-foreground">
              {propertyTypes.map((t) =>
                counts[t] ? (
                  <li key={t} className="flex items-center gap-1.5">
                    <span className={cn("size-2 shrink-0 rounded-full", typeMeta[t].bg)} />
                    {typeMeta[t].label} <span className="ml-auto font-mono text-foreground tabular-nums">{counts[t]}</span>
                  </li>
                ) : null,
              )}
            </ul>
          </div>
        )}
      </div>
    </MapMarker>
  )
}

/** Listings at identical coordinates, fanned out around their address with leader lines. */
export function SpiderMarker({
  lngLat,
  properties,
  pill,
  onActivate,
  onHover,
}: {
  lngLat: LngLat
  properties: Property[]
  pill: boolean
  onActivate: (id: string) => void
  onHover: (id: string | null) => void
}) {
  const radius = pill ? 52 + properties.length * 6 : 34 + properties.length * 4
  const points = properties.map((p, i) => {
    const angle = properties.length === 2 ? (i === 0 ? Math.PI : 0) : -Math.PI / 2 + (i / properties.length) * Math.PI * 2
    return { p, x: Math.cos(angle) * radius, y: Math.sin(angle) * radius }
  })
  return (
    <MapMarker lngLat={lngLat} zIndex={45}>
      <div className="relative size-0">
        <svg className="pointer-events-none absolute -top-40 -left-40 overflow-visible" width={320} height={320} aria-hidden>
          {points.map(({ p, x, y }) => (
            <motion.line
              key={p.id}
              x1={160}
              y1={160}
              initial={{ x2: 160, y2: 160 }}
              animate={{ x2: 160 + x, y2: 160 + y }}
              className="stroke-foreground/40"
              strokeWidth={1.5}
              strokeDasharray="3 3"
            />
          ))}
          <circle cx={160} cy={160} r={4} className="fill-foreground/60" />
        </svg>
        {points.map(({ p, x, y }) => (
          <SpiderLeaf key={p.id} property={p} x={x} y={y} pill={pill} onActivate={onActivate} onHover={onHover} />
        ))}
      </div>
    </MapMarker>
  )
}

function SpiderLeaf({
  property,
  x,
  y,
  pill,
  onActivate,
  onHover,
}: {
  property: Property
  x: number
  y: number
  pill: boolean
  onActivate: (id: string) => void
  onHover: (id: string | null) => void
}) {
  const selected = useExplorer((s) => s.selectedId === property.id)
  const hovered = useExplorer((s) => s.hoveredId === property.id)
  const visited = useExplorer((s) => s.visited.includes(property.id))
  return (
    <motion.button
      type="button"
      initial={{ x: 0, y: 0, opacity: 0, scale: 0.5 }}
      animate={{ x, y, opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 28 }}
      aria-label={markerLabel(property, typeMeta[property.type].label, statusMeta[property.status].label, pill)}
      onClick={(e) => {
        e.stopPropagation()
        onActivate(property.id)
      }}
      onMouseEnter={() => onHover(property.id)}
      onMouseLeave={() => onHover(null)}
      onFocus={() => onHover(property.id)}
      onBlur={() => onHover(null)}
      className="absolute top-0 left-0 -translate-x-1/2 -translate-y-1/2 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
      style={{ zIndex: hovered ? 3 : selected ? 2 : 1 }}
    >
      <span aria-hidden>
        <PointFace property={property} pill={pill} selected={selected} hovered={hovered} visited={visited} />
      </span>
    </motion.button>
  )
}

export function UserLocation({ lngLat }: { lngLat: LngLat }) {
  return (
    <MapMarker lngLat={lngLat} zIndex={20}>
      <span className="relative block size-4" role="img" aria-label="Your location">
        <span className="rl-halo absolute inset-0 rounded-full bg-primary/50 dark:bg-chart-2/50" />
        <span className="relative block size-4 rounded-full border-[3px] border-white bg-primary shadow-md dark:bg-chart-2" />
      </span>
    </MapMarker>
  )
}
