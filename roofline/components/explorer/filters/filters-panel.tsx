"use client"

import { useMemo, useState, type ReactNode } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Slider as SliderPrimitive } from "radix-ui"
import { Bell, ChevronDown, X } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Switch } from "@/components/ui/switch"
import type { CountFilter, Filters, Property, Status } from "../types"
import { FILTERS_W, INSET, RAIL_W, useResults } from "../context"
import { useAgentName, useFacet } from "../hooks"
import { contextTitle, defaultFilters, PRICE_MAX, PRICE_STEP, priceLabel, toggleIn } from "../lib/filter"
import { amenities, amenityMeta, furnishingLabel, propertyTypes, sortOptions, surface, typeMeta } from "../lib/meta"
import { countLabel, formatPriceCompact } from "../lib/format"
import { useExplorer, useExplorerStore } from "../store"
import { Segmented } from "../parts"

function Section({
  title,
  changed,
  children,
  defaultOpen = true,
}: {
  title: string
  changed: boolean
  children: ReactNode
  defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="border-b border-border/60 last:border-b-0">
      <CollapsibleTrigger className="flex w-full items-center gap-2 rounded-lg py-3.5 text-left text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {title}
        {changed && <span className="size-1.5 rounded-full bg-primary dark:bg-chart-2" aria-label="(changed)" />}
        <ChevronDown
          className={cn("ml-auto size-4 text-muted-foreground transition-transform duration-200", open && "rotate-180")}
          aria-hidden
        />
      </CollapsibleTrigger>
      <CollapsibleContent className="pb-4">{children}</CollapsibleContent>
    </Collapsible>
  )
}

const BIN = 500

/** The price filter: where prices fall (a histogram over the matching listings), a two-thumb slider and exact inputs. */
function PriceHistogramSlider({
  value,
  onChange,
  listings,
}: {
  value: [number, number]
  onChange: (v: [number, number]) => void
  listings: Property[]
}) {
  const bins = useMemo(() => {
    const out = Array.from({ length: PRICE_MAX / BIN }, () => 0)
    for (const p of listings) out[Math.min(out.length - 1, Math.floor(p.price / BIN))] += 1
    return out
  }, [listings])
  const max = Math.max(1, ...bins)
  const asDraft = (v: [number, number]): [string, string] => [String(v[0]), v[1] >= PRICE_MAX ? "" : String(v[1])]
  const [draft, setDraft] = useState(() => asDraft(value))
  const [shown, setShown] = useState(value)
  if (shown !== value) {
    setShown(value)
    setDraft(asDraft(value))
  }
  const commit = () => {
    const lo = Math.max(0, Math.min(PRICE_MAX, Number(draft[0]) || 0))
    const hi = draft[1] === "" ? PRICE_MAX : Math.max(lo, Math.min(PRICE_MAX, Number(draft[1]) || PRICE_MAX))
    onChange([Math.round(lo / PRICE_STEP) * PRICE_STEP, Math.round(hi / PRICE_STEP) * PRICE_STEP])
  }
  return (
    <div>
      <p className="mb-3 font-mono text-sm font-medium tabular-nums" aria-live="polite">
        {priceLabel(value)} <span className="font-sans text-muted-foreground">/month</span>
      </p>
      <div className="flex h-16 items-end gap-[3px] px-2" aria-hidden>
        {bins.map((n, i) => {
          const inside = i * BIN + BIN > value[0] && i * BIN < value[1]
          return (
            <span
              key={i}
              className={cn(
                "flex-1 rounded-t-[3px] transition-colors duration-200",
                inside ? "bg-chart-3 dark:bg-chart-2" : "bg-muted-foreground/20",
              )}
              style={{ height: n ? `${12 + (n / max) * 88}%` : "4%" }}
            />
          )
        })}
      </div>
      <SliderPrimitive.Root
        value={value}
        min={0}
        max={PRICE_MAX}
        step={PRICE_STEP}
        minStepsBetweenThumbs={1}
        onValueChange={(v) => onChange([v[0], v[1]])}
        className="relative flex h-5 w-full touch-none items-center select-none"
      >
        <SliderPrimitive.Track className="relative h-1.5 grow overflow-hidden rounded-full bg-muted">
          <SliderPrimitive.Range className="absolute h-full bg-primary dark:bg-chart-2" />
        </SliderPrimitive.Track>
        {(["Minimum price", "Maximum price"] as const).map((label, i) => (
          <SliderPrimitive.Thumb
            key={label}
            aria-label={label}
            aria-valuetext={i === 0 ? formatPriceCompact(value[0]) : value[1] >= PRICE_MAX ? "No maximum" : formatPriceCompact(value[1])}
            className="block size-5 rounded-full border-2 border-primary bg-white shadow-md ring-ring/40 transition-shadow outline-none hover:ring-4 focus-visible:ring-4 dark:border-chart-2"
          />
        ))}
      </SliderPrimitive.Root>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {(["Min", "Max"] as const).map((label, i) => (
          <label key={label} className="relative block">
            <span className="mb-1 block text-xs text-muted-foreground">{label}</span>
            <span className="pointer-events-none absolute bottom-2.5 left-3 text-sm text-muted-foreground">$</span>
            <input
              inputMode="numeric"
              value={draft[i]}
              placeholder={i ? "No max" : "0"}
              onChange={(e) => setDraft((d) => (i ? [d[0], e.target.value.replace(/\D/g, "")] : [e.target.value.replace(/\D/g, ""), d[1]]))}
              onBlur={commit}
              onKeyDown={(e) => e.key === "Enter" && commit()}
              aria-label={`${label}imum monthly price`}
              className="h-10 w-full rounded-xl border border-input bg-background/70 pr-3 pl-6 font-mono text-sm tabular-nums outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40"
            />
          </label>
        ))}
      </div>
    </div>
  )
}

