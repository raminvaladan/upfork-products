"use client"

import { useMemo, useState } from "react"
import {
  Bath,
  BadgeCheck,
  BedDouble,
  Car,
  Clock,
  Footprints,
  Mail,
  MessageSquare,
  Phone,
  Ruler,
  School,
  ShoppingBasket,
  Sofa,
  Star,
  TrainFront,
  TreePine,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import type { NearbyCategory, Property } from "../types"
import { useMapApi } from "../context"
import { amenities, amenityMeta, furnishingLabel, typeMeta } from "../lib/meta"
import {
  formatArea,
  formatDay,
  formatLongDate,
  formatNumber,
  formatPrice,
  formatPriceCompact,
  formatResponse,
  monthLabel,
  plural,
  savings,
} from "../lib/format"
import { agentPhoto, reviewerPhoto } from "../lib/photos"
import { useExplorer, useExplorerStore } from "../store"
import { Person, Photo, Rating, SavingsChip } from "../parts"
import { basemaps } from "../map/basemaps"
import { MapMarker, MapView, useDocumentTheme } from "../map/map"

function Sparkline({ values }: { values: number[] }) {
  const w = 132
  const h = 44
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, 4 + (1 - (v - min) / span) * (h - 8)] as const)
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ")
  const first = values[0]
  const last = values[values.length - 1]
  const change = Math.round(((last - first) / first) * 100)
  const Trend = change <= 0 ? TrendingDown : TrendingUp
  return (
    <figure className="shrink-0 text-right">
      <svg
        width={w}
        height={h}
        viewBox={`0 0 ${w} ${h}`}
        className="overflow-visible"
        role="img"
        aria-label={`Rent over the last six months: ${values.map(formatPriceCompact).join(", ")}`}
      >
        <defs>
          <linearGradient id="rl-spark" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--chart-2)" stopOpacity={0.35} />
            <stop offset="100%" stopColor="var(--chart-2)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <path d={`${line} L${w},${h} L0,${h} Z`} fill="url(#rl-spark)" />
        <path d={line} fill="none" stroke="var(--chart-3)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        <circle
          cx={pts[pts.length - 1][0]}
          cy={pts[pts.length - 1][1]}
          r={3.5}
          fill="var(--chart-4)"
          stroke="var(--card)"
          strokeWidth={2}
        />
      </svg>
      <figcaption className="mt-1 flex items-center justify-end gap-1 text-xs text-muted-foreground">
        <Trend className="size-3.5" aria-hidden />
        {change === 0 ? "Steady" : `${change > 0 ? "+" : "−"}${Math.abs(change)}%`} since {monthLabel(-5)}
      </figcaption>
    </figure>
  )
}

export function PriceBlock({ property }: { property: Property }) {
  const moveIn = property.price + property.deposit + property.fees
  return (
    <section aria-label="Price" className="rounded-2xl border border-border/70 p-4">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="font-mono text-[28px] leading-none font-semibold tracking-tight tabular-nums">
              {formatPrice(property.price)}
            </span>
            {property.originalPrice && property.originalPrice > property.price && (
              <s className="font-mono text-sm text-muted-foreground tabular-nums">{formatPrice(property.originalPrice)}</s>
            )}
            <SavingsChip property={property} />
          </p>
          <p className="mt-1.5 text-sm text-muted-foreground">per month</p>
        </div>
        <Sparkline values={property.priceHistory} />
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs text-muted-foreground">Deposit</dt>
          <dd className="font-mono font-medium tabular-nums">{formatPrice(property.deposit)}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Available from</dt>
          <dd className="font-medium">{property.status === "available" ? "Now" : formatDay(property.availableFrom)}</dd>
        </div>
      </dl>
      <details className="group mt-3 rounded-xl bg-muted/60 px-3 py-2 text-sm">
        <summary className="flex cursor-pointer list-none items-center justify-between rounded outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span className="font-medium">Move-in cost</span>
          <span className="font-mono font-semibold tabular-nums">{formatPrice(moveIn)}</span>
        </summary>
        <dl className="mt-2 space-y-1 border-t border-border/60 pt-2 text-foreground/65">
          {[
            ["First month", property.price],
            ["Deposit", property.deposit],
            ["Agency and admin fees", property.fees],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between">
              <dt>{label}</dt>
              <dd className="font-mono text-foreground tabular-nums">{formatPrice(value as number)}</dd>
            </div>
          ))}
        </dl>
      </details>
      {savings(property) && (
        <p className="sr-only">
          Was {formatPrice(property.originalPrice!)}, now {formatPrice(property.price)}
        </p>
      )}
    </section>
  )
}

