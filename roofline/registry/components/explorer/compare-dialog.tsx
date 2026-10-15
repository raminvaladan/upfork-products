"use client"

import { Check, Minus } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import type { Property } from "./types"
import { amenities, amenityMeta, typeMeta } from "./lib/meta"
import { formatArea, formatPrice } from "./lib/format"
import { agentPhoto } from "./lib/photos"
import { useExplorer, useExplorerStore } from "./store"
import { Person, Photo } from "./parts"

type Row = { label: string; value: (p: Property) => React.ReactNode; score?: (p: Property) => number }

/** Two or three saved properties side by side; the best value in each row is highlighted. */
export function CompareDialog() {
  const store = useExplorerStore()
  const open = useExplorer((s) => s.compareOpen)
  const ids = useExplorer((s) => s.compareIds)
  const byId = useExplorer((s) => s.byId)
  const unit = useExplorer((s) => s.unit)
  const base = useExplorer((s) => s.assetBase)
  const list = ids.map((id) => byId.get(id)).filter((p): p is Property => Boolean(p))

  const rows: Row[] = [
    {
      label: "Price / month",
      value: (p) => <span className="font-mono tabular-nums">{formatPrice(p.price)}</span>,
      score: (p) => -p.price,
    },
    { label: "Area", value: (p) => formatArea(p.sqft, unit), score: (p) => p.sqft },
    {
      label: "Price per sq ft",
      value: (p) => <span className="font-mono tabular-nums">${(p.price / p.sqft).toFixed(2)}</span>,
      score: (p) => -p.price / p.sqft,
    },
    { label: "Bedrooms", value: (p) => (p.bedrooms ? p.bedrooms : "Open plan"), score: (p) => p.bedrooms },
    { label: "Bathrooms", value: (p) => p.bathrooms, score: (p) => p.bathrooms },
    { label: "Rating", value: (p) => `★ ${p.rating.toFixed(1)} (${p.reviewCount})`, score: (p) => p.rating },
    { label: "Type", value: (p) => typeMeta[p.type].label },
    ...amenities.map((a) => ({
      label: amenityMeta[a].label,
      value: (p: Property) =>
        p.amenities.includes(a) ? (
          <Check className="size-4 text-primary dark:text-chart-2" aria-label="Yes" />
        ) : (
          <Minus className="size-4 text-muted-foreground" aria-label="No" />
        ),
      score: (p: Property) => +p.amenities.includes(a),
    })),
    {
      label: "Agent",
      value: (p: Property) => (
        <span className="flex items-center gap-2">
          <Person src={agentPhoto(p.agent.id, base)} name={p.agent.name} className="size-7" />
          <span className="truncate">{p.agent.name}</span>
        </span>
      ),
    },
  ]

  const best = (row: Row, p: Property) => {
    if (!row.score || list.length < 2) return false
    const scores = list.map(row.score)
    const top = Math.max(...scores)
    return row.score(p) === top && scores.some((s) => s !== top)
  }

  return (
    <Dialog open={open} onOpenChange={(o) => store.getState().set({ compareOpen: o })}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-3xl p-0 sm:max-w-3xl">
        <div className="sticky top-0 z-10 border-b border-border/60 bg-background/95 px-6 pt-6 pb-4 backdrop-blur">
          <DialogTitle>Compare properties</DialogTitle>
          <DialogDescription>The best value in each row is highlighted.</DialogDescription>
        </div>
        <div className="overflow-x-auto px-6 pb-6">
          <table className="w-full min-w-[34rem] border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                <th className="w-32" />
                {list.map((p) => (
                  <th key={p.id} scope="col" className="p-1.5 text-left align-top font-normal">
                    <Photo photo={p.photos[0]} alt="" sizes="200px" className="aspect-[16/10] rounded-xl" />
                    <p className="mt-2 line-clamp-2 font-semibold">{p.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {p.neighbourhood}, {p.city}
                    </p>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.label}>
                  <th scope="row" className="border-t border-border/60 py-2 pr-3 text-left text-xs font-medium text-muted-foreground">
                    {row.label}
                  </th>
                  {list.map((p) => (
                    <td key={p.id} className="border-t border-border/60 p-1.5">
                      <span
                        className={cn(
                          "flex min-h-8 items-center rounded-lg px-2",
                          best(row, p) && "bg-primary/10 font-medium dark:bg-chart-2/15",
                        )}
                      >
                        {row.value(p)}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <td />
                {list.map((p) => (
                  <td key={p.id} className="p-1.5 pt-3">
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full rounded-full"
                      onClick={() => {
                        store.getState().set({ compareOpen: false })
                        store.getState().openDetail(p.id)
                      }}
                    >
                      View details
                    </Button>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </DialogContent>
    </Dialog>
  )
}
