import type { OverlayCollection } from "@/lib/api/overlay-store"

/**
 * One collection of the seed with the visitor's changes on it: removed rows gone, patched rows patched, created rows added. The book's
 * `applyOverlay` runs it over every collection, and My Karvan runs it over the signed-in traveler's own rows from `/api/account/me`
 * (DECISIONS P6a.1), so a cancellation or a payment reads the same in both. Nothing heavy here: the account pages carry it.
 */
export function applyCollection<T extends { id: string }>(rows: readonly T[], change: OverlayCollection | undefined): T[] {
  if (!change) return [...rows]
  const removed = new Set(change.removed)
  const kept = rows.filter((row) => !removed.has(row.id) && !(row.id in change.created))
  const patched = kept.map((row) => {
    const patch = change.patched[row.id]
    return patch ? ({ ...row, ...patch } as T) : row
  })
  const created = Object.values(change.created).map((row) => {
    const patch = change.patched[row.id]
    return (patch ? { ...row, ...patch } : row) as unknown as T
  })
  return [...patched, ...created.filter((row) => !removed.has(row.id))]
}
