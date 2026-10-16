"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { ArchiveIcon, ChevronRightIcon, Code2Icon, MoreHorizontalIcon, PencilIcon, PlusIcon, SearchIcon, SparklesIcon, SquarePenIcon, Trash2Icon } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { useShallow } from "zustand/react/shallow"
import { LogoMark, Wordmark } from "@/components/brand/logo"
import { Kbd } from "@/components/ui/kbd"
import { Skeleton } from "@/components/ui/skeleton"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { BRAND } from "@/config/brand"
import { useChatCommands } from "@/lib/chat/commands"
import { capGroups, groupByDate } from "@/lib/chat/groups"
import { upsertProject, useWorkspace } from "@/lib/chat/store"
import type { Chat, Project } from "@/lib/chat/types"
import { ui } from "@/lib/ui"
import { cn } from "@/lib/utils"
import { CHAT_MIME, ChatRow, RenameInput } from "./chat-row"
import { UsageMeter, UserCard } from "./user-menu"

export const PROJECT_TINT: Record<Project["color"], string> = {
  1: "bg-chart-1/15 text-chart-1",
  2: "bg-chart-2/15 text-chart-2",
  3: "bg-chart-3/15 text-chart-3",
  4: "bg-chart-4/15 text-chart-4",
  5: "bg-chart-5/15 text-chart-5",
}

export function useNow(period = 60_000) {
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), period)
    return () => clearInterval(t)
  }, [period])
  return now
}

/** The chats the sidebar shows, from the store, in stable buckets. */
export function useSidebarChats() {
  const { chats, projectMap, expanded, hydrated } = useWorkspace(useShallow((s) => ({ chats: s.chats, projectMap: s.projects, expanded: s.expanded, hydrated: s.hydrated })))
  return React.useMemo(() => {
    const visible = Object.values(chats).filter((c) => !c.archived && !c.id.startsWith("t_"))
    return {
      visible,
      // Pins made inside projects belong here too.
      pinned: visible.filter((c) => c.pinned).sort((a, b) => b.updatedAt - a.updatedAt),
      loose: visible.filter((c) => !c.projectId && !c.pinned),
      projects: Object.values(projectMap).sort((a, b) => a.createdAt - b.createdAt),
      expanded,
      hydrated,
    }
  }, [chats, projectMap, expanded, hydrated])
}

export function NavItem({ href, onClick, icon, label, shortcut, active }: { href?: string; onClick?: () => void; icon: React.ReactNode; label: string; shortcut?: string; active?: boolean }) {
  const cls = cn(
    "relative flex h-8 w-full items-center gap-2.5 rounded-lg px-2 text-[13px] text-sidebar-foreground/85 outline-none transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-10 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground",
    active && "bg-sidebar-accent font-medium text-sidebar-foreground [&_svg]:text-foreground"
  )
  const body = (
    <>
      {active && <span aria-hidden className="absolute inset-y-1.5 start-0 w-0.5 rounded-full bg-primary" />}
      {icon}
      <span className="flex-1 truncate text-start">{label}</span>
      {shortcut && <Kbd className="hidden bg-transparent text-[10px] text-muted-foreground lg:inline-flex">{shortcut}</Kbd>}
    </>
  )
  return (
    <li>
      {href ? (
        <Link href={href} className={cls} aria-current={active ? "page" : undefined} onClick={onClick}>
          {body}
        </Link>
      ) : (
        <button type="button" className={cls} onClick={onClick}>
          {body}
        </button>
      )}
    </li>
  )
}

function SectionTitle({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex h-7 items-center justify-between px-2 pt-2">
      <h3 className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">{children}</h3>
      {action}
    </div>
  )
}

