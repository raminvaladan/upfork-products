"use client"

import * as React from "react"
import { animate, motion, useMotionValue, useReducedMotion, useTransform, type PanInfo } from "motion/react"
import { ArchiveIcon, MailIcon, MailOpenIcon, PaperclipIcon, StarIcon, Trash2Icon } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import { ContextMenu, ContextMenuTrigger } from "@/components/ui/context-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { fullDate, relativeTime } from "./format"
import { MailAvatar } from "./mail-avatar"
import { useMail } from "./mail-context"
import { ThreadMenuItems } from "./thread-menu"
import { ActionButton, Highlight, LabelDot, TEXT_ON_MUTED } from "./parts"
import { hasAttachments, lastDate, matchRanges, previewFor, threadSender } from "./selectors"
import type { Person, Thread } from "./types"
import type { ThreadActions } from "./use-thread-actions"

export interface MailListItemProps {
  thread: Thread
  selected: boolean
  checked: boolean
  /** Any row is ticked: checkboxes stay visible. */
  selecting: boolean
  /** The row that takes Tab focus (roving tabindex). */
  focusable: boolean
  terms: string[]
  now: Date
  touch: boolean
  actions: ThreadActions
  onOpen: (id: string, event: React.MouseEvent | React.KeyboardEvent) => void
  onCheck: (id: string, checked: boolean, range: boolean) => void
}

