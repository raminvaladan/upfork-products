"use client"

import {
  ArchiveIcon,
  InboxIcon,
  LinkIcon,
  MailIcon,
  MailOpenIcon,
  OctagonAlertIcon,
  PrinterIcon,
  ShieldCheckIcon,
  StarIcon,
  StarOffIcon,
  Trash2Icon,
  type LucideIcon,
} from "lucide-react"
import { ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuShortcut } from "@/components/ui/context-menu"
import { DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuShortcut } from "@/components/ui/dropdown-menu"
import { useMail } from "./mail-context"
import { copyThreadLink, printThread } from "./thread-utils"
import type { Thread } from "./types"
import type { ThreadActions } from "./use-thread-actions"

type Entry = { label: string; icon: LucideIcon; keys?: string; destructive?: boolean; run: () => void } | "separator"

/** What a conversation's ⋮ menu and its right-click menu offer, the same in both and fitted to its folder. */
function useEntries(thread: Thread, actions: ThreadActions): Entry[] {
  const people = useMail((s) => s.people)
  const me = useMail((s) => s.me)
  const ids = [thread.id]
  const f = thread.folder

  return [
    thread.unread
      ? { label: "Mark as read", icon: MailOpenIcon, run: () => actions.setRead(ids, true) }
      : { label: "Mark as unread", icon: MailIcon, keys: "U", run: () => actions.setRead(ids, false) },
    {
      label: thread.starred ? "Unstar thread" : "Star thread",
      icon: thread.starred ? StarOffIcon : StarIcon,
      keys: "S",
      run: () => actions.toggleStar(ids),
    },
    "separator",
    f === "archive" || f === "trash" || f === "snoozed"
      ? { label: "Move to Inbox", icon: InboxIcon, run: () => actions.restore(ids) }
      : { label: "Archive", icon: ArchiveIcon, keys: "E", run: () => actions.archive(ids) },
    f === "spam"
      ? { label: "Not spam", icon: ShieldCheckIcon, run: () => actions.notSpam(ids) }
      : { label: "Move to spam", icon: OctagonAlertIcon, keys: "!", run: () => actions.spam(ids) },
    f === "trash"
      ? { label: "Delete forever", icon: Trash2Icon, destructive: true, run: () => actions.deleteForever(ids) }
      : { label: "Move to trash", icon: Trash2Icon, keys: "#", destructive: true, run: () => actions.trash(ids) },
    "separator",
    { label: "Print", icon: PrinterIcon, run: () => printThread(thread, people, me) },
    { label: "Copy link to thread", icon: LinkIcon, run: () => void copyThreadLink(thread) },
  ]
}

export function ThreadMenuItems({
  kind,
  thread,
  actions,
  align = "end",
}: {
  kind: "dropdown" | "context"
  thread: Thread
  actions: ThreadActions
  align?: "start" | "end"
}) {
  const entries = useEntries(thread, actions)
  const [Content, Item, Separator, Shortcut] =
    kind === "dropdown"
      ? ([DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuShortcut] as const)
      : ([ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuShortcut] as const)

  return (
    <Content className="w-56" {...(kind === "dropdown" ? { align } : {})}>
      {entries.map((entry, i) =>
        entry === "separator" ? (
          <Separator key={i} />
        ) : (
          <Item key={entry.label} variant={entry.destructive ? "destructive" : "default"} onSelect={entry.run}>
            <entry.icon />
            {entry.label}
            {entry.keys ? <Shortcut className="font-mono">{entry.keys}</Shortcut> : null}
          </Item>
        ),
      )}
    </Content>
  )
}
