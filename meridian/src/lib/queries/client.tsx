"use client"

import { QueryClient, QueryClientProvider, useQuery, type UseQueryOptions } from "@tanstack/react-query"
import * as React from "react"

import { useWorkspace } from "@/hooks/use-workspace"
import { comparisonLabel, dayRange, type DayRange } from "@/lib/data/dates"
import { onDataChange } from "@/lib/data/store"
import { getEntityData, type EntityData } from "@/lib/data/workspace"

/**
 * TanStack Query over the mocked API (§3, §13): every hook resolves from the in-memory book after 250–600ms, so the
 * skeletons are real; NEXT_PUBLIC_DEMO_FAST=1 resolves at once. Swap `fetchFromBook` for a real fetch to go live —
 * the hooks, keys and pages stay as they are.
 */

export const queryRoot = "workspace"

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          // Fixtures don't go stale on their own; mutations invalidate what they change.
          queries: { staleTime: Infinity, refetchOnWindowFocus: false, retry: 1 },
        },
      }),
  )
  // Any mutation (lib/data/store.ts) refreshes the workspace's queries; cached data stays on screen meanwhile.
  React.useEffect(() => onDataChange(() => void client.invalidateQueries({ queryKey: [queryRoot] })), [client])
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

const fast = process.env.NEXT_PUBLIC_DEMO_FAST === "1"

/** Simulated network latency, 250–600ms. */
export function latency() {
  if (fast) return Promise.resolve()
  return new Promise<void>((resolve) => setTimeout(resolve, 250 + Math.random() * 350))
}

export async function fetchFromBook<T>(entityId: EntityData["entityId"], select: (data: EntityData) => T): Promise<T> {
  await latency()
  return select(getEntityData(entityId))
}

/**
 * A query over the selected entity's book (`?entity=`). The key is ["workspace", entity, domain, ...params], so each
 * entity and filter caches separately and a mutation invalidates them all.
 */
export function useEntityQuery<T>(
  domain: string,
  params: readonly unknown[],
  select: (data: EntityData) => T,
  options: Omit<UseQueryOptions<T>, "queryKey" | "queryFn"> = {},
) {
  const { entityId } = useWorkspace()
  return useQuery<T>({
    queryKey: [queryRoot, entityId, domain, ...params],
    queryFn: () => fetchFromBook(entityId, select),
    // A new period, range or bucket keeps the figures on screen until the new ones arrive (§7.5: charts change without
    // re-drawing from a skeleton). A new entity doesn't: its book is in another currency, so it shows its skeletons.
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[1] === entityId ? previous : undefined),
    ...options,
  })
}

/** The global period (`?period=`) as calendar days, for period-aware queries. */
export function usePeriodRange(): DayRange {
  const { range } = useWorkspace()
  return React.useMemo(() => dayRange(range), [range])
}

/** What the global period's deltas compare with: "vs Sep 1–28", "vs September", "vs same days last year". */
export function useComparisonLabel(): string {
  const range = usePeriodRange()
  return React.useMemo(() => comparisonLabel(range), [range])
}