export function KeyFacts({ property }: { property: Property }) {
  const unit = useExplorer((s) => s.unit)
  const set = useExplorer((s) => s.set)
  const meta = typeMeta[property.type]
  const facts: { icon: LucideIcon; label: string; value: React.ReactNode; extra?: React.ReactNode }[] = [
    { icon: BedDouble, label: "Bedrooms", value: property.bedrooms ? property.bedrooms : "Open plan" },
    { icon: Bath, label: "Bathrooms", value: property.bathrooms },
    {
      icon: Ruler,
      label: "Area",
      value: formatArea(property.sqft, unit),
      extra: (
        <button
          type="button"
          onClick={() => set({ unit: unit === "sqft" ? "m2" : "sqft" })}
          className="rounded-md border border-border px-1.5 text-[10px] font-medium text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={`Show area in ${unit === "sqft" ? "m² (square metres)" : "sq ft (square feet)"}`}
        >
          {unit === "sqft" ? "m²" : "sq ft"}
        </button>
      ),
    },
    { icon: meta.icon, label: "Type", value: meta.label },
    { icon: Sofa, label: "Furnishing", value: furnishingLabel[property.furnishing] },
    { icon: Car, label: "Parking", value: property.parking ? "Included" : "None" },
  ]
  return (
    <section aria-label="Key facts" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {facts.map(({ icon: Icon, label, value, extra }) => (
        <div key={label} className="rounded-2xl bg-muted/60 p-3">
          <div className="flex items-center justify-between gap-1 text-xs text-foreground/65">
            <span className="flex items-center gap-1.5">
              <Icon className="size-3.5" aria-hidden />
              {label}
            </span>
            {extra}
          </div>
          <p className="mt-1 truncate text-sm font-semibold tabular-nums">{value}</p>
        </div>
      ))}
    </section>
  )
}

export function AmenitiesGrid({ property }: { property: Property }) {
  return (
    <ul className="grid grid-cols-2 gap-2">
      {amenities.map((a) => {
        const has = property.amenities.includes(a)
        const { icon: Icon, label } = amenityMeta[a]
        return (
          <li
            key={a}
            className={cn(
              "flex items-center gap-2.5 rounded-xl border px-3 py-2.5 text-sm",
              has ? "border-border" : "border-dashed border-border/70 text-muted-foreground",
            )}
          >
            <Icon className={cn("size-4 shrink-0", has ? "text-foreground" : "opacity-50")} aria-hidden />
            <span className={cn(!has && "line-through decoration-muted-foreground/60")}>{label}</span>
            <span className="sr-only">{has ? "(included)" : "(not available)"}</span>
          </li>
        )
      })}
    </ul>
  )
}

const nearbyMeta: Record<NearbyCategory, { label: string; icon: LucideIcon }> = {
  transit: { label: "Transit", icon: TrainFront },
  school: { label: "Schools", icon: School },
  grocery: { label: "Groceries", icon: ShoppingBasket },
  park: { label: "Parks", icon: TreePine },
}

function MiniMap({ property }: { property: Property }) {
  const theme = useDocumentTheme()
  const style = basemaps().default.url[theme]
  const Icon = typeMeta[property.type].icon
  return (
    <div className="relative h-52 overflow-hidden rounded-2xl border border-border/70 bg-muted">
      <MapView
        mapStyle={style}
        options={{ center: property.coordinates, zoom: 14.2, attributionControl: false, dragRotate: false, cooperativeGestures: false }}
        className="absolute inset-0"
      >
        {property.nearby.map((n) => {
          const NIcon = nearbyMeta[n.category].icon
          return (
            <MapMarker key={n.name} lngLat={n.coordinates}>
              <span
                className="flex size-6 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-sm"
                title={`${n.name}, ${n.minutes} min walk`}
              >
                <NIcon className="size-3.5" />
              </span>
            </MapMarker>
          )
        })}
        <MapMarker lngLat={property.coordinates} zIndex={5}>
          <span
            className={cn(
              "flex size-8 items-center justify-center rounded-full border-2 border-white text-white shadow-lg",
              typeMeta[property.type].bg,
            )}
            role="img"
            aria-label={property.name}
          >
            <Icon className="size-4" />
          </span>
        </MapMarker>
      </MapView>
    </div>
  )
}

