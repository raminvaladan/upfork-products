"use client"

import { useCallback, useMemo } from "react"
import { facet, type FilterContext } from "./lib/filter"
import { useExplorer } from "./store"
import type { Filters, Property } from "./types"

export function useFilterContext(): FilterContext {
  const favourites = useExplorer((s) => s.favourites)
  const userLocation = useExplorer((s) => s.userLocation)
  return useMemo(() => ({ favourites: new Set(favourites), userLocation }), [favourites, userLocation])
}

/** Listings matching every filter except one dimension: the counts next to type tiles, statuses and the histogram. */
export function useFacet(skip: "type" | "price" | "status", override?: Filters): Property[] {
  const properties = useExplorer((s) => s.properties)
  const current = useExplorer((s) => s.filters)
  const filters = override ?? current
  const ctx = useFilterContext()
  return useMemo(() => facet(properties, filters, ctx, skip), [properties, filters, ctx, skip])
}

export function useAgentName() {
  const properties = useExplorer((s) => s.properties)
  return useCallback((id: string) => properties.find((p) => p.agent.id === id)?.agent.name, [properties])
}