export const MailListItem = React.memo(function MailListItem({
  thread,
  selected,
  checked,
  selecting,
  focusable,
  terms,
  now,
  touch,
  actions,
  onOpen,
  onCheck,
}: MailListItemProps) {
  const people = useMail((s) => s.people)
  const labels = useMail((s) => s.labels)
  const me = useMail((s) => s.me)
  const sender = people[threadSender(thread, me.id)]
  const isMine = sender?.id === me.id
  // Sent mail and drafts are listed by whom they go to, so the photo is theirs too.
  const face = isMine ? (firstRecipient(thread, people) ?? sender) : sender
  const date = lastDate(thread)
  const preview = previewFor(thread, terms)
  const threadLabels = thread.labels.map((id) => labels.find((l) => l.id === id)).filter((l) => !!l)
  const isDraft = thread.folder === "drafts"
  const name = isDraft ? recipientsOf(thread, people) : isMine ? `To: ${recipientsOf(thread, people)}` : (sender?.name ?? "Unknown")
  const count = thread.messages.length
  const shift = React.useRef(false)
  // Touch: a long press ticks the row; while rows are ticked, a tap ticks or unticks.
  const press = React.useRef<{ timer?: ReturnType<typeof setTimeout>; x: number; y: number; fired: boolean }>({ x: 0, y: 0, fired: false })
  const cancelPress = () => clearTimeout(press.current.timer)

  const time = relativeTime(date, now)
  const muted = selected || checked ? TEXT_ON_MUTED : "text-muted-foreground"
  const accessibleName = [
    thread.unread ? "Unread." : "",
    isDraft ? "Draft." : "",
    name,
    thread.subject,
    count > 1 ? `${count} messages` : "",
    time,
    thread.starred ? "Starred" : "",
  ]
    .filter(Boolean)
    .join(", ")

  const row = (
    <div
      className={cn(
        "group/row relative flex gap-3 rounded-lg border px-3 py-3 transition-colors duration-150",
        selected ? "border-border bg-accent" : checked ? "border-transparent bg-accent/60" : "border-transparent hover:bg-muted/40",
      )}
    >
      {/* The row itself: one tab stop, opens the conversation. */}
      <button
        type="button"
        data-row-button
        tabIndex={focusable ? 0 : -1}
        aria-current={selected ? "true" : undefined}
        aria-label={accessibleName}
        onClick={(e) => {
          if (press.current.fired) {
            press.current.fired = false
            return
          }
          if (touch && selecting) return onCheck(thread.id, !checked, false)
          onOpen(thread.id, e)
        }}
        onPointerDown={(e) => {
          if (!touch || e.pointerType === "mouse") return
          press.current = { x: e.clientX, y: e.clientY, fired: false }
          press.current.timer = setTimeout(() => {
            press.current.fired = true
            navigator.vibrate?.(8)
            onCheck(thread.id, !checked, false)
          }, 450)
        }}
        onPointerMove={(e) => {
          if (Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > 8) cancelPress()
        }}
        onPointerUp={cancelPress}
        onPointerCancel={cancelPress}
        onContextMenu={(e) => touch && e.preventDefault()}
        onMouseDown={(e) => {
          shift.current = e.shiftKey
          // Shift+click selects a range: keep the browser from selecting text.
          if (e.shiftKey) e.preventDefault()
        }}
        className="absolute inset-0 z-0 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
      />

      {thread.unread && <span aria-hidden className="absolute top-[26px] left-1 size-1.5 rounded-full bg-primary" />}

      <div className={cn("group/avatar relative size-9 shrink-0", touch && !(selecting || checked) ? "pointer-events-none" : "z-10")}>
        <MailAvatar
          person={face}
          size="md"
          className={cn(
            "pointer-events-none transition-opacity duration-150",
            selecting || checked ? "opacity-0" : !touch && "group-hover/avatar:opacity-0 group-has-[:focus-visible]/avatar:opacity-0",
          )}
        />
        {(!touch || selecting || checked) && (
          <label
            className={cn(
              "absolute inset-0 flex cursor-pointer items-center justify-center rounded-full transition-opacity duration-150",
              selecting || checked
                ? "opacity-100"
                : touch
                  ? "pointer-events-none opacity-0"
                  : "opacity-0 group-hover/avatar:opacity-100 has-[:focus-visible]:opacity-100",
            )}
            onMouseDown={(e) => {
              shift.current = e.shiftKey
              if (e.shiftKey) e.preventDefault()
            }}
          >
            <span className="sr-only">Select {thread.subject}</span>
            <Checkbox
              checked={checked}
              tabIndex={-1}
              onCheckedChange={(value) => onCheck(thread.id, value === true, shift.current)}
              className="size-[18px] rounded-[5px] bg-background"
            />
          </label>
        )}
      </div>

      <div className="pointer-events-none relative z-[1] min-w-0 flex-1">
        <div className="flex h-5 items-center gap-2">
          {isDraft && <span className="text-sm font-medium text-destructive">Draft</span>}
          <span
            className={cn("min-w-0 truncate text-sm", thread.unread ? "font-semibold text-foreground" : "font-medium text-foreground/90")}
          >
            <Highlight text={name} ranges={matchRanges(name, terms)} />
          </span>

          <div className="relative ml-auto flex h-5 shrink-0 items-center">
            <span
              className={cn(
                "flex items-center gap-1.5 transition-opacity duration-150",
                !touch && "group-focus-within/row:opacity-0 group-hover/row:opacity-0",
              )}
            >
              {thread.starred && <StarIcon aria-hidden className="size-3.5 fill-foreground text-foreground" />}
              <Tooltip>
                <TooltipTrigger asChild>
                  <time
                    dateTime={date}
                    className={cn(
                      "pointer-events-auto font-mono text-xs tabular-nums",
                      thread.unread ? "font-medium text-foreground" : muted,
                    )}
                  >
                    {time}
                  </time>
                </TooltipTrigger>
                <TooltipContent>{fullDate(date)}</TooltipContent>
              </Tooltip>
            </span>
            {!touch && (
              <div
                className={cn(
                  "pointer-events-none absolute inset-y-0 right-0 -my-1.5 flex items-center gap-0.5 rounded-md opacity-0 transition-opacity duration-150",
                  "group-focus-within/row:pointer-events-auto group-focus-within/row:opacity-100 group-hover/row:pointer-events-auto group-hover/row:opacity-100",
                )}
              >
                <QuickActions thread={thread} actions={actions} />
              </div>
            )}
          </div>
        </div>

        <div className="mt-0.5 flex h-5 items-center gap-1.5">
          <span className={cn("min-w-0 truncate text-sm", thread.unread ? "font-semibold text-foreground" : "text-foreground/80")}>
            <Highlight text={thread.subject} ranges={matchRanges(thread.subject, terms)} />
          </span>
          {count > 1 && (
            <span
              className={cn(
                "shrink-0 rounded-full bg-muted px-1.5 font-mono text-[10px] leading-4 font-medium tabular-nums ring-1 ring-border ring-inset",
                TEXT_ON_MUTED,
              )}
            >
              {count}
            </span>
          )}
          {hasAttachments(thread) && <PaperclipIcon role="img" aria-label="Has attachments" className={cn("size-3.5 shrink-0", muted)} />}
          {threadLabels.length > 0 && (
            <Tooltip>
              <TooltipTrigger asChild>
                <span
                  role="img"
                  className="pointer-events-auto ml-auto flex shrink-0 items-center gap-1 py-1 pl-1"
                  aria-label={`Labels: ${threadLabels.map((l) => l.name).join(", ")}`}
                >
                  {threadLabels.map((l) => (
                    <LabelDot key={l.id} color={l.color} />
                  ))}
                </span>
              </TooltipTrigger>
              <TooltipContent>{threadLabels.map((l) => l.name).join(" · ")}</TooltipContent>
            </Tooltip>
          )}
        </div>

        <p className={cn("mt-0.5 line-clamp-1 text-[13px] leading-5", muted)}>
          <Highlight text={preview} ranges={matchRanges(preview, terms)} />
        </p>
      </div>
    </div>
  )

  return (
    // Touch screens swipe and long-press instead of right-clicking.
    touch ? (
      <Swipeable thread={thread} actions={actions}>
        {row}
      </Swipeable>
    ) : (
      <ContextMenu>
        <ContextMenuTrigger asChild>{row}</ContextMenuTrigger>
        <ThreadMenuItems kind="context" thread={thread} actions={actions} />
      </ContextMenu>
    )
  )
})

