"use client"

import * as React from "react"
import { CheckIcon, MinusIcon, PlusIcon } from "lucide-react"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList, CommandSeparator } from "@/components/ui/command"
import { cn } from "@/lib/utils"
import { useMail, useMailActions } from "./mail-context"
import { LABEL_COLORS, LabelDot } from "./parts"
import type { ThreadActions } from "./use-thread-actions"

/**
 * Manage labels: a searchable, checkable list for one or many conversations. A label on some of them shows a dash;
 * choosing it puts it on all. Typing a name that doesn't exist offers to create it.
 */
export function LabelPicker({ ids, actions }: { ids: string[]; actions: ThreadActions }) {
  const labels = useMail((s) => s.labels)
  const threads = useMail((s) => s.threads)
  const { addLabel } = useMailActions()
  const [search, setSearch] = React.useState("")
  const chosen = threads.filter((t) => ids.includes(t.id))
  const query = search.trim()
  const exists = labels.some((l) => l.name.toLowerCase() === query.toLowerCase())

  const state = (labelId: string): "on" | "some" | "off" => {
    const n = chosen.filter((t) => t.labels.includes(labelId)).length
    return n === 0 ? "off" : n === chosen.length ? "on" : "some"
  }

  return (
    <Command className="rounded-lg">
      <CommandInput placeholder="Search labels…" value={search} onValueChange={setSearch} aria-label="Search labels" />
      <CommandList>
        <CommandEmpty className="py-4 text-center text-sm text-muted-foreground">No labels found.</CommandEmpty>
        <CommandGroup heading="Labels">
          {labels.map((label) => {
            const s = state(label.id)
            return (
              <CommandItem
                key={label.id}
                value={label.name}
                aria-checked={s === "on" ? true : s === "some" ? "mixed" : false}
                onSelect={() => actions.setLabel(ids, label.id, s !== "on")}
                className="gap-2.5"
              >
                <span
                  aria-hidden
                  className={cn(
                    "flex size-4 items-center justify-center rounded-[4px] border transition-colors",
                    s === "off" ? "border-input" : "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  {s === "on" && <CheckIcon className="size-3 text-current" strokeWidth={3} />}
                  {s === "some" && <MinusIcon className="size-3 text-current" strokeWidth={3} />}
                </span>
                <LabelDot color={label.color} />
                <span className="truncate">{label.name}</span>
              </CommandItem>
            )
          })}
        </CommandGroup>
        {query && !exists && (
          <>
            <CommandSeparator />
            <CommandGroup>
              <CommandItem
                value={`create ${query}`}
                onSelect={() => {
                  const label = addLabel(query, LABEL_COLORS[labels.length % LABEL_COLORS.length])
                  actions.setLabel(ids, label.id, true)
                  setSearch("")
                }}
                className="gap-2.5"
              >
                <PlusIcon />
                Create “{query}”
              </CommandItem>
            </CommandGroup>
          </>
        )}
      </CommandList>
    </Command>
  )
}
