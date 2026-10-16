"use client"

import * as React from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { ArchiveIcon, CheckIcon, ChevronRightIcon, FileDownIcon, FileTextIcon, FolderInputIcon, GlobeIcon, LinkIcon, LockIcon, MoreHorizontalIcon, PencilIcon, PinIcon, PinOffIcon, Share2Icon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"
import { ProviderGlyph } from "@/components/brand/provider-glyph"
import { RenameInput } from "@/components/shell/chat-row"
import { HeaderButton } from "@/components/shell/header-button"
import { TemporaryBadge } from "@/components/shell/page-frame"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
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
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Switch } from "@/components/ui/switch"
import { modelById } from "@/config/models"
import { ME, personById } from "@/config/people"
import { useChatCommands } from "@/lib/chat/commands"
import { threadOf, updateChat, useWorkspace, ws } from "@/lib/chat/store"
import type { Chat } from "@/lib/chat/types"
import { downloadText } from "./code-block"
import { initialsOf } from "@/components/shell/user-menu"

function exportMarkdown(chat: Chat) {
  const s = ws.get()
  const lines = [`# ${chat.title}`, ""]
  for (const { message: m } of threadOf(chat, s.messages)) {
    lines.push(m.role === "user" ? "## You" : `## ${modelById(m.model ?? chat.model).name}`, "", m.content, "")
    for (const img of m.images ?? []) lines.push(`![${img.alt}](${new URL(img.src, window.location.href).href})`, "")
  }
  const name = `${chat.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "chat"}.md`
  downloadText(name, lines.join("\n"), "text/markdown")
  return name
}

function SharePopover({ chat }: { chat: Chat }) {
  const t = useTranslations("chat")
  const cmd = useChatCommands()
  const people = chat.share.people.map(personById).filter((p): p is NonNullable<typeof p> => !!p)
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-card px-3 text-sm font-medium outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-accent pointer-coarse:h-10">
          <Share2Icon className="size-4" />
          <span className="hidden sm:inline">{t("share")}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0" aria-label={t("shareTitle")}>
        <div className="p-4">
          <p className="text-sm font-semibold">{t("shareTitle")}</p>
          <div className="mt-3 flex items-center gap-3 rounded-lg border p-3">
            <span className="flex size-8 items-center justify-center rounded-lg bg-accent text-accent-foreground">{chat.share.public && !chat.share.revoked ? <GlobeIcon className="size-4" /> : <LockIcon className="size-4" />}</span>
            <span className="min-w-0 flex-1 text-sm">{chat.share.public && !chat.share.revoked ? t("publicLink") : t("privateLink")}</span>
            <Switch checked={chat.share.public && !chat.share.revoked} onCheckedChange={(v) => updateChat(chat.id, { share: { ...chat.share, public: v, revoked: false } })} aria-label={t("publicLink")} />
          </div>
          <div className="mt-3 flex gap-2">
            <button type="button" onClick={() => void cmd.shareLink(chat.id)} className="inline-flex h-9 flex-1 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
              <LinkIcon className="size-4" />
              {t("copyLink")}
            </button>
            {chat.share.public && !chat.share.revoked && (
              <button
                type="button"
                onClick={() => {
                  updateChat(chat.id, { share: { ...chat.share, public: false, revoked: true } })
                  toast(t("revoked"))
                }}
                className="inline-flex h-9 items-center rounded-lg border px-3 text-sm font-medium text-destructive outline-none hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-ring"
              >
                {t("revoke")}
              </button>
            )}
          </div>
        </div>
        <div className="border-t p-4">
          <p className="text-xs font-medium text-muted-foreground">{t("people")}</p>
          <ul className="mt-2 grid gap-2">
            {[ME, ...people].map((p, i) => (
              <li key={p.id} className="flex items-center gap-2.5">
                <Avatar className="size-8 ring-1 ring-border">
                  <AvatarImage src={p.avatar} alt="" />
                  <AvatarFallback className="bg-accent text-[11px] text-accent-foreground">{initialsOf(p.name)}</AvatarFallback>
                </Avatar>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{p.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{p.email}</span>
                </span>
                <span className="text-xs text-muted-foreground">{i === 0 ? t("owner") : t("canView")}</span>
              </li>
            ))}
          </ul>
        </div>
      </PopoverContent>
    </Popover>
  )
}

