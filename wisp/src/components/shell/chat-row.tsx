"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { ArchiveIcon, Code2Icon, FolderInputIcon, ImageIcon, LinkIcon, MessageSquareIcon, MoreHorizontalIcon, PencilIcon, PinIcon, PinOffIcon, Trash2Icon } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { chatUrl, useChatCommands } from "@/lib/chat/commands"
import { useWorkspace } from "@/lib/chat/store"
import type { Chat } from "@/lib/chat/types"
import { ui, useUi } from "@/lib/ui"
import { cn } from "@/lib/utils"

export const KIND_ICON = { text: MessageSquareIcon, code: Code2Icon, image: ImageIcon } as const

/** The drag payload for moving a chat into a project. */
export const CHAT_MIME = "application/x-wisp-chat"

export function ChatMenuItems({ chat, onRename }: { chat: Chat; onRename: () => void }) {
  const t = useTranslations("shell")
  const tc = useTranslations("common")
  const projects = useWorkspace((s) => s.projects)
  const cmd = useChatCommands()
  return (
    <>
      <DropdownMenuItem onSelect={onRename}>
        <PencilIcon />
        {tc("rename")}
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => cmd.togglePin(chat.id)}>
        {chat.pinned ? <PinOffIcon /> : <PinIcon />}
        {chat.pinned ? t("unpin") : t("pin")}
      </DropdownMenuItem>
      <DropdownMenuItem onSelect={() => void cmd.shareLink(chat.id)}>
        <LinkIcon />
        {t("shareLink")}
      </DropdownMenuItem>
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>
          <FolderInputIcon />
          {t("moveToProject")}
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent className="w-48">
          {Object.values(projects).map((p) => (
            <DropdownMenuItem key={p.id} disabled={chat.projectId === p.id} onSelect={() => cmd.move(chat.id, p.id)}>
              <span aria-hidden>{p.emoji}</span>
              <span className="truncate">{p.name}</span>
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem disabled={!chat.projectId} onSelect={() => cmd.move(chat.id, null)}>
            {t("noProject")}
          </DropdownMenuItem>
        </DropdownMenuSubContent>
      </DropdownMenuSub>
      <DropdownMenuItem onSelect={() => cmd.archive(chat.id)}>
        <ArchiveIcon />
        {t("archive")}
      </DropdownMenuItem>
      <DropdownMenuSeparator />
      <DropdownMenuItem variant="destructive" onSelect={() => cmd.remove([chat.id])}>
        <Trash2Icon />
        {t("deleteChat")}
      </DropdownMenuItem>
    </>
  )
}

export function ChatRow({ chat, nested, onNavigate }: { chat: Chat; nested?: boolean; onNavigate?: () => void }) {
  const t = useTranslations("shell")
  const pathname = usePathname()
  const active = pathname === chatUrl(chat.id)
  const renaming = useUi((s) => s.renaming === chat.id)
  const [menuOpen, setMenuOpen] = React.useState(false)
  const cmd = useChatCommands()
  const Icon = KIND_ICON[chat.kind]

  if (renaming)
    return (
      <li>
        <RenameInput
          initial={chat.title}
          onDone={(v) => {
            if (v !== null) cmd.rename(chat.id, v)
            ui.set({ renaming: null })
          }}
        />
      </li>
    )

  return (
    <li
      className="group/row relative"
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData(CHAT_MIME, chat.id)
        e.dataTransfer.effectAllowed = "move"
      }}
    >
      <Link
        href={chatUrl(chat.id)}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex h-8 items-center gap-2 rounded-lg ps-2 pe-14 text-[13px] text-sidebar-foreground/85 transition-colors outline-none hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-10",
          nested && "ps-7",
          active && "bg-sidebar-accent font-medium text-sidebar-foreground",
          menuOpen && "bg-sidebar-accent"
        )}
      >
        {active && <span aria-hidden className="absolute inset-y-1.5 start-0 w-0.5 rounded-full bg-primary" />}
        <Icon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate">{chat.title}</span>
        {chat.pinned && nested && <PinIcon aria-label={t("pin")} className="size-3 shrink-0 rotate-45 text-muted-foreground group-hover/row:hidden" />}
      </Link>
      <span
        className={cn(
          "absolute inset-y-0 end-1 flex items-center gap-0.5 opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-within/row:opacity-100 pointer-coarse:opacity-100",
          menuOpen && "opacity-100"
        )}
      >
        {nested && (
          <button
            type="button"
            onClick={() => cmd.togglePin(chat.id)}
            aria-label={chat.pinned ? t("unpinChat", { title: chat.title }) : t("pinChat", { title: chat.title })}
            aria-pressed={chat.pinned}
            className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-background/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-8"
          >
            {chat.pinned ? <PinOffIcon className="size-3.5" /> : <PinIcon className="size-3.5" />}
          </button>
        )}
        <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownMenuTrigger
            aria-label={t("chatActions", { title: chat.title })}
            className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-background/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-background/70 pointer-coarse:size-8"
          >
            <MoreHorizontalIcon className="size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-52">
            <ChatMenuItems chat={chat} onRename={() => ui.set({ renaming: chat.id })} />
          </DropdownMenuContent>
        </DropdownMenu>
      </span>
    </li>
  )
}

/** Inline rename: Enter saves, Esc or leaving the field without changes cancels. */
export function RenameInput({ initial, onDone, className }: { initial: string; onDone: (value: string | null) => void; className?: string }) {
  const [value, setValue] = React.useState(initial)
  const ref = React.useRef<HTMLInputElement>(null)
  React.useEffect(() => {
    ref.current?.focus()
    ref.current?.select()
  }, [])
  return (
    <input
      ref={ref}
      value={value}
      aria-label="Name"
      maxLength={80}
      onChange={(e) => setValue(e.target.value)}
      onBlur={() => onDone(value.trim() && value !== initial ? value : null)}
      onKeyDown={(e) => {
        if (e.key === "Enter") onDone(value.trim() ? value : null)
        else if (e.key === "Escape") {
          e.stopPropagation()
          onDone(null)
        }
      }}
      className={cn("h-8 w-full rounded-lg border border-ring bg-background px-2 text-[13px] outline-none", className)}
    />
  )
}
