"use client"

import * as React from "react"
import { AnimatePresence, motion } from "motion/react"
import {
  ArchiveIcon,
  ArrowDownUpIcon,
  CheckCheckIcon,
  CheckIcon,
  InboxIcon,
  MailOpenIcon,
  MinusIcon,
  OctagonAlertIcon,
  PartyPopperIcon,
  SearchIcon,
  SearchXIcon,
  ShieldCheckIcon,
  TagIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { EmptyState } from "./empty-state"
import { useDebounced, useNow, useReducedMotionPref, useTouch } from "./hooks"
import { LabelPicker } from "./label-picker"
import { useMail, useMailActions, useMailContext, useMailEvent, useVisibleThreads } from "./mail-context"
import { MailListItem } from "./mail-list-item"
import { ActionButton, Hint, Keys, LabelDot, TEXT_ON_MUTED } from "./parts"
import { FOLDER_NAMES, groupThreads, queryTerms } from "./selectors"
import type { FolderId, SortOrder } from "./types"
import { useThreadActions } from "./use-thread-actions"

const SORTS: { value: SortOrder; label: string }[] = [
  { value: "default", label: "Default order" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "unread", label: "Unread first" },
]

const EMPTY: Record<FolderId, { title: string; description: string }> = {
  inbox: { title: "Inbox zero — nice work.", description: "New conversations will show up here." },
  snoozed: { title: "Nothing snoozed", description: "Snooze a conversation to bring it back when you need it." },
  drafts: { title: "No drafts", description: "Anything you start writing is saved here automatically." },
  sent: { title: "Nothing sent yet", description: "Messages you send will be kept here." },
  spam: { title: "No spam", description: "Suspicious messages will land here, out of your way." },
  trash: { title: "Trash is empty", description: "Deleted conversations stay here until you remove them for good." },
  archive: { title: "Nothing archived", description: "Archive conversations to clear your inbox without deleting anything." },
}

/** The list pane: title and filter, search and sort, then the conversations. */
export function MailList({ leading, onOpen }: { leading?: React.ReactNode; onOpen?: (id: string) => void }) {
  const view = useMail((s) => s.view)
  const labels = useMail((s) => s.labels)
  const selectedId = useMail((s) => s.selectedId)
  const checked = useMail((s) => s.checked)
  const anchorId = useMail((s) => s.anchorId)
  const loading = useMail((s) => s.loading)
  const actions = useMailActions()
  const threadActions = useThreadActions()
  const { all, visible, unread } = useVisibleThreads()
  const now = useNow()
  const touch = useTouch()
  const reduce = useReducedMotionPref()
  const listRef = React.useRef<HTMLDivElement>(null)
  const { config } = useMailContext()

  const label = view.label ? labels.find((l) => l.id === view.label) : null
  const title = label?.name ?? FOLDER_NAMES[view.folder]
  const terms = React.useMemo(() => queryTerms(view.query), [view.query])
  const groups = React.useMemo(() => groupThreads(visible, view.sort, now), [visible, view.sort, now])
  const ids = React.useMemo(() => visible.map((t) => t.id), [visible])
  const checkedSet = React.useMemo(() => new Set(checked), [checked])
  const focusId = selectedId && ids.includes(selectedId) ? selectedId : ids[0]

  const open = React.useCallback(
    (id: string, event: React.MouseEvent | React.KeyboardEvent) => {
      if (event.shiftKey && anchorId) {
        const [a, b] = [ids.indexOf(anchorId), ids.indexOf(id)].sort((x, y) => x - y)
        if (a >= 0) return actions.setChecked([...new Set([...checked, ...ids.slice(a, b + 1)])])
      }
      if (event.metaKey || event.ctrlKey) {
        return actions.setChecked(checked.includes(id) ? checked.filter((c) => c !== id) : [...checked, id], id)
      }
      actions.select(id)
      actions.setChecked(checked, id)
      onOpen?.(id)
    },
    [actions, anchorId, checked, ids, onOpen],
  )

  const check = React.useCallback(
    (id: string, on: boolean, range: boolean) => {
      if (range && anchorId && anchorId !== id) {
        const [a, b] = [ids.indexOf(anchorId), ids.indexOf(id)].sort((x, y) => x - y)
        if (a >= 0) {
          const span = ids.slice(a, b + 1)
          return actions.setChecked(on ? [...new Set([...checked, ...span])] : checked.filter((c) => !span.includes(c)), id)
        }
      }
      actions.setChecked(on ? [...checked, id] : checked.filter((c) => c !== id), id)
    },
    [actions, anchorId, checked, ids],
  )

  // Keep the open conversation in sight when it changes from the keyboard.
  React.useEffect(() => {
    if (!selectedId) return
    const row = listRef.current?.querySelector<HTMLElement>(`[data-thread-id="${CSS.escape(selectedId)}"]`)
    row?.scrollIntoView({ block: "nearest" })
  }, [selectedId])

  /** ↑ ↓ Home End move through the rows like a list box. */
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return
    if (!(event.target as HTMLElement).matches("[data-row-button]")) return
    event.preventDefault()
    const at = focusId ? ids.indexOf(focusId) : -1
    const next =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? ids.length - 1
          : Math.min(ids.length - 1, Math.max(0, at + (event.key === "ArrowDown" ? 1 : -1)))
    const id = ids[next]
    if (!id) return
    actions.select(id)
    requestAnimationFrame(() =>
      listRef.current?.querySelector<HTMLElement>(`[data-thread-id="${CSS.escape(id)}"] [data-row-button]`)?.focus(),
    )
  }

  let body: React.ReactNode
  if (loading) body = <ListSkeleton />
  else if (visible.length === 0) {
    if (view.query)
      body = (
        <EmptyState
          icon={SearchXIcon}
          title={<>No results for “{view.query}”</>}
          description="Try different words, or search for a name, an address or a subject."
        >
          <Button variant="outline" size="sm" onClick={() => actions.setView({ query: "" })}>
            Clear search
          </Button>
        </EmptyState>
      )
    else if (view.tab === "unread" && all.length > 0)
      body = (
        <EmptyState icon={PartyPopperIcon} title="You're all caught up." description="Nothing unread here.">
          <Button variant="outline" size="sm" onClick={() => actions.setView({ tab: "all" })}>
            Show all mail
          </Button>
        </EmptyState>
      )
    else if (label)
      body = (
        <EmptyState
          icon={TagIcon}
          title={`Nothing labelled ${label.name}`}
          description="Add this label to a conversation from its toolbar or with L."
        />
      )
    else body = <EmptyState icon={InboxIcon} {...EMPTY[view.folder]} />
  } else
    body = (
      <ul
        aria-label={`${title} conversations`}
        className={cn("grid grid-cols-1 gap-1 p-2", config.layout === "one" && "pb-24")}
        onKeyDown={onKeyDown}
      >
        <AnimatePresence initial={false}>
          {groups.map((group) =>
            [
              group.title ? (
                <motion.li
                  key={`group-${group.title}`}
                  layout={!reduce}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduce ? 0 : 0.18 }}
                  className="sticky top-0 z-20 -mx-2 bg-background/85 px-5 pt-2 pb-1.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase backdrop-blur-sm"
                >
                  {group.title}
                </motion.li>
              ) : null,
              ...group.threads.map((thread) => (
                <motion.li
                  key={thread.id}
                  data-thread-id={thread.id}
                  layout={!reduce}
                  initial={false}
                  exit={{ opacity: 0, height: 0, marginTop: -4, transition: { duration: reduce ? 0 : 0.2, ease: "easeOut" } }}
                  transition={{ layout: { duration: reduce ? 0 : 0.22, ease: [0.2, 0, 0, 1] } }}
                  className="overflow-hidden"
                >
                  <MailListItem
                    thread={thread}
                    selected={thread.id === selectedId}
                    checked={checkedSet.has(thread.id)}
                    selecting={checked.length > 0}
                    focusable={thread.id === focusId}
                    terms={terms}
                    now={now}
                    touch={touch}
                    actions={threadActions}
                    onOpen={open}
                    onCheck={check}
                  />
                </motion.li>
              )),
            ].filter(Boolean),
          )}
        </AnimatePresence>
      </ul>
    )

  return (
    <div className="isolate flex h-full min-w-0 flex-col bg-background">
      <div className="flex h-14 shrink-0 items-center gap-2 border-b px-3 sm:px-4">
        {checked.length > 0 ? (
          <BulkBar ids={checked} visibleIds={ids} />
        ) : (
          <>
            {leading}
            <h2 className="flex min-w-0 items-center gap-2 text-lg font-semibold tracking-tight">
              {label && <LabelDot color={label.color} className="size-2.5" />}
              <span className="truncate">{title}</span>
            </h2>
            <TabSwitch unread={unread} />
          </>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2 px-3 pt-3 pb-1 sm:px-4">
        <SearchBox />
        <SortMenu />
      </div>

      <ScrollArea ref={listRef} className="min-h-0 flex-1 [&_[data-slot=scroll-area-viewport]>div]:!block" aria-busy={loading}>
        {body}
      </ScrollArea>
    </div>
  )
}

function TabSwitch({ unread }: { unread: number }) {
  const tab = useMail((s) => s.view.tab)
  const { setView } = useMailActions()
  const touch = useMailContext().config.layout === "one"
  const options = [
    { value: "all" as const, label: "All mail" },
    { value: "unread" as const, label: "Unread" },
  ]
  return (
    <div
      role="group"
      aria-label="Show"
      className={cn("ml-auto flex shrink-0 items-center rounded-lg bg-muted p-0.5", touch ? "h-11" : "h-8")}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={tab === o.value}
          onClick={() => setView({ tab: o.value })}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-md px-2.5 text-[13px] font-medium whitespace-nowrap transition-[color,background-color,box-shadow] duration-150 outline-none",
            touch ? "h-10" : "h-7",
            "focus-visible:ring-2 focus-visible:ring-ring",
            tab === o.value ? "bg-background text-foreground shadow-xs dark:bg-input/40" : cn(TEXT_ON_MUTED, "hover:text-foreground"),
          )}
        >
          {o.label}
          {o.value === "unread" && unread > 0 && (
            <>
              <span
                aria-hidden
                className="inline-flex h-4 min-w-5 items-center justify-center rounded-full bg-primary px-1 font-mono text-[10px] font-semibold text-primary-foreground tabular-nums"
              >
                {unread}
              </span>
              <span className="sr-only">({unread})</span>
            </>
          )}
        </button>
      ))}
    </div>
  )
}

