"use client"

import * as React from "react"
import {
  ArchiveIcon,
  ChevronDownIcon,
  ClockIcon,
  FileTextIcon,
  InboxIcon,
  OctagonAlertIcon,
  PenSquareIcon,
  PlusIcon,
  SendIcon,
  Trash2Icon,
  type LucideIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { MailAvatar } from "./mail-avatar"
import { useMail, useMailActions } from "./mail-context"
import { Count, Hint, LABEL_COLORS, LABEL_STYLES, LabelDot } from "./parts"
import { FOLDER_NAMES, FOLDERS, folderCounts, labelCounts } from "./selectors"
import type { FolderId, LabelColor } from "./types"

export const FOLDER_ICONS: Record<FolderId, LucideIcon> = {
  inbox: InboxIcon,
  snoozed: ClockIcon,
  drafts: FileTextIcon,
  sent: SendIcon,
  spam: OctagonAlertIcon,
  trash: Trash2Icon,
  archive: ArchiveIcon,
}

const FOLDER_KEYS: Partial<Record<FolderId, string>> = { inbox: "G I", sent: "G S", drafts: "G D" }

/** The folder pane: Compose, mailboxes, labels, and you. `collapsed` draws it as an icon rail. */
export function MailSidebar({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const threads = useMail((s) => s.threads)
  const labels = useMail((s) => s.labels)
  const view = useMail((s) => s.view)
  const me = useMail((s) => s.me)
  const actions = useMailActions()
  const counts = React.useMemo(() => folderCounts(threads), [threads])
  const perLabel = React.useMemo(() => labelCounts(threads), [threads])
  const [labelsOpen, setLabelsOpen] = React.useState(true)

  const go = (fn: () => void) => {
    fn()
    actions.select(null)
    onNavigate?.()
  }

  return (
    <div className="flex h-full min-w-0 flex-col overflow-x-hidden bg-sidebar text-sidebar-foreground">
      <div className={cn("flex h-14 shrink-0 items-center border-b", collapsed ? "justify-center px-2" : "px-3")}>
        {collapsed ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button size="icon" aria-label="Compose" onClick={() => go(() => actions.openCompose())}>
                <PenSquareIcon />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">
              <Hint label="Compose" keys="C" />
            </TooltipContent>
          </Tooltip>
        ) : (
          <Button className="w-full justify-start gap-2 shadow-xs" onClick={() => go(() => actions.openCompose())}>
            <PenSquareIcon />
            Compose
            <span className="ml-auto font-mono text-[11px] font-normal opacity-60">C</span>
          </Button>
        )}
      </div>

      <ScrollArea className="min-h-0 flex-1 [&_[data-slot=scroll-area-viewport]>div]:!block">
        <div className={cn("py-3", collapsed ? "px-2" : "px-2.5")}>
          {!collapsed && <SectionTitle>Mailboxes</SectionTitle>}
          <nav aria-label="Mailboxes" className="grid gap-0.5">
            {FOLDERS.map((folder) => (
              <NavItem
                key={folder}
                icon={FOLDER_ICONS[folder]}
                label={FOLDER_NAMES[folder]}
                keys={FOLDER_KEYS[folder]}
                count={counts[folder]}
                active={!view.label && view.folder === folder}
                collapsed={collapsed}
                badge={folder === "inbox"}
                onClick={() => go(() => actions.openFolder(folder))}
              />
            ))}
          </nav>

          <Separator className="my-3" />

          {collapsed ? (
            <nav aria-label="Labels" className="grid gap-0.5">
              {labels.map((label) => (
                <NavItem
                  key={label.id}
                  dot={label.color}
                  label={label.name}
                  count={perLabel[label.id] ?? 0}
                  active={view.label === label.id}
                  collapsed
                  onClick={() => go(() => actions.openLabel(label.id))}
                />
              ))}
            </nav>
          ) : (
            <>
              <button
                type="button"
                aria-expanded={labelsOpen}
                aria-controls="mail-labels"
                onClick={() => setLabelsOpen((o) => !o)}
                className="group/labels mb-1 flex h-7 w-full items-center gap-1 rounded-md px-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                Labels
                <ChevronDownIcon
                  className={cn(
                    "size-3.5 transition-transform duration-200 ease-out motion-reduce:transition-none",
                    !labelsOpen && "-rotate-90",
                  )}
                />
              </button>
              <div
                id="mail-labels"
                className={cn(
                  "grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none",
                  labelsOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
                )}
                inert={!labelsOpen}
              >
                <nav aria-label="Labels" className="grid min-h-0 gap-0.5 overflow-hidden">
                  {labels.map((label) => (
                    <NavItem
                      key={label.id}
                      dot={label.color}
                      label={label.name}
                      count={perLabel[label.id] ?? 0}
                      active={view.label === label.id}
                      onClick={() => go(() => actions.openLabel(label.id))}
                    />
                  ))}
                  <NewLabel />
                </nav>
              </div>
            </>
          )}
        </div>
      </ScrollArea>

      <div className={cn("flex h-14 shrink-0 items-center gap-2.5 border-t", collapsed ? "justify-center px-2" : "px-3")}>
        <MailAvatar person={me} size="sm" />
        {!collapsed && (
          <div className="min-w-0 leading-tight">
            <div className="truncate text-sm font-medium">{me.name}</div>
            <div className="truncate text-xs text-muted-foreground">{me.email}</div>
          </div>
        )}
      </div>
    </div>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-1 flex h-7 items-center px-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">{children}</div>
  )
}

function NavItem({
  icon: Icon,
  dot,
  label,
  keys,
  count,
  active,
  collapsed,
  badge,
  onClick,
}: {
  badge?: boolean
  icon?: LucideIcon
  dot?: LabelColor
  label: string
  keys?: string
  count: number
  active: boolean
  collapsed?: boolean
  onClick: () => void
}) {
  const item = (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? (count ? `${label}, ${count}` : label) : undefined}
      className={cn(
        "relative flex h-9 w-full min-w-0 items-center gap-2.5 rounded-md text-sm transition-colors duration-150 outline-none",
        "focus-visible:ring-2 focus-visible:ring-ring",
        collapsed ? "justify-center px-0" : "px-2",
        active ? "bg-accent font-medium text-accent-foreground" : "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "absolute top-1.5 bottom-1.5 left-0 w-0.5 rounded-full bg-primary transition-opacity duration-150",
          active ? "opacity-100" : "opacity-0",
        )}
      />
      {Icon ? (
        <Icon className={cn("size-4 shrink-0", active && "text-foreground")} />
      ) : (
        <span className="flex size-4 shrink-0 items-center justify-center">
          <LabelDot color={dot ?? "violet"} />
        </span>
      )}
      {!collapsed && <span className="min-w-0 flex-1 truncate text-left">{label}</span>}
      {!collapsed && <Count value={count} active={active} />}
      {collapsed && count > 0 && badge && (
        <span className="absolute top-1 right-1 min-w-3.5 rounded-full bg-primary px-1 font-mono text-[9px] leading-3.5 font-semibold text-primary-foreground tabular-nums">
          {count}
        </span>
      )}
    </button>
  )

  if (!collapsed && !keys) return item
  return (
    <Tooltip delayDuration={collapsed ? 150 : 700}>
      <TooltipTrigger asChild>{item}</TooltipTrigger>
      <TooltipContent side="right">
        <Hint label={collapsed && count ? `${label} · ${count}` : label} keys={keys} />
      </TooltipContent>
    </Tooltip>
  )
}

