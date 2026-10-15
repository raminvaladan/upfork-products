"use client"

import * as React from "react"
import {
  ArchiveIcon,
  ArrowLeftIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ForwardIcon,
  InboxIcon,
  MoreVerticalIcon,
  OctagonAlertIcon,
  ReplyAllIcon,
  ReplyIcon,
  ShieldCheckIcon,
  StarIcon,
  TagIcon,
  Trash2Icon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { LabelPicker } from "./label-picker"
import { useMail, useMailActions, useMailContext, useMailEvent, useVisibleThreads } from "./mail-context"
import { ActionButton, Hint, LabelDot, LabelPill } from "./parts"
import { SnoozeMenu } from "./snooze-menu"
import { ThreadMenuItems } from "./thread-menu"
import type { Thread } from "./types"
import { useThreadActions } from "./use-thread-actions"

/**
 * The reading pane's toolbar. Its left side fits the conversation's folder; the right side replies, steps through
 * the list and holds the ⋮ menu. With no conversation open it stays in place, disabled, so the header line holds.
 */
export function MailToolbar({ thread, onBack }: { thread: Thread | null; onBack?: () => void }) {
  const actions = useThreadActions()
  const { emit, config } = useMailContext()
  const { select } = useMailActions()
  const labels = useMail((s) => s.labels)
  const { visible } = useVisibleThreads()
  const ids = thread ? [thread.id] : []
  const disabled = !thread
  const folder = thread?.folder ?? "inbox"
  const compact = config.layout === "one"
  // A draft isn't answered: it opens in Compose instead.
  const canReply = !!thread && thread.folder !== "drafts"

  const position = thread ? visible.findIndex((t) => t.id === thread.id) : -1
  const step = (by: number) => {
    const next = visible[position + by]
    if (next) select(next.id)
  }
  const threadLabels = thread ? thread.labels.map((id) => labels.find((l) => l.id === id)).filter((l) => !!l) : []

  const star = (
    <ActionButton
      label={thread?.starred ? "Unstar" : "Star"}
      keys="S"
      icon={StarIcon}
      pressed={thread?.starred ?? false}
      iconClassName={thread?.starred ? "fill-foreground text-foreground" : undefined}
      disabled={disabled}
      onClick={() => actions.toggleStar(ids)}
    />
  )
  const trash = <ActionButton label="Move to trash" keys="#" icon={Trash2Icon} disabled={disabled} onClick={() => actions.trash(ids)} />
  const archive = <ActionButton label="Archive" keys="E" icon={ArchiveIcon} disabled={disabled} onClick={() => actions.archive(ids)} />
  const restore = <ActionButton label="Restore to inbox" icon={InboxIcon} disabled={disabled} onClick={() => actions.restore(ids)} />
  const deleteForever = (
    <ActionButton label="Delete permanently" icon={Trash2Icon} destructive disabled={disabled} onClick={() => actions.deleteForever(ids)} />
  )
  const labelsButton = <ManageLabels thread={thread} />
  const snooze = <SnoozeMenu disabled={disabled} onSnooze={(until, label) => actions.snooze(ids, until, label)} />

  const left: Record<Thread["folder"], React.ReactNode> = {
    inbox: (
      <>
        {archive}
        {!compact && (
          <ActionButton label="Move to spam" keys="!" icon={OctagonAlertIcon} disabled={disabled} onClick={() => actions.spam(ids)} />
        )}
        {trash}
        <Divider />
        {labelsButton}
        {snooze}
        {star}
      </>
    ),
    snoozed: (
      <>
        {restore}
        {archive}
        {trash}
        <Divider />
        {labelsButton}
        {snooze}
        {star}
      </>
    ),
    drafts: (
      <>
        {archive}
        {trash}
        <Divider />
        {star}
      </>
    ),
    sent: (
      <>
        {archive}
        {trash}
        <Divider />
        {labelsButton}
        {star}
      </>
    ),
    spam: (
      <>
        <ActionButton label="Not spam" icon={ShieldCheckIcon} disabled={disabled} onClick={() => actions.notSpam(ids)} />
        {trash}
        {deleteForever}
        <Divider />
        {star}
      </>
    ),
    trash: (
      <>
        {restore}
        {deleteForever}
        <Divider />
        {star}
      </>
    ),
    archive: (
      <>
        {restore}
        {trash}
        <Divider />
        {labelsButton}
        {star}
      </>
    ),
  }

  return (
    <div className="flex h-14 shrink-0 items-center gap-1 border-b px-2 sm:px-3" role="toolbar" aria-label="Conversation actions">
      {onBack && (
        <>
          <Button variant="ghost" size="icon" aria-label="Back to list" onClick={onBack} className="-ml-0.5">
            <ArrowLeftIcon />
          </Button>
          <Divider />
        </>
      )}
      <div className="flex min-w-0 items-center gap-0.5">{left[folder]}</div>

      {threadLabels.length > 0 && (
        <div className="ml-1 hidden min-w-0 items-center gap-1.5 @xl:flex">
          {threadLabels.map((label) => (
            <React.Fragment key={label.id}>
              <LabelPill label={label} onClick={() => emit({ type: "open-labels" })} className="hidden @4xl:inline-flex" />
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    aria-label={`${label.name} label, manage labels`}
                    onClick={() => emit({ type: "open-labels" })}
                    className="flex size-6 items-center justify-center rounded-full outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring @4xl:hidden"
                  >
                    <LabelDot color={label.color} />
                  </button>
                </TooltipTrigger>
                <TooltipContent>{label.name}</TooltipContent>
              </Tooltip>
            </React.Fragment>
          ))}
        </div>
      )}

      <div className="ml-auto flex items-center gap-0.5">
        {!compact && (
          <>
            <ActionButton
              label="Reply"
              keys="R"
              icon={ReplyIcon}
              disabled={!canReply}
              onClick={() => emit({ type: "reply", mode: "reply" })}
            />
            <ActionButton
              label="Reply all"
              keys="A"
              icon={ReplyAllIcon}
              disabled={!canReply}
              onClick={() => emit({ type: "reply", mode: "replyAll" })}
            />
            <ActionButton
              label="Forward"
              keys="F"
              icon={ForwardIcon}
              disabled={!canReply}
              onClick={() => emit({ type: "reply", mode: "forward" })}
            />
            <Divider />
          </>
        )}
        {!compact && (
          <>
            <ActionButton label="Previous conversation" keys="K" icon={ChevronUpIcon} disabled={position <= 0} onClick={() => step(-1)} />
            <span
              className={cn(
                "hidden min-w-[4.5rem] text-center font-mono text-xs text-muted-foreground tabular-nums @2xl:inline",
                position < 0 && "invisible",
              )}
              aria-live="polite"
            >
              {position + 1} of {visible.length}
            </span>
            <ActionButton
              label="Next conversation"
              keys="J"
              icon={ChevronDownIcon}
              disabled={position < 0 || position >= visible.length - 1}
              onClick={() => step(1)}
            />
          </>
        )}
        <DropdownMenu>
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="More"
                  disabled={disabled}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <MoreVerticalIcon />
                </Button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent>
              <Hint label="More" />
            </TooltipContent>
          </Tooltip>
          {thread && <ThreadMenuItems kind="dropdown" thread={thread} actions={actions} />}
        </DropdownMenu>
      </div>
    </div>
  )
}

function Divider() {
  return <Separator orientation="vertical" className="mx-1.5 data-[orientation=vertical]:h-5" />
}

function ManageLabels({ thread }: { thread: Thread | null }) {
  const [open, setOpen] = React.useState(false)
  const actions = useThreadActions()
  useMailEvent((event) => {
    if (event.type === "open-labels" && thread) setOpen(true)
  })
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Manage labels"
              disabled={!thread}
              className="text-muted-foreground hover:text-foreground"
            >
              <TagIcon />
            </Button>
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>
          <Hint label="Manage labels" keys="L" />
        </TooltipContent>
      </Tooltip>
      <PopoverContent align="start" className="w-60 p-0">
        {thread && <LabelPicker ids={[thread.id]} actions={actions} />}
      </PopoverContent>
    </Popover>
  )
}
