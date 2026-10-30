"use client"

import { ChevronRight } from "lucide-react"
import Link from "@/components/kit/intent-link"
import { usePathname } from "next/navigation"
import * as React from "react"

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { useWorkspace, useWorkspaceHref } from "@/hooks/use-workspace"
import { navBadgesFor, type NavBadge } from "@/lib/data/shell"
import { useDataVersion } from "@/lib/data/store"
import { getEntityData } from "@/lib/data/workspace"
import { NAV_STATE_KEY, parseNavState, serializeNavState } from "@/lib/nav-state"
import { isItemActive, navGroups, type NavItem } from "@/lib/navigation"
import { createPersistedStore } from "@/lib/persisted-store"
import { cn } from "@/lib/utils"

const collapsedStore = createPersistedStore<string[]>({
  key: NAV_STATE_KEY,
  parse: parseNavState,
  serialize: serializeNavState,
})

const badgeToneClass = {
  warning: "bg-warning-soft text-warning-text",
  negative: "bg-negative-soft text-negative-text",
  primary: "bg-primary-soft text-primary-soft-foreground",
} as const

const railDotClass = { warning: "bg-warning", negative: "bg-negative", primary: "bg-primary" } as const

/**
 * Nav item styles (§7.2). Active: card with ring and shadow, label foreground medium, icon primary, a 2px primary
 * indicator on the left; on the icon rail only the indicator and the icon colour remain. Hover: sidebar-accent.
 */
export const navButtonClass = cn(
  "h-8 gap-2.5 text-body text-sidebar-foreground [&>svg]:size-4.5 [&>svg]:text-muted-foreground",
  "hover:[&>svg]:text-sidebar-accent-foreground",
  "data-[active=true]:bg-card data-[active=true]:font-medium data-[active=true]:text-foreground data-[active=true]:shadow-xs data-[active=true]:ring-1 data-[active=true]:ring-border data-[active=true]:[&>svg]:text-primary",
  "group-data-[collapsible=icon]:data-[active=true]:bg-transparent group-data-[collapsible=icon]:data-[active=true]:shadow-none group-data-[collapsible=icon]:data-[active=true]:ring-0",
)

export function ActiveIndicator() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary group-data-[collapsible=icon]:-left-1.5"
    />
  )
}

/**
 * The selected entity's badge counts, derived from its book (lib/data/shell.ts) and recomputed after any mutation. A
 * count of zero shows no badge.
 */
function useNavBadges() {
  const { entityId } = useWorkspace()
  const version = useDataVersion()
  return React.useMemo(() => {
    void version
    return navBadgesFor(getEntityData(entityId))
  }, [entityId, version])
}

const NavBadgesContext = React.createContext<Record<string, NavBadge> | null>(null)

function NavBadgesProvider({ children }: { children: React.ReactNode }) {
  return <NavBadgesContext value={useNavBadges()}>{children}</NavBadgesContext>
}

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const href = useWorkspaceHref()
  const { isMobile, setOpenMobile } = useSidebar()
  const badges = React.useContext(NavBadgesContext)
  const candidate = item.badge ? badges?.[item.badge] : undefined
  const badge = candidate && candidate.count > 0 ? candidate : undefined
  const badgeText = badge ? `${badge.count} ${badge.label}` : undefined

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        isActive={active}
        tooltip={badgeText ? `${item.title} · ${badgeText}` : item.title}
        className={navButtonClass}
      >
        <Link
          href={href(item.href)}
          aria-current={active ? "page" : undefined}
          onClick={() => isMobile && setOpenMobile(false)}
        >
          <item.icon strokeWidth={1.75} aria-hidden />
          <span>{item.title}</span>
        </Link>
      </SidebarMenuButton>
      {active && <ActiveIndicator />}
      {badge && (
        <>
          <SidebarMenuBadge
            className={cn("top-1.5! right-1.5 h-5 rounded-full px-1.5 text-caption", badgeToneClass[badge.tone])}
          >
            {badgeText}
          </SidebarMenuBadge>
          {/* On the icon rail the chip is hidden; a dot keeps the attention and the tooltip says what it is. */}
          <span
            aria-hidden
            className={cn(
              "pointer-events-none absolute top-1 right-1 hidden size-1.5 rounded-full ring-2 ring-sidebar group-data-[collapsible=icon]:block",
              railDotClass[badge.tone],
            )}
          />
        </>
      )}
    </SidebarMenuItem>
  )
}

/** The navigation groups (§10.1). Investments and Invoicing collapse, and remember it. */
export function NavMain({ initialCollapsed }: { initialCollapsed: string[] }) {
  const pathname = usePathname()
  const { state, isMobile } = useSidebar()
  const collapsed = React.useSyncExternalStore(collapsedStore.subscribe, collapsedStore.get, () => initialCollapsed)
  const rail = state === "collapsed" && !isMobile

  // Arriving on a page inside a closed group opens the group, so the active item is never hidden.
  React.useEffect(() => {
    const group = navGroups.find((candidate) => candidate.items.some((item) => isItemActive(item, pathname)))
    const current = collapsedStore.get()
    if (group?.collapsible && current.includes(group.id)) {
      collapsedStore.set(current.filter((id) => id !== group.id))
    }
  }, [pathname])

  function setGroupOpen(id: string, open: boolean) {
    const current = collapsedStore.get().filter((entry) => entry !== id)
    collapsedStore.set(open ? current : [...current, id])
  }

  return (
    <NavBadgesProvider>
      {navGroups.map((group) => {
        const items = (
          <SidebarMenu className="gap-0.5">
            {group.items.map((item) => (
              <NavLink key={item.href} item={item} active={isItemActive(item, pathname)} />
            ))}
          </SidebarMenu>
        )

        if (!group.collapsible) {
          return (
            <SidebarGroup key={group.id} className="py-1">
              <SidebarGroupLabel className="text-caption text-muted-foreground">{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>{items}</SidebarGroupContent>
            </SidebarGroup>
          )
        }

        // The rail has no labels to click, so every group shows its icons there.
        const open = rail || !collapsed.includes(group.id)
        return (
          <Collapsible
            key={group.id}
            open={open}
            onOpenChange={(next) => setGroupOpen(group.id, next)}
            className="group/collapsible"
          >
            <SidebarGroup className="py-1">
              <SidebarGroupLabel
                asChild
                className="text-caption text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              >
                <CollapsibleTrigger>
                  {group.label}
                  <ChevronRight
                    aria-hidden
                    strokeWidth={1.75}
                    className="ml-auto transition-transform duration-(--dur-base) ease-out group-data-[state=open]/collapsible:rotate-90"
                  />
                </CollapsibleTrigger>
              </SidebarGroupLabel>
              <CollapsibleContent className="overflow-hidden data-[state=closed]:animate-collapsible-up data-[state=open]:animate-collapsible-down">
                <SidebarGroupContent>{items}</SidebarGroupContent>
              </CollapsibleContent>
            </SidebarGroup>
          </Collapsible>
        )
      })}
    </NavBadgesProvider>
  )
}
