"use client"

import * as React from "react"
import { BanIcon, SearchXIcon, ShieldCheckIcon, StarIcon, UserPlusIcon, UsersIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { commands } from "./commands"
import { refinementCount } from "./logic"
import { filters as filterActions } from "./selection"
import { useContacts } from "./store"

function Frame({ icon, title, children, className }: { icon: React.ReactNode; title: string; children?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 px-6 py-16 text-center", className)}>
      <span className="flex size-12 items-center justify-center rounded-full border bg-muted/60 text-muted-foreground [&_svg]:size-5">{icon}</span>
      <div className="space-y-1">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        {children}
      </div>
    </div>
  )
}

/** What the list shows when nothing matches: the reason, and a way out. */
export function ListEmptyState() {
  const f = useContacts((s) => s.filters)
  const labels = useContacts((s) => s.labels)
  const query = f.query.trim()
  const refined = refinementCount(f) > 0
  if (query || refined)
    return (
      <Frame icon={<SearchXIcon />} title={query ? `No contacts match “${query}”` : "No contacts match these filters"}>
        <p className="text-[13px] text-muted-foreground">Try another spelling, or widen the filters.</p>
        <div className="flex flex-wrap justify-center gap-2 pt-3">
          {query && (
            <Button variant="outline" size="sm" onClick={() => filterActions.clearSearch()}>
              Clear search
            </Button>
          )}
          {refined && (
            <Button variant="outline" size="sm" onClick={() => filterActions.clearRefinements()}>
              Clear filters
            </Button>
          )}
        </div>
      </Frame>
    )
  if (f.folder === "favourites")
    return (
      <Frame icon={<StarIcon />} title="Star a contact to pin it here">
        <p className="text-[13px] text-muted-foreground">Use the star on a row or card, or press F in a contact.</p>
      </Frame>
    )
  if (f.folder === "spam")
    return (
      <Frame icon={<ShieldCheckIcon />} title="No spam">
        <p className="text-[13px] text-muted-foreground">Contacts you mark as spam wait here, out of your lists.</p>
      </Frame>
    )
  if (f.folder === "blocked")
    return (
      <Frame icon={<BanIcon />} title="Nobody is blocked">
        <p className="text-[13px] text-muted-foreground">Blocked contacts can’t reach you through any app.</p>
      </Frame>
    )
  const label = f.label ? labels.find((l) => l.id === f.label) : null
  return (
    <Frame icon={<UsersIcon />} title={label ? `No one is labelled ${label.name} yet` : "No contacts yet"}>
      <p className="text-[13px] text-muted-foreground">Add someone, or import a CSV file.</p>
      <div className="flex justify-center gap-2 pt-3">
        <Button size="sm" onClick={() => commands.compose(label ? { labels: [label.id] } : undefined)}>
          <UserPlusIcon />
          New Contact
        </Button>
      </div>
    </Frame>
  )
}

/** The detail panel with nobody open. */
export function NoContactSelected() {
  return (
    <Frame icon={<UsersIcon />} title="Select a contact" className="h-full">
      <p className="text-[13px] text-muted-foreground">Their details, activity and notes open here.</p>
      <div className="flex justify-center pt-3">
        <Button size="sm" variant="outline" onClick={() => commands.compose()}>
          <UserPlusIcon />
          New Contact
        </Button>
      </div>
    </Frame>
  )
}