function ProjectRow({ project, chats, open, onNavigate }: { project: Project; chats: Chat[]; open: boolean; onNavigate?: () => void }) {
  const t = useTranslations("shell")
  const tc = useTranslations("common")
  const cmd = useChatCommands()
  const router = useRouter()
  const reduce = useReducedMotion()
  const [renaming, setRenaming] = React.useState(false)
  const [over, setOver] = React.useState(false)
  const [all, setAll] = React.useState(false)
  const toggle = () => useWorkspace.setState((s) => ({ expanded: { ...s.expanded, [project.id]: !open } }))
  const shown = all ? chats : chats.slice(0, 5)

  return (
    <li
      onDragOver={(e) => {
        if (!e.dataTransfer.types.includes(CHAT_MIME)) return
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        const id = e.dataTransfer.getData(CHAT_MIME)
        setOver(false)
        if (id) cmd.move(id, project.id)
      }}
      className={cn("rounded-lg", over && "bg-accent ring-2 ring-ring/60")}
      aria-label={over ? t("dropHere", { name: project.name }) : undefined}
    >
      {renaming ? (
        <RenameInput
          initial={project.name}
          onDone={(v) => {
            if (v) upsertProject({ ...project, name: v.trim() })
            setRenaming(false)
          }}
        />
      ) : (
        <div className="group/row relative">
          <button
            type="button"
            onClick={toggle}
            aria-expanded={open}
            className="flex h-8 w-full items-center gap-2 rounded-lg ps-1.5 pe-16 text-[13px] text-sidebar-foreground/90 outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-10"
          >
            <ChevronRightIcon aria-hidden className={cn("size-3.5 shrink-0 text-muted-foreground transition-transform duration-200 rtl:rotate-180", open && "rotate-90 rtl:rotate-90")} />
            <span aria-hidden className={cn("flex size-5 shrink-0 items-center justify-center rounded-md text-[11px]", PROJECT_TINT[project.color])}>
              {project.emoji}
            </span>
            <span className="min-w-0 flex-1 truncate text-start font-medium">{project.name}</span>
            <span className="font-mono text-[11px] text-muted-foreground tabular-nums group-hover/row:opacity-0">{chats.length}</span>
          </button>
          <span className="absolute inset-y-0 end-1 flex items-center gap-0.5 opacity-0 transition-opacity group-hover/row:opacity-100 group-focus-within/row:opacity-100 has-[[data-state=open]]:opacity-100 pointer-coarse:opacity-100">
            <button
              type="button"
              aria-label={t("editProject")}
              onClick={() => ui.open({ type: "project", id: project.id })}
              className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-background/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-8"
            >
              <PencilIcon className="size-3.5" />
            </button>
            <DropdownMenu>
              <DropdownMenuTrigger
                aria-label={t("projectActions", { name: project.name })}
                className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-background/70 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-background/70 pointer-coarse:size-8"
              >
                <MoreHorizontalIcon className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-48">
                <DropdownMenuItem onSelect={() => (router.push(`/?project=${project.id}`), onNavigate?.())}>
                  <SquarePenIcon />
                  {t("newChat")}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setRenaming(true)}>
                  <PencilIcon />
                  {tc("rename")}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => cmd.deleteProject(project.id)}>
                  <Trash2Icon />
                  {t("deleteProject")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </span>
        </div>
      )}
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul
            key="chats"
            aria-label={t("projectChats", { name: project.name })}
            initial={reduce ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={reduce ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            {shown.map((c) => (
              <ChatRow key={c.id} chat={c} nested onNavigate={onNavigate} />
            ))}
            {chats.length > 5 && (
              <li>
                <button type="button" onClick={() => setAll(!all)} className="h-7 w-full rounded-lg ps-7 text-start text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
                  {all ? tc("showLess") : tc("showMore")}
                </button>
              </li>
            )}
            {!chats.length && <li className="py-1 ps-7 text-xs text-muted-foreground">{t("noChats")}</li>}
          </motion.ul>
        )}
      </AnimatePresence>
    </li>
  )
}

