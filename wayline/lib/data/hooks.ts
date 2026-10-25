"use client"

import { useMemo } from "react"
import { useData, useNow } from "./store"
import { rawExceptions, withState, type LiveException } from "./selectors/exceptions"
import type { DB } from "./db-types"
import { ix_ } from "./selectors/ops"

/** Live exceptions with the viewer's states applied; recomputed every 15 s of sim time or on change. */
export function useExceptions(): LiveException[] {
  const db = useData((s) => s.db)
  const overlay = useData((s) => s.overlay)
  const now = useNow(15_000)
  return useMemo(() => (db ? withState(rawExceptions(db, now), overlay.exceptions, now) : []), [db, overlay, now])
}

export function useOpenExceptions() {
  const list = useExceptions()
  return useMemo(() => list.filter((x) => x.state === "open" || x.state === "acknowledged"), [list])
}

export function useIx(now: number) {
  const db = useData((s) => s.db) as DB
  return useMemo(() => ix_(db, now), [db, now])
}