function NewLabel() {
  const actions = useMailActions()
  const labels = useMail((s) => s.labels)
  const [open, setOpen] = React.useState(false)
  const [name, setName] = React.useState("")
  const [color, setColor] = React.useState<LabelColor>("violet")
  const trimmed = name.trim()
  const taken = labels.some((l) => l.name.toLowerCase() === trimmed.toLowerCase())

  const create = (event: React.FormEvent) => {
    event.preventDefault()
    if (!trimmed || taken) return
    actions.addLabel(trimmed, color)
    setName("")
    setOpen(false)
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) setColor(LABEL_COLORS[labels.length % LABEL_COLORS.length])
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          className="flex h-9 w-full items-center gap-2.5 rounded-md px-2 text-sm text-muted-foreground transition-colors outline-none hover:bg-accent/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <PlusIcon className="size-4" />
          New label
        </button>
      </PopoverTrigger>
      <PopoverContent side="right" align="start" className="w-64 p-3">
        <form onSubmit={create} className="grid gap-3">
          <div className="grid gap-1.5">
            <label htmlFor="new-label-name" className="text-xs font-medium">
              Label name
            </label>
            <Input
              id="new-label-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Clients"
              autoComplete="off"
              maxLength={24}
              aria-invalid={taken || undefined}
              className="h-8"
              autoFocus
            />
            {taken && <p className="text-xs text-destructive">A label with this name already exists.</p>}
          </div>
          <fieldset className="grid gap-1.5">
            <legend className="mb-1.5 text-xs font-medium">Colour</legend>
            <div className="flex gap-2" role="radiogroup" aria-label="Label colour">
              {LABEL_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={color === c}
                  aria-label={c}
                  onClick={() => setColor(c)}
                  className={cn(
                    "size-6 rounded-full ring-offset-2 ring-offset-popover transition-shadow outline-none focus-visible:ring-2",
                    LABEL_STYLES[c].swatch,
                    color === c ? "ring-2" : "ring-0",
                  )}
                />
              ))}
            </div>
          </fieldset>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={!trimmed || taken}>
              Create label
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  )
}