/** The expanded sidebar: brand, New chat, navigation, projects, pinned and dated chats, usage and the user card. */
export function AppSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const t = useTranslations("shell")
  const tc = useTranslations("common")
  const pathname = usePathname()
  const cmd = useChatCommands()
  const { visible, pinned, loose, projects, expanded, hydrated } = useSidebarChats()
  const now = useNow()
  const [allProjects, setAllProjects] = React.useState(false)
  const [allChats, setAllChats] = React.useState(false)
  const [overLoose, setOverLoose] = React.useState(false)
  const shownProjects = allProjects ? projects : projects.slice(0, 4)
  // Dated groups, cut after 14 chats until "Show more".
  const groups = React.useMemo(() => capGroups(groupByDate(loose, now), allChats ? Infinity : 14), [loose, now, allChats])

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex h-14 shrink-0 items-center gap-2 px-3">
        <Link href="/" onClick={onNavigate} aria-label={t("home", { brand: BRAND.name })} className="group/logo flex items-center gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <span className="relative overflow-hidden rounded-[9px]">
            <LogoMark />
            <span aria-hidden className="absolute inset-y-0 -start-6 w-5 -skew-x-12 bg-white/50 opacity-0 transition-all duration-700 group-hover/logo:start-9 group-hover/logo:opacity-100 motion-reduce:hidden" />
          </span>
          <Wordmark />
        </Link>
      </div>
      <div className="px-3 pb-2">
        <Link
          href="/"
          onClick={onNavigate}
          className="flex h-9 w-full items-center gap-2 rounded-full bg-accent px-3.5 text-sm font-medium text-accent-foreground outline-none transition-colors hover:bg-accent/80 focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-10"
        >
          <SquarePenIcon className="size-4" />
          <span className="flex-1">{t("newChat")}</span>
          <Kbd className="bg-background/60 text-[10px] text-accent-foreground">⌘⇧O</Kbd>
        </Link>
      </div>
      <nav aria-label={BRAND.name} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-2 [scrollbar-width:thin]">
        <ul className="space-y-0.5">
          <NavItem icon={<SearchIcon />} label={t("search")} shortcut="⌘K" onClick={() => ui.open({ type: "search" })} />
          <NavItem icon={<ArchiveIcon />} label={t("archived")} onClick={() => ui.open({ type: "archived" })} />
          <NavItem icon={<Code2Icon />} label={t("code")} href="/code" active={pathname === "/code"} onClick={onNavigate} />
          <NavItem icon={<SparklesIcon />} label={t("upgrade")} href="/upgrade" active={pathname === "/upgrade"} onClick={onNavigate} />
        </ul>

        <SectionTitle
          action={
            <button type="button" aria-label={t("newProject")} onClick={() => ui.open({ type: "project" })} className="inline-flex size-6 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-sidebar-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
              <PlusIcon className="size-3.5" />
            </button>
          }
        >
          {t("projects")}
        </SectionTitle>
        <ul className="space-y-0.5">
          {!hydrated && <SidebarSkeleton rows={2} />}
          {shownProjects.map((p) => (
            <ProjectRow key={p.id} project={p} chats={visible.filter((c) => c.projectId === p.id).sort((a, b) => b.updatedAt - a.updatedAt)} open={!!expanded[p.id]} onNavigate={onNavigate} />
          ))}
          <li>
            <button type="button" onClick={() => ui.open({ type: "project" })} className="flex h-8 w-full items-center gap-2.5 rounded-lg px-2 text-[13px] text-muted-foreground outline-none hover:bg-sidebar-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
              <PlusIcon className="size-4" />
              {t("newProject")}
            </button>
          </li>
          {projects.length > 4 && (
            <li>
              <button type="button" onClick={() => setAllProjects(!allProjects)} className="h-7 w-full rounded-lg px-2 text-start text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
                {allProjects ? tc("showLess") : tc("showMore")}
              </button>
            </li>
          )}
        </ul>

        {(pinned.length > 0 || !hydrated) && (
          <>
            <SectionTitle>{t("pinned")}</SectionTitle>
            <ul className="space-y-0.5">
              {!hydrated && <SidebarSkeleton rows={2} />}
              {pinned.map((c) => (
                <ChatRow key={c.id} chat={c} onNavigate={onNavigate} />
              ))}
            </ul>
          </>
        )}

        <div
          onDragOver={(e) => {
            if (!e.dataTransfer.types.includes(CHAT_MIME)) return
            e.preventDefault()
            setOverLoose(true)
          }}
          onDragLeave={() => setOverLoose(false)}
          onDrop={(e) => {
            setOverLoose(false)
            const id = e.dataTransfer.getData(CHAT_MIME)
            if (id) cmd.move(id, null)
          }}
          className={cn("rounded-lg", overLoose && "bg-accent/60 ring-2 ring-ring/60")}
        >
          <SectionTitle>{t("yourChats")}</SectionTitle>
          {!hydrated && (
            <ul className="space-y-0.5">
              <SidebarSkeleton rows={5} />
            </ul>
          )}
          {groups.map((g) => (
            <section key={g.group} aria-label={tc(g.group)}>
              <h4 className="px-2 pt-2 pb-1 text-[11px] font-medium text-muted-foreground">{tc(g.group)}</h4>
              <ul className="space-y-0.5">
                {g.chats.map((c) => (
                  <ChatRow key={c.id} chat={c} onNavigate={onNavigate} />
                ))}
              </ul>
            </section>
          ))}
          {hydrated && !loose.length && <p className="px-2 py-2 text-xs text-muted-foreground">{t("noChats")}</p>}
          {loose.length > 14 && (
            <button type="button" onClick={() => setAllChats(!allChats)} className="mt-1 h-7 w-full rounded-lg px-2 text-start text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
              {allChats ? tc("showLess") : tc("showMore")}
            </button>
          )}
        </div>
      </nav>
      <div className="shrink-0 space-y-2 border-t border-sidebar-border p-2">
        <UsageMeter />
        <UserCard />
      </div>
    </div>
  )
}

function SidebarSkeleton({ rows }: { rows: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="flex h-8 items-center gap-2 px-2">
          <Skeleton className="size-3.5 rounded" />
          <Skeleton className="h-3 flex-1" style={{ maxWidth: `${60 + ((i * 17) % 35)}%` }} />
        </li>
      ))}
    </>
  )
}
