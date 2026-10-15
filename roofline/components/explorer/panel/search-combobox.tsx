"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Command } from "cmdk"
import { Building, Clock, MapPin, Search, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { Kbd } from "@/components/ui/kbd"
import { useMapApi } from "../context"
import { searchText } from "../lib/filter"
import { formatPriceCompact, plural } from "../lib/format"
import { useExplorer, useExplorerStore } from "../store"
import { Photo } from "../parts"

const fold = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()

const itemClass =
  "flex cursor-pointer items-center gap-3 rounded-xl px-2 py-1.5 text-sm outline-none data-[selected=true]:bg-muted aria-selected:bg-muted"

/** Search with suggestions: cities, neighbourhoods and properties, plus recent searches. "/" focuses it. */
export function SearchCombobox({ className, onPick }: { className?: string; onPick?: () => void }) {
  const store = useExplorerStore()
  const api = useMapApi()
  const query = useExplorer((s) => s.filters.searchQuery)
  const recent = useExplorer((s) => s.recentSearches)
  const properties = useExplorer((s) => s.properties)
  const focusTick = useExplorer((s) => s.focusSearch)
  const [open, setOpen] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  // "/" asks for focus once; the request is cleared so a later remount (collapse, layout change) doesn't steal focus.
  useEffect(() => {
    if (!focusTick) return
    input.current?.focus()
    store.getState().set({ focusSearch: 0 })
  }, [focusTick, store])

  const q = fold(query.trim())
  const groups = useMemo(() => {
    const cities = new Map<string, { country: string; count: number }>()
    const hoods = new Map<string, { city: string; count: number }>()
    for (const p of properties) {
      const c = cities.get(p.city) ?? { country: p.country, count: 0 }
      c.count += 1
      cities.set(p.city, c)
      const key = `${p.neighbourhood}|${p.city}`
      const h = hoods.get(key) ?? { city: p.city, count: 0 }
      h.count += 1
      hoods.set(key, h)
    }
    if (!q) {
      const popular = [...cities.entries()].sort((a, b) => b[1].count - a[1].count).slice(0, 5)
      return { cities: popular, hoods: [], props: [] }
    }
    const words = q.split(/\s+/)
    const hit = (s: string) => words.every((w) => fold(s).includes(w))
    return {
      cities: [...cities.entries()].filter(([city, c]) => hit(`${city} ${c.country}`)).slice(0, 4),
      hoods: [...hoods.entries()].filter(([key]) => hit(key.replace("|", " "))).slice(0, 4),
      props: properties.filter((p) => words.every((w) => searchText(p).includes(w))).slice(0, 5),
    }
  }, [properties, q])

  const close = () => {
    setOpen(false)
    input.current?.blur()
    onPick?.()
  }
  const pickCity = (city: string, neighbourhood: string | null = null) => {
    store.getState().setFilters({ city, neighbourhood, searchQuery: "" })
    store.getState().addRecentSearch(neighbourhood ?? city)
    api.flyToCity(city, neighbourhood)
    close()
  }
  const pickProperty = (id: string) => {
    const s = store.getState()
    s.addRecentSearch(s.byId.get(id)?.name ?? "")
    if (s.layout === "mobile") s.openDetail(id)
    else {
      s.openDetail(id)
      api.flyToProperty(id)
    }
    close()
  }
  const commit = (text: string) => {
    store.getState().setFilters({ searchQuery: text })
    store.getState().addRecentSearch(text)
    close()
  }

  const empty = q && !groups.cities.length && !groups.hoods.length && !groups.props.length

  return (
    <Command
      shouldFilter={false}
      loop
      label="Search properties"
      className={cn("relative", className)}
      onKeyDown={(e) => e.key === "Escape" && (open ? setOpen(false) : input.current?.blur())}
    >
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3 size-4 text-muted-foreground" aria-hidden />
        <Command.Input
          ref={input}
          value={query}
          onValueChange={(v) => {
            store.getState().setFilters({ searchQuery: v })
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          placeholder="Search by name, city, type…"
          aria-label="Search by name, city, type"
          className="h-10 w-full rounded-xl border border-input bg-background/70 pr-14 pl-9 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40"
        />
        {query ? (
          <button
            type="button"
            aria-label="Clear search"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              store.getState().setFilters({ searchQuery: "" })
              input.current?.focus()
            }}
            className="absolute right-2 flex size-7 items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="size-4" />
          </button>
        ) : (
          <Kbd className="absolute right-2.5">/</Kbd>
        )}
      </div>
      {/* Always mounted (the input's aria-controls points at it), shown while the search is open. */}
      {
        <Command.List
          hidden={!open}
          onMouseDown={(e) => e.preventDefault()}
          className="rl-scroll absolute inset-x-0 top-full z-40 mt-2 max-h-[min(26rem,60vh)] overflow-y-auto rounded-2xl border border-border/60 bg-popover p-1.5 text-popover-foreground shadow-2xl [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground"
        >
          {q && (
            <Command.Item value="__query" onSelect={() => commit(query.trim())} className={itemClass}>
              <Search className="size-4 text-muted-foreground" />
              <span className="truncate">
                Search “<span className="font-medium">{query.trim()}</span>”
              </span>
            </Command.Item>
          )}
          {!q && recent.length > 0 && (
            <Command.Group heading="Recent searches">
              {recent.map((r) => (
                <Command.Item key={r} value={`recent-${r}`} onSelect={() => commit(r)} className={itemClass}>
                  <Clock className="size-4 text-muted-foreground" />
                  <span className="flex-1 truncate">{r}</span>
                </Command.Item>
              ))}
              <button
                type="button"
                onClick={() => store.getState().set({ recentSearches: [] })}
                className="ml-2 rounded px-0 py-1 text-xs text-muted-foreground underline-offset-2 hover:text-foreground hover:underline"
              >
                Clear recent searches
              </button>
            </Command.Group>
          )}
          {groups.cities.length > 0 && (
            <Command.Group heading={q ? "Cities" : "Popular cities"}>
              {groups.cities.map(([city, c]) => (
                <Command.Item key={city} value={`city-${city}`} onSelect={() => pickCity(city)} className={itemClass}>
                  <span className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                    <MapPin className="size-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{city}</span>
                    <span className="block text-xs text-muted-foreground">
                      {c.country} · {plural(c.count, "property", "properties")}
                    </span>
                  </span>
                </Command.Item>
              ))}
            </Command.Group>
          )}
          {groups.hoods.length > 0 && (
            <Command.Group heading="Neighbourhoods">
              {groups.hoods.map(([key, h]) => {
                const hood = key.split("|")[0]
                return (
                  <Command.Item key={key} value={`hood-${key}`} onSelect={() => pickCity(h.city, hood)} className={itemClass}>
                    <span className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <Building className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{hood}</span>
                      <span className="block text-xs text-muted-foreground">{h.city}</span>
                    </span>
                  </Command.Item>
                )
              })}
            </Command.Group>
          )}
          {groups.props.length > 0 && (
            <Command.Group heading="Properties">
              {groups.props.map((p) => (
                <Command.Item key={p.id} value={`prop-${p.id}`} onSelect={() => pickProperty(p.id)} className={itemClass}>
                  <Photo photo={p.photos[0]} alt="" sizes="64px" className="h-9 w-12 shrink-0 rounded-lg" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{p.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {p.neighbourhood}, {p.city}
                    </span>
                  </span>
                  <span className="font-mono text-xs font-semibold tabular-nums">{formatPriceCompact(p.price)}</span>
                </Command.Item>
              ))}
            </Command.Group>
          )}
          {empty && <p className="px-2 py-3 text-sm text-muted-foreground">No cities, neighbourhoods or properties match.</p>}
        </Command.List>
      }
    </Command>
  )
}
