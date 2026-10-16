"use client"

import * as React from "react"
import { BanIcon, ShieldAlertIcon } from "lucide-react"
import { useShallow } from "zustand/react/shallow"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "@/components/ui/context-menu"
import { cn } from "@/lib/utils"
import { ContactAvatar, FavouriteStar, Highlight, LabelChips, NewBadge, StatusIndicator } from "./bits"
import { commands } from "./commands"
import { ContactMenuItems, QuickActions, RowMenu } from "./contact-menu"
import { ListEmptyState } from "./empty-state"
import { useVisible, type Layout } from "./hooks"
import { formatPhone, fullName, isNew, matchField, noteSnippet, type Group } from "./logic"
import { selection } from "./selection"
import { useContacts } from "./store"
import type { Contact } from "./types"

/** Click: open. Shift+click: select a range. Ctrl/⌘+click, or any click while selecting: select one. */
export function rowClick(e: React.MouseEvent | React.KeyboardEvent, id: string, order: string[], selecting: boolean) {
  if (e.shiftKey) return selection.range(id, order)
  if (e.metaKey || e.ctrlKey || selecting) return selection.toggle(id)
  commands.open(id)
}

/** ↑/↓, Home and End move between rows; Space selects. Rows are real buttons, so Enter opens. */
export function onRowsKeyDown(e: React.KeyboardEvent<HTMLElement>, order: string[]) {
  const rows = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-row-button]")]
  const i = rows.indexOf(document.activeElement as HTMLElement)
  if (i < 0) return
  const go = (n: number) => {
    e.preventDefault()
    rows[Math.max(0, Math.min(rows.length - 1, n))]?.focus()
  }
  if (e.key === "ArrowDown") go(i + 1)
  else if (e.key === "ArrowUp") go(i - 1)
  else if (e.key === "Home") go(0)
  else if (e.key === "End") go(rows.length - 1)
  else if (e.key === " ") {
    e.preventDefault()
    const id = rows[i].dataset.id!
    if (e.shiftKey) selection.range(id, order)
    else selection.toggle(id)
  }
}

/** The checkbox over a row's or card's photo: on hover, or always while selecting. */
export function SelectBox({ contact, selected, selecting, order, className }: { contact: Contact; selected: boolean; selecting: boolean; order: string[]; className?: string }) {
  return (
    <span
      className={cn(
        "absolute z-[1] flex items-center justify-center rounded-full ring-1 ring-border transition-opacity duration-150",
        selecting || selected ? "bg-background opacity-100" : "bg-background/85 opacity-0 group-hover/row:opacity-100 focus-within:opacity-100 pointer-coarse:hidden",
        className
      )}
    >
      <Checkbox
        checked={selected}
        aria-label={`Select ${fullName(contact)}`}
        tabIndex={-1}
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          if (e.shiftKey) selection.range(contact.id, order)
          else selection.toggle(contact.id)
        }}
        className="size-4.5 rounded-[5px] bg-background"
      />
    </span>
  )
}

interface RowProps {
  contact: Contact
  query: string
  active: boolean
  selected: boolean
  selecting: boolean
  phone: boolean
  now: number
  order: string[]
  /** Label chips before "+N": one when the list is narrow, so the e-mail keeps its room. */
  maxChips: number
}