export function LocationTab({ property }: { property: Property }) {
  const api = useMapApi()
  const groups = (Object.keys(nearbyMeta) as NearbyCategory[])
    .map((c) => ({ c, places: property.nearby.filter((n) => n.category === c) }))
    .filter((g) => g.places.length)
  return (
    <div className="space-y-4">
      <MiniMap property={property} />
      <div className="flex items-center justify-between gap-3 text-sm">
        <p className="text-muted-foreground">
          {property.neighbourhood}, {property.city}, {property.country}
        </p>
        <Button size="sm" variant="outline" className="shrink-0 rounded-full" onClick={() => api.flyToProperty(property.id)}>
          Show on map
        </Button>
      </div>
      <div className="space-y-3">
        <h4 className="text-sm font-semibold">Nearby</h4>
        {groups.map(({ c, places }) => {
          const { icon: Icon, label } = nearbyMeta[c]
          return (
            <div key={c}>
              <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                <Icon className="size-3.5" aria-hidden />
                {label}
              </p>
              <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
                {places.map((n) => (
                  <li key={n.name} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                    <span className="truncate">{n.name}</span>
                    <span className="flex shrink-0 items-center gap-1 font-mono text-xs text-muted-foreground tabular-nums">
                      <Footprints className="size-3.5" aria-hidden />
                      {n.minutes} min
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
        <p className="text-xs text-muted-foreground">Walking times are estimates.</p>
      </div>
    </div>
  )
}

export function ReviewsSection({ property }: { property: Property }) {
  const base = useExplorer((s) => s.assetBase)
  const total = property.ratingBreakdown.reduce((a, b) => a + b, 0) || 1
  return (
    <div className="space-y-4">
      <div className="flex gap-5 rounded-2xl border border-border/70 p-4">
        <div className="shrink-0 text-center">
          <p className="font-mono text-4xl font-semibold tabular-nums">{property.rating.toFixed(1)}</p>
          <div className="mt-1 flex justify-center gap-0.5" aria-hidden>
            {[1, 2, 3, 4, 5].map((i) => (
              <Star
                key={i}
                className={cn("size-3.5", i <= Math.round(property.rating) ? "fill-amber-500 text-amber-500" : "text-muted-foreground/40")}
              />
            ))}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{plural(property.reviewCount, "review")}</p>
        </div>
        <ul className="flex-1 space-y-1.5" aria-label="Rating breakdown">
          {property.ratingBreakdown.map((n, i) => (
            <li key={i} className="flex items-center gap-2 text-xs">
              <span className="w-3 font-mono text-muted-foreground tabular-nums">{5 - i}</span>
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <span className="block h-full rounded-full bg-amber-500" style={{ width: `${(n / total) * 100}%` }} />
              </span>
              <span className="w-8 text-right font-mono text-muted-foreground tabular-nums">{n}</span>
            </li>
          ))}
        </ul>
      </div>
      <ul className="space-y-3">
        {property.reviews.map((r) => (
          <li key={r.id} className="rounded-2xl border border-border/70 p-4">
            <div className="flex items-center gap-3">
              <Person src={reviewerPhoto(r.reviewer.id, base)} name={r.reviewer.name} className="size-9" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{r.reviewer.name}</p>
                <p className="text-xs text-muted-foreground">{formatLongDate(r.date)}</p>
              </div>
              <span className="flex gap-0.5" role="img" aria-label={`${r.rating} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <Star key={i} className={cn("size-3", i <= r.rating ? "fill-amber-500 text-amber-500" : "text-muted-foreground/40")} />
                ))}
              </span>
            </div>
            <p className="mt-2.5 text-sm leading-relaxed text-pretty text-muted-foreground">{r.text}</p>
          </li>
        ))}
      </ul>
      <p className="text-center text-xs text-muted-foreground">
        Showing the {property.reviews.length} most recent of {formatNumber(property.reviewCount)} reviews
      </p>
    </div>
  )
}

export function SimilarCarousel({ property }: { property: Property }) {
  const properties = useExplorer((s) => s.properties)
  const store = useExplorerStore()
  const api = useMapApi()
  const { list, label } = useMemo(() => {
    const others = properties.filter((p) => p.id !== property.id)
    const sameBoth = others.filter((p) => p.type === property.type && p.city === property.city)
    if (sameBoth.length >= 2) return { list: sameBoth, label: `More ${typeMeta[property.type].plural.toLowerCase()} in ${property.city}` }
    const sameCity = others.filter((p) => p.city === property.city)
    const sameType = others
      .filter((p) => p.type === property.type && p.city !== property.city)
      .sort((a, b) => Math.abs(a.price - property.price) - Math.abs(b.price - property.price))
      .slice(0, 6)
    return {
      list: [...sameBoth, ...sameCity.filter((p) => !sameBoth.includes(p)), ...sameType],
      label: `In ${property.city}, then ${typeMeta[property.type].plural.toLowerCase()} elsewhere at a similar price`,
    }
  }, [properties, property])
  return (
    <div>
      <p className="mb-3 text-sm text-muted-foreground">{label}</p>
      <div className="rl-scroll -mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2" role="list">
        {list.map((p) => (
          <button
            key={p.id}
            type="button"
            role="listitem"
            onClick={() => {
              store.getState().openDetail(p.id)
              api.flyToProperty(p.id)
            }}
            className="w-48 shrink-0 snap-start overflow-hidden rounded-2xl border border-border/70 bg-card text-left transition-shadow outline-none hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Photo photo={p.photos[0]} alt="" sizes="192px" className="aspect-[16/10]" />
            <span className="block space-y-0.5 p-2.5">
              <span className="block truncate text-sm font-medium">{p.name}</span>
              <span className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono font-semibold tabular-nums">
                  {formatPriceCompact(p.price)}
                  <span className="font-sans font-normal text-muted-foreground">/mo</span>
                </span>
                <Rating rating={p.rating} className="text-xs" />
              </span>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}

export function AgentCard({ property }: { property: Property }) {
  const brand = useExplorer((s) => s.brand)
  const base = useExplorer((s) => s.assetBase)
  const store = useExplorerStore()
  const agent = property.agent
  const [message, setMessage] = useState("")
  const [open, setOpen] = useState(false)
  const action = "h-9 rounded-xl"
  return (
    <section aria-label="Agent" className="rounded-2xl border border-border/70 p-4">
      <div className="flex items-center gap-3">
        <Person src={agentPhoto(agent.id, base)} name={agent.name} className="size-14" />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1 font-semibold">
            <span className="truncate">{agent.name}</span>
            <BadgeCheck className="size-4 shrink-0 text-primary dark:text-chart-2" aria-label="Verified agent" />
          </p>
          <p className="text-sm text-muted-foreground">
            {brand} · {plural(agent.listings, "listing")}
          </p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Clock className="size-3" aria-hidden />
              {formatResponse(agent.responseMins)}
            </span>
            <Rating rating={agent.rating} className="text-xs" />
          </p>
        </div>
      </div>
      <a
        href={`tel:${agent.phone.replace(/\s/g, "")}`}
        className="mt-3 block font-mono text-sm tabular-nums underline-offset-4 hover:underline"
      >
        {agent.phone}
      </a>
      <div className="mt-3 grid grid-cols-3 gap-2">
        <Button asChild variant="outline" size="sm" className={action}>
          <a href={`tel:${agent.phone.replace(/\s/g, "")}`}>
            <Phone />
            Call
          </a>
        </Button>
        <Button asChild variant="outline" size="sm" className={action}>
          <a href={`mailto:${agent.email}?subject=${encodeURIComponent(property.name)}`}>
            <Mail />
            Email
          </a>
        </Button>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className={action}>
              <MessageSquare />
              Message
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-72 rounded-2xl">
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!message.trim()) return
                setOpen(false)
                setMessage("")
                toast.success(`Message sent to ${agent.name.split(" ")[0]}`, { description: formatResponse(agent.responseMins) })
              }}
              className="space-y-2"
            >
              <label htmlFor="rl-agent-message" className="text-sm font-medium">
                Message {agent.name.split(" ")[0]}
              </label>
              <textarea
                id="rl-agent-message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={3}
                placeholder={`Is ${property.name} still available?`}
                className="w-full resize-none rounded-xl border border-input bg-background p-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40"
              />
              <Button type="submit" size="sm" className="w-full rounded-xl" disabled={!message.trim()}>
                Send
              </Button>
            </form>
          </PopoverContent>
        </Popover>
      </div>
      <Button
        variant="secondary"
        size="sm"
        className="mt-2 h-9 w-full rounded-xl"
        onClick={() => {
          store.getState().setFilters({ agentId: agent.id, city: null, neighbourhood: null, searchQuery: "", area: null })
          store.getState().closeDetail()
        }}
      >
        View {agent.name.split(" ")[0]}&apos;s listings
      </Button>
    </section>
  )
}