function SearchBox() {
  const query = useMail((s) => s.view.query)
  const { setView } = useMailActions()
  const [value, setValue] = React.useState(query)
  const debounced = useDebounced(value, 150)
  const input = React.useRef<HTMLInputElement>(null)
  const touch = useMailContext().config.layout === "one"

  React.useEffect(() => {
    if (debounced !== query) setView({ query: debounced })
    // Only the typed value drives this; outside changes are mirrored below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced])

  // "Clear search" in the empty state, or a link that sets the query.
  const [mirrored, setMirrored] = React.useState(query)
  if (query !== mirrored) {
    setMirrored(query)
    if (query !== debounced) setValue(query)
  }

  useMailEvent((event) => {
    if (event.type === "focus-search") {
      input.current?.focus()
      input.current?.select()
    }
  })

  return (
    <div className="relative min-w-0 flex-1">
      <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <input
        ref={input}
        type="search"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            if (value) setValue("")
            else input.current?.blur()
            e.stopPropagation()
          }
          if (e.key === "Enter") setView({ query: value })
        }}
        placeholder="Search mail"
        aria-label="Search mail"
        className={cn(
          "w-full min-w-0 rounded-md border border-input bg-transparent pr-14 pl-8 text-sm shadow-xs transition-[color,box-shadow] outline-none dark:bg-input/30",
          touch ? "h-10 text-base" : "h-9",
          "placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
          "[&::-webkit-search-cancel-button]:appearance-none",
        )}
      />
      <div className="absolute inset-y-0 right-1.5 flex items-center">
        {value ? (
          <Button
            variant="ghost"
            size="icon-xs"
            aria-label="Clear search"
            onClick={() => {
              setValue("")
              setView({ query: "" })
              input.current?.focus()
            }}
            className="text-muted-foreground"
          >
            <XIcon />
          </Button>
        ) : (
          <Keys keys="/" className="pointer-events-none mr-1" />
        )}
      </div>
    </div>
  )
}