const counts: { value: CountFilter; label: string }[] = [
  { value: "any", label: "Any" },
  { value: 1, label: "1" },
  { value: 2, label: "2" },
  { value: 3, label: "3" },
  { value: 4, label: "4+" },
]

export function FiltersPanel() {
  const store = useExplorerStore()
  const open = useExplorer((s) => s.filtersOpen)
  const layout = useExplorer((s) => s.layout)
  const collapsed = useExplorer((s) => s.panelCollapsed)
  const panelWidth = useExplorer((s) => (s.layout === "tablet" ? 320 : s.panelWidth))
  const f = useExplorer((s) => s.filters)
  const cities = useExplorer((s) => s.cities)
  const agentName = useAgentName()
  const results = useResults()
  const byType = useFacet("type")
  const byPrice = useFacet("price")
  const byStatus = useFacet("status")
  const set = (patch: Partial<Filters>) => store.getState().setFilters(patch)
  const close = () => store.getState().set({ filtersOpen: false })

  const docked = layout === "wide" || collapsed
  const mobile = layout === "mobile"
  const position = mobile
    ? { left: 0, top: 0, bottom: 0, right: 0 }
    : {
        left: docked ? INSET + (collapsed ? RAIL_W : panelWidth) + INSET : INSET,
        top: INSET,
        bottom: INSET,
        width: docked ? FILTERS_W : panelWidth,
      }

  const saveSearch = () => {
    const label = contextTitle(f, cities, agentName)
    const id = `s${Date.now()}`
    store
      .getState()
      .set({ savedSearches: [{ id, label, filters: f, createdAt: new Date().toISOString() }, ...store.getState().savedSearches] })
    toast.success("Search saved", {
      description: `We'll tell you when new “${label}” listings appear.`,
      action: {
        label: "Undo",
        onClick: () => store.getState().set({ savedSearches: store.getState().savedSearches.filter((s) => s.id !== id) }),
      },
    })
  }

  const d = defaultFilters
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="filters"
          role="dialog"
          aria-label="Filters"
          initial={mobile ? { y: "100%" } : { opacity: 0, x: -28 }}
          animate={mobile ? { y: 0 } : { opacity: 1, x: 0 }}
          exit={mobile ? { y: "100%" } : { opacity: 0, x: -28 }}
          transition={{ type: "spring", stiffness: 360, damping: 34 }}
          onKeyDown={(e) => e.key === "Escape" && (e.stopPropagation(), close())}
          className={cn(
            surface,
            "absolute z-40 flex flex-col",
            mobile && "rounded-none border-0 bg-card pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]",
          )}
          style={position}
        >
          <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border/60 px-4">
            <h2 className="text-base font-semibold">Filters</h2>
            <div className="ml-auto flex items-center gap-1">
              <Button variant="ghost" size="sm" className="rounded-full" onClick={saveSearch}>
                <Bell />
                Save search
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="rl-hit relative size-8 rounded-full"
                aria-label="Close filters"
                onClick={close}
              >
                <X />
              </Button>
            </div>
          </header>

          <div className="rl-scroll min-h-0 flex-1 overflow-y-auto px-4">
            <Section title="Sort by" changed={f.sortBy !== d.sortBy}>
              <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="Sort by">
                {sortOptions.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={f.sortBy === o.value}
                    onClick={() => set({ sortBy: o.value })}
                    className={cn(
                      "h-9 rounded-xl border px-3 text-left text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      f.sortBy === o.value
                        ? "border-primary bg-primary/5 font-medium dark:border-chart-2 dark:bg-chart-2/10"
                        : "border-border hover:bg-muted",
                    )}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </Section>

            <Section title="Availability" changed={f.status !== "any"}>
              <label className="mb-3 flex items-center justify-between gap-3 text-sm">
                Available Now Only
                <Switch checked={f.availableNow} onCheckedChange={(on) => set({ availableNow: on })} />
              </label>
              <Segmented<"any" | Status>
                label="Status"
                value={f.status}
                onChange={(v) => set({ status: v })}
                options={[
                  { value: "any", label: "Any" },
                  { value: "available", label: "Available", count: byStatus.filter((p) => p.status === "available").length },
                  { value: "renting_soon", label: "Renting soon", count: byStatus.filter((p) => p.status === "renting_soon").length },
                  { value: "occupied", label: "Occupied", count: byStatus.filter((p) => p.status === "occupied").length },
                ]}
                className="[&>button]:px-1 [&>button]:text-xs"
              />
            </Section>

            <Section title="Property Type" changed={f.selectedTypes.length > 0}>
              <div className="grid grid-cols-2 gap-2">
                {propertyTypes.map((t) => {
                  const meta = typeMeta[t]
                  const Icon = meta.icon
                  const on = f.selectedTypes.includes(t)
                  const n = byType.filter((p) => p.type === t).length
                  return (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={on}
                      onClick={() => set({ selectedTypes: toggleIn(f.selectedTypes, t) })}
                      className={cn(
                        "flex items-center gap-2.5 rounded-2xl border p-2.5 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        on ? "border-primary bg-primary/5 dark:border-chart-2 dark:bg-chart-2/10" : "border-border hover:bg-muted",
                      )}
                    >
                      <span className={cn("flex size-9 items-center justify-center rounded-xl text-white", meta.bg)}>
                        <Icon className="size-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-medium">{meta.label}</span>
                        <span className="block font-mono text-xs text-muted-foreground tabular-nums">{n}</span>
                      </span>
                    </button>
                  )
                })}
              </div>
            </Section>

            <Section title="Price Range" changed={f.rentRange[0] > 0 || f.rentRange[1] < PRICE_MAX}>
              <PriceHistogramSlider value={f.rentRange} onChange={(v) => set({ rentRange: v })} listings={byPrice} />
            </Section>

            <Section title="Bedrooms" changed={f.selectedBedrooms !== "any"}>
              <Segmented
                label="Bedrooms"
                value={f.selectedBedrooms}
                onChange={(v) => set({ selectedBedrooms: v })}
                options={counts.map((c) => ({ ...c, label: c.value === "any" || c.value === 4 ? c.label : `${c.label} BHK` }))}
              />
            </Section>

            <Section title="Bathrooms" changed={f.selectedBathrooms !== "any"}>
              <Segmented label="Bathrooms" value={f.selectedBathrooms} onChange={(v) => set({ selectedBathrooms: v })} options={counts} />
            </Section>

            <Section title="Furnishing" changed={f.furnishing !== "any"}>
              <Segmented
                label="Furnishing"
                value={f.furnishing}
                onChange={(v) => set({ furnishing: v })}
                options={[
                  { value: "any", label: "Any" },
                  { value: "furnished", label: "Furnished" },
                  { value: "semi", label: "Semi" },
                  { value: "none", label: "None" },
                ]}
              />
              <p className="sr-only">{f.furnishing !== "any" && furnishingLabel[f.furnishing]}</p>
            </Section>

            <Section title="Parking" changed={f.parkingAvailable}>
              <label className="flex items-center justify-between gap-3 text-sm">
                Parking Available
                <Switch checked={f.parkingAvailable} onCheckedChange={(on) => set({ parkingAvailable: on })} />
              </label>
            </Section>

            <Section title="Rating" changed={f.minRating > 0}>
              <Segmented
                label="Minimum rating"
                value={f.minRating}
                onChange={(v) => set({ minRating: v })}
                options={[
                  { value: 0, label: "Any" },
                  { value: 3, label: "3+ ★" },
                  { value: 4, label: "4+ ★" },
                  { value: 4.5, label: "4.5+ ★" },
                ]}
              />
            </Section>

            <Section title="Amenities" changed={f.selectedAmenities.length > 0}>
              <div className="flex flex-wrap gap-2">
                {amenities.map((a) => {
                  const meta = amenityMeta[a]
                  const Icon = meta.icon
                  const on = f.selectedAmenities.includes(a)
                  return (
                    <button
                      key={a}
                      type="button"
                      aria-pressed={on}
                      onClick={() => set({ selectedAmenities: toggleIn(f.selectedAmenities, a) })}
                      className={cn(
                        "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        on ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted",
                      )}
                    >
                      <Icon className="size-4" />
                      {meta.label}
                    </button>
                  )
                })}
              </div>
            </Section>
          </div>

          <footer className="flex shrink-0 items-center gap-2 border-t border-border/60 p-3">
            <Button variant="ghost" className="rounded-full" onClick={() => store.getState().resetFilters()}>
              Reset filters
            </Button>
            <Button className="ml-auto h-10 min-w-44 rounded-full" disabled={results.length === 0} onClick={close}>
              {results.length ? `Show ${countLabel(results.length)}` : "No matches · try removing a filter"}
            </Button>
          </footer>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
