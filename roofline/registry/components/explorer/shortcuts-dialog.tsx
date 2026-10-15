"use client"

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Kbd } from "@/components/ui/kbd"
import { useExplorer, useExplorerStore } from "./store"

const groups: { title: string; items: [string[], string][] }[] = [
  {
    title: "Listings",
    items: [
      [["/"], "Search"],
      [["F"], "Filters (on a focused card: save it)"],
      [["V"], "Toggle card / list view"],
      [["H"], "Favourites"],
      [["↑", "↓"], "Move through results"],
      [["Enter"], "Open the focused property"],
      [["["], "Collapse the panel"],
    ],
  },
  {
    title: "Map",
    items: [
      [["+", "−"], "Zoom"],
      [["0"], "Fit all results"],
      [["L"], "My location"],
      [["Tab"], "Move through markers"],
    ],
  },
  {
    title: "Property",
    items: [
      [["←", "→"], "Previous / next photo"],
      [["J", "K"], "Next / previous property"],
      [["Esc"], "Close the panel or dialog"],
      [["?"], "This list"],
    ],
  },
]

export function ShortcutsDialog() {
  const open = useExplorer((s) => s.shortcutsOpen)
  const store = useExplorerStore()
  return (
    <Dialog open={open} onOpenChange={(o) => store.getState().set({ shortcutsOpen: o })}>
      <DialogContent className="rounded-3xl sm:max-w-xl">
        <DialogTitle>Keyboard shortcuts</DialogTitle>
        <DialogDescription>They work anywhere in the explorer except while you type.</DialogDescription>
        <div className="grid gap-5 sm:grid-cols-2">
          {groups.map((g) => (
            <section key={g.title} className={g.title === "Listings" ? "sm:row-span-2" : undefined}>
              <h3 className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">{g.title}</h3>
              <dl className="space-y-1.5">
                {g.items.map(([keys, label]) => (
                  <div key={label} className="flex items-center justify-between gap-3 text-sm">
                    <dt>{label}</dt>
                    <dd className="flex shrink-0 gap-1">
                      {keys.map((k) => (
                        <Kbd key={k} className="min-w-6">
                          {k}
                        </Kbd>
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  )
}
