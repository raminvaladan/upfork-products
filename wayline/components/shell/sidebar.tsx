"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useMemo, useState } from "react"
import { Check, ChevronDown, ChevronsUpDown, Star, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { NAV, SETTINGS_ITEM, type NavItem } from "./nav"
import { LogoMark } from "@/components/brand/logo"
import { useUi } from "@/lib/ui-store"
import { useOpenExceptions } from "@/lib/data/hooks"
import { useData, useNow } from "@/lib/data/store"
import { todayProgress } from "@/lib/data/selectors/ops"
import { useFavorites } from "@/lib/favorites"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { UserMenuContent, UserAvatar, useCurrentUser } from "./user-menu"
import { toast } from "sonner"

function useCounts() {
  const open = useOpenExceptions()
  const db = useData((s) => s.db)
  const review = useMemo(() => (db ? db.orders.filter((o) => o.status === "pending_review").length : 0), [db])
  const critical = open.filter((x) => x.severity === "critical").length
  return { exceptions: open.filter((x) => x.severity !== "info").length, critical, review }
}

function isActive(pathname: string, item: NavItem) {
  if (item.match) return item.match.test(pathname)
  return pathname === item.href || pathname.startsWith(item.href + "/")
}

export function Sidebar({ onNavigate, forceExpanded }: { onNavigate?: () => void; forceExpanded?: boolean }) {
  const pathname = usePathname()
  const railPref = useUi((s) => s.rail)
  const rail = forceExpanded ? false : railPref
  const counts = useCounts()
  const [closed, setClosed] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem("wayline:nav-groups") ?? "{}")
    } catch {
      return {}
    }
  })
  const toggleGroup = (id: string) =>
    setClosed((c) => {
      const next = { ...c, [id]: !c[id] }
      try {
        localStorage.setItem("wayline:nav-groups", JSON.stringify(next))
      } catch {}
      return next
    })

  return (
    <div className={cn("flex h-full flex-col bg-surface", rail ? "w-16" : "w-[256px]")}>
      <Workspace rail={rail} />
      <nav
        aria-label="Main"
        className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-2.5 pb-6 [mask-image:linear-gradient(to_bottom,black_calc(100%-28px),transparent)]"
      >
        {NAV.map((group) => {
          const isClosed = !rail && closed[group.id]
          return (
            <div key={group.id} className="mt-3 first:mt-1">
              {!rail ? (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  aria-expanded={!isClosed}
                  className="micro group flex h-7 w-full items-center justify-between rounded-md px-2 text-faint-foreground hover:text-muted-foreground"
                >
                  {group.label}
                  <ChevronDown className={cn("size-3.5 opacity-0 transition-[transform,opacity] group-hover:opacity-100", isClosed && "-rotate-90 opacity-100")} />
                </button>
              ) : (
                <div className="mx-auto my-2 h-px w-6 bg-border" aria-hidden />
              )}
              {!isClosed && (
                <ul className="flex flex-col gap-0.5">
                  {group.items.map((item) => (
                    <li key={item.href}>
                      <NavLink item={item} active={isActive(pathname, item)} rail={rail} count={item.badge ? counts[item.badge] : 0} critical={item.badge === "exceptions" && counts.critical > 0} onNavigate={onNavigate} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        })}
        <div className="mt-3">
          <NavLink item={SETTINGS_ITEM} active={isActive(pathname, SETTINGS_ITEM)} rail={rail} count={0} onNavigate={onNavigate} />
        </div>
        {!rail && <Favorites onNavigate={onNavigate} />}
      </nav>
      <div className="border-t p-2.5">
        {!rail && <HealthChip exceptions={counts.exceptions} />}
        <UserCard rail={rail} />
      </div>
    </div>
  )
}

function NavLink({ item, active, rail, count, critical, onNavigate }: { item: NavItem; active: boolean; rail: boolean; count: number; critical?: boolean; onNavigate?: () => void }) {
  const Icon = item.icon
  const link = (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex h-9 items-center gap-3 rounded-[10px] text-[13.5px] font-medium transition-colors duration-150",
        rail ? "mx-auto w-11 justify-center" : "px-2.5",
        active ? (rail ? "bg-accent text-foreground" : "bg-signal text-on-signal") : "text-muted-foreground hover:bg-accent hover:text-foreground",
      )}
    >
      {rail && active && <span aria-hidden className="absolute -start-2.5 top-2 bottom-2 w-[3px] rounded-e-full bg-signal" />}
      <Icon className="size-[18px] shrink-0" strokeWidth={1.75} />
      {!rail && <span className="truncate">{item.label}</span>}
      {count > 0 &&
        (rail ? (
          <span className={cn("num absolute end-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold", critical ? "bg-critical-line text-white" : "bg-warning-line text-[oklch(0.25_0.05_70)]")}>
            {count}
          </span>
        ) : (
          <span
            className={cn(
              "num ms-auto flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold",
              active ? "bg-on-signal/15 text-on-signal" : critical ? "bg-critical-bg text-critical-fg" : "bg-warning-bg text-warning-fg",
            )}
          >
            {count}
          </span>
        ))}
    </Link>
  )
  if (!rail) return link
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right">
        {item.label}
        {count > 0 ? ` · ${count}` : ""}
      </TooltipContent>
    </Tooltip>
  )
}

function Workspace({ rail }: { rail: boolean }) {
  return (
    <div className={cn("flex h-14 shrink-0 items-center", rail ? "justify-center" : "px-2.5")}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className={cn("flex items-center gap-2.5 rounded-[10px] text-start transition-colors hover:bg-accent", rail ? "p-1.5" : "w-full p-1.5 pe-2")}
            aria-label="Switch workspace"
          >
            <LogoMark size={30} />
            {!rail && (
              <>
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-[13.5px] font-semibold">Wayline Logistics</span>
                  <span className="block truncate text-[12px] text-muted-foreground">NY/NJ Network</span>
                </span>
                <ChevronsUpDown className="size-4 text-faint-foreground" />
              </>
            )}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-64">
          <DropdownMenuLabel className="micro text-faint-foreground">Workspaces</DropdownMenuLabel>
          <DropdownMenuItem>
            <LogoMark size={22} /> <span className="flex-1">NY/NJ Network</span> <Check className="size-4" />
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => toast.info("Philadelphia is a demo workspace", { description: "Workspaces share one login; each has its own fleet, warehouses and settings." })}>
            <span className="flex size-[22px] items-center justify-center rounded-md bg-surface-sunken text-[10px] font-semibold">PH</span>
            <span className="flex-1">Philadelphia Metro</span>
            <span className="micro text-faint-foreground">Demo</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => toast("Create workspace", { description: "Template buyers wire this to their own onboarding." })}>New workspace…</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

function Favorites({ onNavigate }: { onNavigate?: () => void }) {
  const items = useFavorites((s) => s.items)
  const toggle = useFavorites((s) => s.toggle)
  if (!items.length) return null
  return (
    <div className="mt-4">
      <div className="micro flex h-7 items-center px-2 text-faint-foreground">Favorites</div>
      <ul className="flex flex-col gap-0.5">
        {items.map((f) => (
          <li key={f.href} className="group relative">
            <Link href={f.href} onClick={onNavigate} className="flex h-8 items-center gap-2.5 rounded-[10px] px-2.5 text-[13px] text-muted-foreground hover:bg-accent hover:text-foreground">
              <Star className="size-3.5 fill-current text-warning-line" />
              <span className={cn("truncate", f.type !== "view" && "num")}>{f.label}</span>
            </Link>
            <button type="button" aria-label={`Remove ${f.label} from favorites`} onClick={() => toggle(f)} className="absolute end-1.5 top-1.5 hidden rounded p-1 text-faint-foreground hover:text-foreground group-hover:block">
              <X className="size-3" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function HealthChip({ exceptions }: { exceptions: number }) {
  const db = useData((s) => s.db)
  const now = useNow(30_000)
  const p = useMemo(() => (db ? todayProgress(db, now) : null), [db, now])
  if (!p) return <div className="mb-2 h-9 rounded-[10px] skeleton-shimmer" />
  return (
    <Link href="/exceptions" className="mb-2 flex h-9 items-center gap-2 rounded-[10px] border bg-surface-sunken px-2.5 text-[12px] text-muted-foreground hover:text-foreground">
      <span className="relative flex size-2" aria-hidden>
        <span className="absolute inset-0 rounded-full bg-signal opacity-70 motion-safe:animate-[live-ping_2.4s_var(--ease)_infinite]" />
        <span className="relative size-2 rounded-full bg-signal" />
      </span>
      <span className="num text-foreground">{exceptions}</span> exceptions
      <span className="text-faint-foreground">·</span>
      <span className="num text-foreground">{Math.round(p.onTime * 100)}%</span> on-time
    </Link>
  )
}

function UserCard({ rail }: { rail: boolean }) {
  const user = useCurrentUser()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className={cn("flex w-full items-center gap-2.5 rounded-[10px] p-1.5 text-start hover:bg-accent", rail && "justify-center")} aria-label="Account menu">
          <UserAvatar name={user.name} hue={user.hue} />
          {!rail && (
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-[13px] font-medium">{user.name}</span>
              <span className="block truncate text-[12px] text-muted-foreground">{user.roleLabel}</span>
            </span>
          )}
          {!rail && <ChevronsUpDown className="size-4 text-faint-foreground" />}
        </button>
      </DropdownMenuTrigger>
      <UserMenuContent side={rail ? "right" : "top"} align="end" />
    </DropdownMenu>
  )
}