/** Title (click to rename), project breadcrumb, model badge, Share and the chat menu. */
export function ChatHeaderStart({ chat }: { chat: Chat }) {
  const t = useTranslations("chat")
  const cmd = useChatCommands()
  const project = useWorkspace((s) => (chat.projectId ? s.projects[chat.projectId] : undefined))
  const [renaming, setRenaming] = React.useState(false)
  const temp = chat.id.startsWith("t_")
  React.useEffect(() => {
    const on = () => setRenaming(true)
    window.addEventListener("wisp:rename-chat", on)
    return () => window.removeEventListener("wisp:rename-chat", on)
  }, [])
  return (
    <div className="flex min-w-0 items-center gap-2">
      <div className="min-w-0">
        {renaming ? (
          <RenameInput
            initial={chat.title}
            className="h-8 w-[min(22rem,50vw)] text-sm font-medium"
            onDone={(v) => {
              if (v) cmd.rename(chat.id, v)
              setRenaming(false)
            }}
          />
        ) : (
          <button type="button" onClick={() => setRenaming(true)} title={t("renameTitle")} className="group/title flex max-w-full items-center gap-1.5 rounded-md px-1 text-start outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
            <h1 className="truncate text-sm font-semibold">{chat.title}</h1>
            <PencilIcon aria-hidden className="size-3 shrink-0 text-muted-foreground opacity-0 group-hover/title:opacity-100" />
          </button>
        )}
        {project && (
          <Link href={`/?project=${project.id}`} className="flex items-center gap-1 px-1 text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            <span aria-hidden>{project.emoji}</span>
            {project.name}
            <ChevronRightIcon aria-hidden className="size-3 rtl:-scale-x-100" />
          </Link>
        )}
      </div>
      {temp ? <TemporaryBadge /> : null}
      <span className="hidden h-6 shrink-0 items-center gap-1.5 rounded-full border px-2 text-xs text-muted-foreground md:inline-flex" title={t("modelBadge", { model: modelById(chat.model).name })}>
        <ProviderGlyph glyph={modelById(chat.model).glyph} className="size-3" />
        {modelById(chat.model).name}
      </span>
    </div>
  )
}

export function ChatHeaderEnd({ chat }: { chat: Chat }) {
  const t = useTranslations("chat")
  const ts = useTranslations("shell")
  const tc = useTranslations("common")
  const cmd = useChatCommands()
  const projects = useWorkspace((s) => s.projects)
  const temp = chat.id.startsWith("t_")
  return (
    <>
      {!temp && <SharePopover chat={chat} />}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <HeaderButton label={t("moreActions")}>
            <MoreHorizontalIcon />
          </HeaderButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem onSelect={() => setTimeout(() => window.dispatchEvent(new Event("wisp:rename-chat")), 0)}>
            <PencilIcon />
            {tc("rename")}
          </DropdownMenuItem>
          {!temp && (
            <>
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <FolderInputIcon />
                  {ts("moveToProject")}
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="w-48">
                  {Object.values(projects).map((p) => (
                    <DropdownMenuItem key={p.id} onSelect={() => cmd.move(chat.id, p.id)}>
                      <span aria-hidden>{p.emoji}</span>
                      <span className="flex-1 truncate">{p.name}</span>
                      {chat.projectId === p.id && <CheckIcon className="text-primary" />}
                    </DropdownMenuItem>
                  ))}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem disabled={!chat.projectId} onSelect={() => cmd.move(chat.id, null)}>
                    {ts("noProject")}
                  </DropdownMenuItem>
                </DropdownMenuSubContent>
              </DropdownMenuSub>
              <DropdownMenuItem onSelect={() => cmd.togglePin(chat.id)}>
                {chat.pinned ? <PinOffIcon /> : <PinIcon />}
                {chat.pinned ? t("unpin") : t("pin")}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => cmd.archive(chat.id)}>
                <ArchiveIcon />
                {ts("archive")}
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => toast.success(t("exported", { name: exportMarkdown(chat) }))}>
            <FileTextIcon />
            {t("exportMarkdown")}
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setTimeout(() => window.print(), 50)}>
            <FileDownIcon />
            {t("exportPdf")}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => cmd.remove([chat.id])}>
            <Trash2Icon />
            {t("delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}