function SortMenu() {
  const sort = useMail((s) => s.view.sort)
  const { setView } = useMailActions()
  const current = SORTS.find((s) => s.value === sort)?.label
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              aria-label={`Sort: ${current}`}
              className="shrink-0 text-muted-foreground hover:text-foreground"
            >
              <ArrowDownUpIcon />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>
          <Hint label={`Sort: ${current}`} />
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel className="text-xs text-muted-foreground">Sort by</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={sort} onValueChange={(value) => setView({ sort: value as SortOrder })}>
          {SORTS.map((s) => (
            <DropdownMenuRadioItem key={s.value} value={s.value}>
              {s.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Replaces the list header while rows are ticked. */
function BulkBar({ ids, visibleIds }: { ids: string[]; visibleIds: string[] }) {
  const { setChecked } = useMailActions()
  const threads = useMail((s) => s.threads)
  const view = useMail((s) => s.view)
  const actions = useThreadActions()
  const { config } = useMailContext()
  const chosen = threads.filter((t) => ids.includes(t.id))
  const allVisible = visibleIds.length > 0 && visibleIds.every((id) => ids.includes(id))
  const folder = view.label ? null : view.folder
  const anyUnread = chosen.some((t) => t.unread)
  const compact = config.layout === "one"

  return (
    <div className="flex min-w-0 flex-1 items-center gap-1">
      <button
        type="button"
        role="checkbox"
        aria-checked={allVisible ? "true" : "mixed"}
        aria-label={allVisible ? "Clear selection" : "Select all"}
        onClick={() => setChecked(allVisible ? [] : visibleIds)}
        className="mr-1.5 ml-1 flex size-[18px] shrink-0 items-center justify-center rounded-[5px] border border-primary bg-primary text-primary-foreground shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        {allVisible ? <CheckIcon className="size-3.5" strokeWidth={3} /> : <MinusIcon className="size-3.5" strokeWidth={3} />}
      </button>
      <span className="mr-auto truncate text-sm font-medium" aria-live="polite">
        <span className="font-mono tabular-nums">{ids.length}</span> selected
      </span>
      {folder === "trash" ? (
        <>
          <ActionButton label="Restore to inbox" icon={InboxIcon} onClick={() => actions.restore(ids)} />
          <ActionButton label="Delete forever" icon={Trash2Icon} destructive onClick={() => actions.deleteForever(ids)} />
        </>
      ) : folder === "spam" ? (
        <>
          <ActionButton label="Not spam" icon={ShieldCheckIcon} onClick={() => actions.notSpam(ids)} />
          <ActionButton label="Move to trash" keys="#" icon={Trash2Icon} onClick={() => actions.trash(ids)} />
        </>
      ) : (
        <>
          {folder === "archive" ? (
            <ActionButton label="Move to Inbox" icon={InboxIcon} onClick={() => actions.restore(ids)} />
          ) : (
            <ActionButton label="Archive" keys="E" icon={ArchiveIcon} onClick={() => actions.archive(ids)} />
          )}
          {!compact && <ActionButton label="Move to spam" keys="!" icon={OctagonAlertIcon} onClick={() => actions.spam(ids)} />}
          <ActionButton label="Move to trash" keys="#" icon={Trash2Icon} onClick={() => actions.trash(ids)} />
        </>
      )}
      <ActionButton
        label={anyUnread ? "Mark as read" : "Mark as unread"}
        icon={anyUnread ? MailOpenIcon : CheckCheckIcon}
        onClick={() => actions.setRead(ids, anyUnread)}
      />
      {folder !== "trash" && folder !== "spam" && (
        <Popover>
          <Tooltip>
            <TooltipTrigger asChild>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Labels" className="text-muted-foreground hover:text-foreground">
                  <TagIcon />
                </Button>
              </PopoverTrigger>
            </TooltipTrigger>
            <TooltipContent>
              <Hint label="Labels" keys="L" />
            </TooltipContent>
          </Tooltip>
          <PopoverContent align="end" className="w-60 p-0">
            <LabelPicker ids={ids} actions={actions} />
          </PopoverContent>
        </Popover>
      )}
      <ActionButton label="Clear selection" keys="Esc" icon={XIcon} onClick={() => setChecked([], null)} />
    </div>
  )
}

function ListSkeleton() {
  return (
    <div role="status">
      <div className="grid gap-1 p-2" aria-hidden>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex gap-3 rounded-lg px-3 py-3">
            <Skeleton className="size-9 shrink-0 rounded-full" />
            <div className="grid flex-1 gap-2 pt-0.5">
              <div className="flex items-center justify-between gap-4">
                <Skeleton className="h-3.5" style={{ width: `${36 + ((i * 17) % 28)}%` }} />
                <Skeleton className="h-3 w-14" />
              </div>
              <Skeleton className="h-3.5" style={{ width: `${58 + ((i * 23) % 30)}%` }} />
              <Skeleton className="h-3 w-[88%]" />
            </div>
          </div>
        ))}
      </div>
      <span className="sr-only">Loading conversations</span>
    </div>
  )
}
