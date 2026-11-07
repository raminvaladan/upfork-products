"use client"

import { useQuery } from "@tanstack/react-query"

/**
 * Natural Earth's 1:110m countries as SVG paths (`scripts/build-world-map.mjs`, P6a): a 32 KB static file, no tiles, no WebGL, nothing to
 * fail from Iran. My Karvan's travel map and the console's destination still (P7a) both draw from it. North up and east right in any language.
 */
export type World = { w: number; h: number; north: number; south: number; land: string; countries: Record<string, string> }

export const useWorldMap = (enabled: boolean) =>
  useQuery({ queryKey: ["karvan", "maps", "world"], enabled, staleTime: Infinity, queryFn: async () => (await (await fetch("/maps/world.json")).json()) as World })

/** Plate carrée in the file's own units. */
export const projectWorld = (world: World, lat: number, lng: number): [number, number] => [(lng + 180) * (world.w / 360), (world.north - lat) * (world.w / 360)]
