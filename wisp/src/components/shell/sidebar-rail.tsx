"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { ArchiveIcon, Code2Icon, FolderIcon, HistoryIcon, SearchIcon, SparklesIcon, SquarePenIcon } from "lucide-react"
import { LogoMark } from "@/components/brand/logo"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { BRAND } from "@/config/brand"
import { chatUrl } from "@/lib/chat/commands"
import { ui } from "@/lib/ui"
import { cn } from "@/lib/utils"
import { KIND_ICON } from "./chat-row"
import { PROJECT_TINT, useSidebarChats } from "./sidebar"
import { UserCard } from "./user-menu"

const railButton =
  "relative inline-flex size-10 items-center justify-center rounded-xl text-sidebar-foreground/80 outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-sidebar-accent [&_svg]:size-[18px]"

function RailTip({ label, children }: { label: string; children: React.ReactElement }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  )
}

function RailLink({ href, label, icon, active }: { href: string; label: string; icon: React.ReactNode; active?: boolean }) {
  return (
    <RailTip label={label}>
      <Link href={href} aria-label={label} aria-current={active ? "page" : undefined} className={cn(railButton, active && "bg-sidebar-accent text-sidebar-foreground")}>
        {active && <span aria-hidden className="absolute inset-y-2 start-0 w-0.5 rounded-full bg-primary" />}
        {icon}
      </Link>
    </RailTip>
  )
}

function ChatLinks({ title, chats }: { title: string; chats: { id: string; title: string; kind: "text" | "code" | "image" }[] }) {
  if (!chats.length) return null
  return (
    <section>
      <h3 className="px-2 pt-2 pb-1 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{title}</h3>
      <ul>
        {chats.map((c) => {
          const Icon = KIND_ICON[c.kind]
          return (
            <li key={c.id}>
              <Link href={chatUrl(c.id)} className="flex h-8 items-center gap-2 rounded-lg px-2 text-[13px] outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
                <Icon aria-hidden className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate">{c.title}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}

/** The collapsed sidebar: an icon for everything, with tooltips; Projects and History open as popovers. */
export function SidebarRail() {
  const t = useTranslations("shell")
  const pathname = usePathname()
  const { visible, pinned, loose, projects } = useSidebarChats()
  return (
    <div className="flex h-full flex-col items-center gap-1 py-2">
      <RailTip label={t("home", { brand: BRAND.name })}>
        <Link href="/" aria-label={t("home", { brand: BRAND.name })} className="mb-1 inline-flex size-10 items-center justify-center rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <LogoMark />
        </Link>
      </RailTip>
      <RailLink href="/" label={t("newChat")} icon={<SquarePenIcon />} />
      <RailTip label={t("search")}>
        <button type="button" aria-label={t("search")} className={railButton} onClick={() => ui.open({ type: "search" })}>
          <SearchIcon />
        </button>
      </RailTip>
      <RailTip label={t("archived")}>
        <button type="button" aria-label={t("archived")} className={railButton} onClick={() => ui.open({ type: "archived" })}>
          <ArchiveIcon />
        </button>
      </RailTip>
      <RailLink href="/code" label={t("code")} icon={<Code2Icon />} active={pathname === "/code"} />
      <RailLink href="/upgrade" label={t("upgrade")} icon={<SparklesIcon />} active={pathname === "/upgrade"} />
      <span aria-hidden className="my-1 h-px w-6 bg-sidebar-border" />
      <Popover>
        <RailTip label={t("projects")}>
          <PopoverTrigger aria-label={t("projects")} className={railButton}>
            <FolderIcon />
          </PopoverTrigger>
        </RailTip>
        <PopoverContent side="right" align="start" className="max-h-[70vh] w-64 overflow-y-auto p-1.5">
          {projects.map((p) => (
            <ChatLinks
              key={p.id}
              title={`${p.emoji} ${p.name}`}
              chats={visible.filter((c) => c.projectId === p.id)}
            />
          ))}
          <button type="button" onClick={() => ui.open({ type: "project" })} className="mt-1 flex h-8 w-full items-center gap-2 rounded-lg px-2 text-[13px] text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            <span aria-hidden className={cn("flex size-5 items-center justify-center rounded-md text-xs", PROJECT_TINT[1])}>+</span>
            {t("newProject")}
          </button>
        </PopoverContent>
      </Popover>
      <Popover>
        <RailTip label={t("history")}>
          <PopoverTrigger aria-label={t("history")} className={railButton}>
            <HistoryIcon />
          </PopoverTrigger>
        </RailTip>
        <PopoverContent side="right" align="start" className="max-h-[70vh] w-64 overflow-y-auto p-1.5">
          <ChatLinks title={t("pinned")} chats={pinned} />
          <ChatLinks title={t("yourChats")} chats={[...loose].sort((a, b) => b.updatedAt - a.updatedAt).slice(0, 12)} />
        </PopoverContent>
      </Popover>
      <div className="mt-auto">
        <UserCard compact />
      </div>
    </div>
  )
}
