"use client"

import * as React from "react"
import { MailIcon, MessageSquareIcon, PhoneIcon, StarIcon } from "lucide-react"
import { useShallow } from "zustand/react/shallow"
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "@/components/ui/context-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { ContactAvatar, Highlight, LabelChips, NewBadge, StatusIndicator } from "./bits"
import { commands } from "./commands"
import { ContactMenuItems, RowMenu, useActionHrefs } from "./contact-menu"
import { onRowsKeyDown, rowClick, SelectBox } from "./contact-list"
import { ListEmptyState } from "./empty-state"
import { useVisible } from "./hooks"
import { fullName, isNew } from "./logic"
import { useContacts } from "./store"
import type { Contact } from "./types"

function CardAction({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  return (
    <a
      href={href || undefined}
      role={href ? undefined : "link"}
      aria-label={label}
      aria-disabled={!href || undefined}
      onClick={(e) => e.stopPropagation()}
      className="flex h-9 flex-1 items-center justify-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset aria-disabled:pointer-events-none aria-disabled:opacity-40 pointer-coarse:h-10 [&_svg]:size-3.5"
    >
      {children}
    </a>
  )
}

interface CardProps {
  contact: Contact
  query: string
  active: boolean
  selected: boolean
  selecting: boolean
  now: number
  order: string[]
}

const ContactCard = React.memo(function ContactCard({ contact: c, query, active, selected, selecting, now, order }: CardProps) {
  const href = useActionHrefs(c)
  return (
    <ContextMenu>
      <ContextMenuTrigger
        render={
          <div
            data-active={active || undefined}
            className={cn(
              "group/row relative flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow duration-200 ease-out hover:shadow-md data-popup-open:shadow-md",
              (active || selected) && "border-foreground/25 shadow-md"
            )}
          />
        }
      >
        <span aria-hidden className="absolute inset-x-0 top-0 h-14 bg-muted" />
        <button
          type="button"
          data-row-button
          data-id={c.id}
          aria-current={active ? "true" : undefined}
          aria-pressed={selecting ? selected : undefined}
          onClick={(e) => rowClick(e, c.id, order, selecting)}
          className="relative flex flex-1 flex-col items-center px-4 pt-6 pb-4 text-center outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
        >
          <ContactAvatar person={c} size={64} className={cn("ring-4 ring-card", selected && "opacity-60")} />
          <span className="mt-3 flex max-w-full items-center gap-1.5">
            <Highlight text={fullName(c)} query={query} className="truncate text-sm font-medium" />
            {isNew(c, now) && <NewBadge />}
          </span>
          <StatusIndicator status={c.status} className="mt-1" />
          <Highlight text={c.email} query={query} className="mt-1.5 max-w-full truncate text-[13px] text-muted-foreground" />
          <LabelChips ids={c.labels} className="mt-3 min-h-5 flex-wrap justify-center" />
        </button>
        <div className="relative flex divide-x border-t">
          <CardAction href={href.call} label={`Call ${c.firstName}`}>
            <PhoneIcon />
            Call
          </CardAction>
          <CardAction href={href.email} label={`Email ${c.firstName}`}>
            <MailIcon />
            Email
          </CardAction>
          <CardAction href={href.message} label={`Message ${c.firstName}`}>
            <MessageSquareIcon />
            Message
          </CardAction>
        </div>

        <SelectBox contact={c} selected={selected} selecting={selecting} order={order} className="top-6 left-1/2 size-16 -translate-x-1/2" />
        {!selecting && c.place === "contacts" && (
          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  aria-label={c.favourite ? `Remove ${fullName(c)} from Favourites` : `Add ${fullName(c)} to Favourites`}
                  aria-pressed={c.favourite}
                  onClick={() => commands.toggleFavourite(c.id)}
                  className={cn(
                    "absolute top-2 left-2 inline-flex size-8 items-center justify-center rounded-md text-muted-foreground transition-[color,opacity] outline-none hover:bg-background/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-10",
                    !c.favourite && "opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100"
                  )}
                />
              }
            >
              <StarIcon className={cn("size-4", c.favourite && "fill-foreground text-foreground")} />
            </TooltipTrigger>
            <TooltipContent side="top">{c.favourite ? "Unfavourite" : "Favourite"}</TooltipContent>
          </Tooltip>
        )}
        {!selecting && (
          <span className="absolute top-2 right-2">
            <RowMenu contact={c} className="hover:bg-background/70" />
          </span>
        )}
      </ContextMenuTrigger>
      <ContextMenuContent className="w-48">
        <ContactMenuItems contact={c} kind="context" />
      </ContextMenuContent>
    </ContextMenu>
  )
})

export function ContactGrid() {
  const { list } = useVisible()
  const { activeId, selected, selectMode, now, query } = useContacts(
    useShallow((s) => ({ activeId: s.activeId, selected: s.selection, selectMode: s.selectMode, now: s.now, query: s.filters.query }))
  )
  const order = React.useMemo(() => list.map((c) => c.id), [list])
  const set = React.useMemo(() => new Set(selected), [selected])
  const selecting = selectMode || selected.length > 0
  return (
    <div
      className="@container/list min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-3 pb-28 [scrollbar-width:thin]"
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          const rows = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-row-button]")]
          const i = rows.indexOf(document.activeElement as HTMLElement)
          if (i >= 0) {
            e.preventDefault()
            rows[Math.max(0, Math.min(rows.length - 1, i + (e.key === "ArrowRight" ? 1 : -1)))]?.focus()
          }
        } else onRowsKeyDown(e, order)
      }}
    >
      {list.length === 0 ? (
        <ListEmptyState />
      ) : (
        <ul className="grid grid-cols-1 gap-3 @min-[26rem]/list:grid-cols-2 @min-[46rem]/list:grid-cols-3 @min-[62rem]/list:grid-cols-4">
          {list.map((c) => (
            <li key={c.id} className="flex">
              <div className="flex w-full flex-col *:flex-1">
                <ContactCard contact={c} query={query} active={c.id === activeId} selected={set.has(c.id)} selecting={selecting} now={now} order={order} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