export const ContactRow = React.memo(function ContactRow({ contact: c, query, active, selected, selecting, phone, now, order, maxChips }: RowProps) {
  const [menuOpen, setMenuOpen] = React.useState(false)
  const ref = React.useRef<HTMLButtonElement>(null)
  const field = query ? matchField(c, query) : "name"
  React.useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: "nearest" })
  }, [active])

  const second =
    field === "note" ? (
      <>
        <span className="font-medium text-foreground/70">Note · </span>
        <Highlight text={noteSnippet(c, query)} query={query} />
      </>
    ) : field === "company" ? (
      <Highlight text={[c.jobTitle, c.company].filter(Boolean).join(" · ")} query={query} />
    ) : field === "phone" ? (
      <span className="font-mono tabular-nums">{formatPhone(c.phone)}</span>
    ) : field === "city" ? (
      <Highlight text={c.city} query={query} />
    ) : (
      <Highlight text={c.email} query={query} />
    )

  return (
    <ContextMenu>
      <ContextMenuTrigger
        render={
          <div
            data-active={active || undefined}
            data-selected={selected || undefined}
            className="group/row relative mx-2 rounded-lg [--row-bg:var(--card)] data-active:[--row-bg:var(--accent)] data-selected:[--row-bg:var(--accent)] hover:[--row-bg:var(--accent)] data-popup-open:[--row-bg:var(--accent)]"
          />
        }
      >
        <button
          ref={ref}
          type="button"
          data-row-button
          data-id={c.id}
          aria-current={active ? "true" : undefined}
          aria-pressed={selecting ? selected : undefined}
          onClick={(e) => rowClick(e, c.id, order, selecting)}
          className={cn(
            "grid w-full items-center gap-x-3 rounded-lg bg-(--row-bg) py-2.5 pl-3 text-left transition-colors duration-150 outline-none select-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset pointer-coarse:min-h-14",
            phone ? "grid-cols-[auto_minmax(0,1fr)] pr-12" : selecting ? "grid-cols-[auto_minmax(0,1fr)_auto_auto] pr-3" : "grid-cols-[auto_minmax(0,1fr)_auto_auto] pr-11",
            menuOpen && "bg-accent"
          )}
        >
          <ContactAvatar person={c} size={40} className={cn(selected && "opacity-60")} />
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="flex min-w-0 items-center gap-1.5">
              <Highlight text={fullName(c)} query={field === "name" ? query : ""} className="truncate text-sm font-medium text-foreground" />
              {c.favourite && <FavouriteStar />}
              {isNew(c, now) && <NewBadge />}
            </span>
            {phone ? (
              <span className="flex items-center gap-2">
                <StatusIndicator status={c.status} />
                <LabelChips ids={c.labels} dots />
              </span>
            ) : (
              <span className="truncate text-[13px] text-muted-foreground group-hover/row:text-foreground/65 group-data-active/row:text-foreground/65 group-data-selected/row:text-foreground/65 group-data-popup-open/row:text-foreground/65">{second}</span>
            )}
          </span>
          {!phone && (
            <>
              <span
                className={cn(
                  "flex min-w-0 items-center justify-end gap-4 transition-opacity duration-150",
                  !selecting && "group-hover/row:opacity-0 group-focus-within/row:opacity-0 pointer-coarse:opacity-100!"
                )}
              >
                <span className="hidden w-38 font-mono text-xs text-muted-foreground tabular-nums @min-[50rem]/list:block">{formatPhone(c.phone) || "—"}</span>
                <span className="hidden w-28 truncate text-xs text-muted-foreground @min-[50rem]/list:block">{c.city}</span>
                <LabelChips ids={c.labels} max={maxChips} className="hidden @min-[30rem]/list:inline-flex" />
              </span>
              <StatusIndicator
                status={c.status}
                className={cn("w-[4.75rem] transition-opacity duration-150", !selecting && "group-hover/row:opacity-0 group-focus-within/row:opacity-0 pointer-coarse:opacity-100!")}
              />
            </>
          )}
        </button>

        <SelectBox contact={c} selected={selected} selecting={selecting} order={order} className="top-1/2 left-3 size-10 -translate-y-1/2" />

        {!selecting && !phone && (
          <span
            className={cn(
              "pointer-events-none absolute inset-y-0 right-10 flex items-center pr-1 pl-8 opacity-0 transition-opacity duration-150 [mask-image:linear-gradient(to_right,transparent,black_24px)]",
              "group-hover/row:pointer-events-auto group-hover/row:opacity-100 group-focus-within/row:pointer-events-auto group-focus-within/row:opacity-100 pointer-coarse:hidden",
              "bg-(--row-bg)"
            )}
          >
            <QuickActions contact={c} />
          </span>
        )}
        {!selecting && (
          <span className="absolute inset-y-0 right-1.5 flex items-center">
            <RowMenu contact={c} onOpenChange={setMenuOpen} />
          </span>
        )}
      </ContextMenuTrigger>
      <ContextMenuContent className="w-48">
        <ContactMenuItems contact={c} kind="context" />
      </ContextMenuContent>
    </ContextMenu>
  )
})

