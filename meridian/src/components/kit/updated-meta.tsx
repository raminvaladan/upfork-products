"use client"

import { useIsFetching, useQueryClient } from "@tanstack/react-query"
import { RefreshCw } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { useWorkspace } from "@/hooks/use-workspace"
import { formatTimeAgo } from "@/lib/format"
import { queryRoot } from "@/lib/queries/client"
import { cn } from "@/lib/utils"

/** A coarse clock for "x min ago": its value moves every 30 seconds, and only then re-renders. */
const STEP = 30_000
const clock = {
  subscribe: (notify: () => void) => {
    const timer = window.setInterval(notify, STEP)
    return () => window.clearInterval(timer)
  },
  now: () => Math.floor(Date.now() / STEP) * STEP,
  server: () => 0,
}

/**
 * The page header's freshness chip (§11.1: "Updated 2 min ago" + refresh): the time since this entity's data last
 * arrived, and a button that refetches every query on the page (the figures stay on screen meanwhile).
 */
export function UpdatedMeta() {
  const client = useQueryClient()
  const { entityId } = useWorkspace()
  const fetching = useIsFetching({ queryKey: [queryRoot, entityId] }) > 0
  const subscribe = React.useCallback((notify: () => void) => client.getQueryCache().subscribe(notify), [client])
  // the newest answer among this entity's queries
  const latest = React.useCallback(
    () => Math.max(0, ...client.getQueryCache().findAll({ queryKey: [queryRoot, entityId] }).map((query) => query.state.dataUpdatedAt)),
    [client, entityId],
  )
  const updatedAt = React.useSyncExternalStore(subscribe, latest, clock.server)
  const now = React.useSyncExternalStore(clock.subscribe, clock.now, clock.server)

  const label = !updatedAt || now - updatedAt < 60_000 ? "Updated just now" : `Updated ${formatTimeAgo(new Date(updatedAt).toISOString(), { now: new Date(now) })}`
  return (
    <span className="inline-flex items-center gap-1">
      <span aria-live="polite">{fetching ? "Refreshing…" : label}</span>
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label="Refresh data"
        disabled={fetching}
        onClick={() => void client.invalidateQueries({ queryKey: [queryRoot, entityId] })}
      >
        <RefreshCw strokeWidth={1.75} className={cn(fetching && "motion-safe:animate-spin")} />
      </Button>
    </span>
  )
}