function firstRecipient(thread: Thread, people: Record<string, Person>): Person | undefined {
  if (thread.draft) {
    const address = thread.draft.to[0]?.toLowerCase()
    return address ? Object.values(people).find((p) => p.email.toLowerCase() === address) : undefined
  }
  const id = thread.messages[0].to[0]
  return id ? people[id] : undefined
}

function recipientsOf(thread: Thread, people: Record<string, Person>): string {
  if (thread.draft) {
    const to = thread.draft.to
    if (to.length === 0) return "(no recipients)"
    const byEmail = new Map(Object.values(people).map((p) => [p.email.toLowerCase(), p.name]))
    return to.map((address) => byEmail.get(address.toLowerCase()) ?? address).join(", ")
  }
  return thread.messages[0].to.map((id) => people[id]?.name.split(" ")[0] ?? id).join(", ") || "(no recipients)"
}

function QuickActions({ thread, actions }: { thread: Thread; actions: ThreadActions }) {
  const ids = [thread.id]
  const stop = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation()
    fn()
  }
  const inTrash = thread.folder === "trash"
  return (
    <>
      {thread.folder !== "archive" && !inTrash && (
        <ActionButton
          label="Archive"
          keys="E"
          icon={ArchiveIcon}
          size="icon-xs"
          className="size-7"
          tabIndex={-1}
          onClick={stop(() => actions.archive(ids))}
        />
      )}
      <ActionButton
        label={inTrash ? "Delete forever" : "Move to trash"}
        keys={inTrash ? undefined : "#"}
        icon={Trash2Icon}
        size="icon-xs"
        className="size-7"
        tabIndex={-1}
        onClick={stop(() => (inTrash ? actions.deleteForever(ids) : actions.trash(ids)))}
      />
      <ActionButton
        label={thread.unread ? "Mark as read" : "Mark as unread"}
        keys={thread.unread ? undefined : "U"}
        icon={thread.unread ? MailOpenIcon : MailIcon}
        size="icon-xs"
        className="size-7"
        tabIndex={-1}
        onClick={stop(() => actions.setRead(ids, thread.unread))}
      />
      <ActionButton
        label={thread.starred ? "Unstar" : "Star"}
        keys="S"
        icon={StarIcon}
        size="icon-xs"
        className="size-7"
        iconClassName={thread.starred ? "fill-foreground text-foreground" : undefined}
        pressed={thread.starred}
        tabIndex={-1}
        onClick={stop(() => actions.toggleStar(ids))}
      />
    </>
  )
}

const SWIPE = 96

/** On touch screens: swipe left to archive, right to mark read or unread. */
function Swipeable({ thread, actions, children }: { thread: Thread; actions: ThreadActions; children: React.ReactNode }) {
  const x = useMotionValue(0)
  const reduce = useReducedMotion()
  const leftOpacity = useTransform(x, [0, SWIPE], [0, 1])
  const rightOpacity = useTransform(x, [-SWIPE, 0], [1, 0])
  const canArchive = thread.folder !== "archive" && thread.folder !== "trash"

  const end = (_: unknown, info: PanInfo) => {
    const done = Math.abs(info.offset.x) > SWIPE || Math.abs(info.velocity.x) > 600
    if (done && info.offset.x < 0 && canArchive) {
      animate(x, -window.innerWidth, { duration: reduce ? 0 : 0.18, ease: "easeOut" }).then(() => actions.archive([thread.id]))
      return
    }
    if (done && info.offset.x > 0) actions.setRead([thread.id], thread.unread)
    animate(x, 0, { type: "spring", stiffness: 500, damping: 40 })
  }

  return (
    <div className="relative overflow-hidden rounded-lg">
      <motion.div
        style={{ opacity: leftOpacity }}
        className="absolute inset-0 flex items-center gap-2 rounded-lg bg-muted px-5 text-sm font-medium"
      >
        {thread.unread ? <MailOpenIcon className="size-4" /> : <MailIcon className="size-4" />}
        {thread.unread ? "Read" : "Unread"}
      </motion.div>
      {canArchive && (
        <motion.div
          style={{ opacity: rightOpacity }}
          className="absolute inset-0 flex items-center justify-end gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground"
        >
          Archive
          <ArchiveIcon className="size-4" />
        </motion.div>
      )}
      <motion.div
        style={{ x }}
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={{ left: canArchive ? 0.9 : 0.1, right: 0.9 }}
        onDragEnd={end}
        className="relative bg-background"
      >
        {children}
      </motion.div>
    </div>
  )
}