/** The muted note on top of Spam and Blocked, with the folder-wide action. */
function FolderBanner({ ids }: { ids: string[] }) {
  const folder = useContacts((s) => s.filters.folder)
  if (folder !== "spam" && folder !== "blocked") return null
  const spam = folder === "spam"
  return (
    <div className="mx-4 mt-3 mb-1 flex items-start gap-3 rounded-lg border bg-muted/50 px-3 py-2.5 text-[13px] text-muted-foreground">
      {spam ? <ShieldAlertIcon className="mt-0.5 size-4 shrink-0" /> : <BanIcon className="mt-0.5 size-4 shrink-0" />}
      <p className="min-w-0 flex-1">
        {spam
          ? "Contacts marked as spam stay out of All Contacts, search in other apps and suggestions."
          : "Blocked contacts can't e-mail, message or invite you. They stay here until you unblock them."}
      </p>
      {ids.length > 0 && (
        <Button size="xs" variant="outline" className="shrink-0" onClick={() => (spam ? commands.notSpam(ids) : commands.unblock(ids))}>
          {spam ? "Not spam" : "Unblock all"}
        </Button>
      )}
    </div>
  )
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("")

/** A–Z down the list's right edge: letters with nobody are muted; press (or drag) to jump. */
function AlphabetRail({ groups, scrollRef, idPrefix }: { groups: Group[]; scrollRef: React.RefObject<HTMLDivElement | null>; idPrefix: string }) {
  const present = new Map(groups.map((g) => [g.key, g.items.length]))
  const jump = (letter: string) => {
    const keys = groups.map((g) => g.key)
    const target = keys.includes(letter) ? letter : keys.find((k) => k > letter) ?? keys[keys.length - 1]
    const section = document.getElementById(`${idPrefix}-${target}`)
    const box = scrollRef.current
    if (section && box) box.scrollTo({ top: section.offsetTop, behavior: "auto" })
  }
  const scrub = (e: React.PointerEvent) => {
    if (e.buttons !== 1 && e.pointerType === "mouse") return
    const el = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null
    const letter = el?.dataset.letter
    if (letter && present.has(letter)) jump(letter)
  }
  return (
    <nav
      aria-label="Jump to letter"
      className="absolute inset-y-0 right-0 z-20 flex w-5 touch-none flex-col items-center justify-center py-2 select-none"
      onPointerDown={(e) => {
        ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
        scrub(e)
      }}
      onPointerMove={scrub}
    >
      {LETTERS.map((l) => {
        const n = present.get(l)
        return (
          <button
            key={l}
            type="button"
            data-letter={l}
            aria-label={n ? `Jump to ${l}, ${n} ${n === 1 ? "contact" : "contacts"}` : `No contacts under ${l}`}
            aria-disabled={!n || undefined}
            tabIndex={n ? 0 : -1}
            onClick={() => n && jump(l)}
            className={cn(
              "flex h-[min(1.05rem,calc((100%-1rem)/26))] min-h-2.5 w-5 items-center justify-center rounded text-[10px] leading-none font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring",
              n ? "text-foreground/80 hover:bg-accent hover:text-foreground" : "text-muted-foreground/45"
            )}
          >
            {l}
          </button>
        )
      })}
    </nav>
  )
}

export function ContactList({ layout }: { layout: Layout }) {
  const { list, groups } = useVisible()
  const { sort, activeId, selected, selectMode, now, query } = useContacts(
    useShallow((s) => ({ sort: s.sort, activeId: s.activeId, selected: s.selection, selectMode: s.selectMode, now: s.now, query: s.filters.query }))
  )
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const idPrefix = React.useId().replace(/:/g, "")
  const order = React.useMemo(() => list.map((c) => c.id), [list])
  const selecting = selectMode || selected.length > 0
  const set = React.useMemo(() => new Set(selected), [selected])
  const rail = sort.field === "name" && groups.length > 0
  const phone = layout === "phone"
  const [maxChips, setMaxChips] = React.useState(2)
  React.useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => setMaxChips(entry.contentRect.width < 620 ? 1 : 2))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={scrollRef}
        className={cn("@container/list relative isolate min-h-0 flex-1 overflow-y-auto overscroll-contain pb-28 [scrollbar-width:thin]", rail && "pr-5")}
        onKeyDown={(e) => onRowsKeyDown(e, order)}
      >
        <FolderBanner ids={order} />
        {groups.length === 0 ? (
          <ListEmptyState />
        ) : (
          groups.map((g) => (
            <section key={g.key} id={`${idPrefix}-${g.key}`} aria-label={`${g.title}, ${g.items.length}`}>
              <h3 className="sticky top-0 z-10 flex items-center gap-3 bg-card/95 px-5 pt-3 pb-1.5 text-xs font-semibold text-foreground backdrop-blur-sm">
                <span>
                  {g.title} <span className="font-mono font-normal text-muted-foreground tabular-nums">· {g.items.length}</span>
                </span>
                <span aria-hidden className="h-px flex-1 bg-border" />
              </h3>
              <ul className="space-y-px">
                {g.items.map((c) => (
                  <li key={c.id}>
                    <ContactRow
                      contact={c}
                      query={query}
                      active={c.id === activeId}
                      selected={set.has(c.id)}
                      selecting={selecting}
                      phone={phone}
                      now={now}
                      order={order}
                      maxChips={maxChips}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
      {rail && <AlphabetRail groups={groups} scrollRef={scrollRef} idPrefix={idPrefix} />}
    </div>
  )
}
