"use client"

import { ArrowUpRight, BookOpen, ChevronsUpDown, Globe, Keyboard, LifeBuoy, Search, Sparkle } from "lucide-react"
import Link from "@/components/kit/intent-link"
import { usePathname } from "next/navigation"

import { EntitySwitcher } from "@/components/shell/entity-switcher"
import { ActiveIndicator, NavMain, navButtonClass } from "@/components/shell/nav-main"
import { useShell } from "@/components/shell/shell-provider"
import { UserAvatar, UserMenuContent } from "@/components/shell/user-menu"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"
import { useModKey } from "@/hooks/use-platform"
import { useScrollFade } from "@/hooks/use-scroll-fade"
import { useWorkspaceHref } from "@/hooks/use-workspace"
import { useCurrentUser } from "@/lib/settings-store"
import { isItemActive, settingsItem } from "@/lib/navigation"
import { siteConfig } from "@/lib/site-config"

function QuickSearch() {
  const { open } = useShell()
  const { isMobile, setOpenMobile } = useSidebar()
  const mod = useModKey()

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          tooltip={`Search (${mod} K)`}
          onClick={() => {
            if (isMobile) setOpenMobile(false)
            open("palette")
          }}
          className="h-8 gap-2.5 bg-card text-muted-foreground shadow-xs ring-1 ring-sidebar-border hover:bg-card hover:text-foreground [&>svg]:size-4"
        >
          <Search strokeWidth={1.75} aria-hidden />
          <span>Search…</span>
          <KbdGroup className="ml-auto group-data-[collapsible=icon]:hidden" aria-hidden>
            <Kbd>{mod}</Kbd>
            <Kbd>K</Kbd>
          </KbdGroup>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}

function Resources() {
  const { open } = useShell()
  const { isMobile, state } = useSidebar()

  return (
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <SidebarMenuButton tooltip="Resources" className={navButtonClass}>
            <LifeBuoy strokeWidth={1.75} aria-hidden />
            <span>Resources</span>
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent side={isMobile || state === "expanded" ? "top" : "right"} align="start" className="w-60">
          <DropdownMenuLabel className="text-caption text-muted-foreground">Resources</DropdownMenuLabel>
          <DropdownMenuItem asChild>
            <a href={siteConfig.links.docs} target="_blank" rel="noreferrer">
              <BookOpen strokeWidth={1.75} />
              Documentation
              <span className="sr-only"> (opens in a new tab)</span>
              <ArrowUpRight aria-hidden className="ml-auto" />
            </a>
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => open("changelog")}>
            <Sparkle strokeWidth={1.75} />
            Changelog
            <DropdownMenuShortcut>v{siteConfig.version}</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <a href={siteConfig.links.landing} target="_blank" rel="noreferrer">
              <Globe strokeWidth={1.75} />
              Landing page
              <span className="sr-only"> (opens in a new tab)</span>
              <ArrowUpRight aria-hidden className="ml-auto" />
            </a>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => open("shortcuts")}>
            <Keyboard strokeWidth={1.75} />
            Keyboard shortcuts
            <DropdownMenuShortcut>?</DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  )
}

function UserCard() {
  const user = useCurrentUser()
  const { isMobile, state } = useSidebar()
  return (
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <SidebarMenuButton
            size="lg"
            className="gap-2.5 data-[state=open]:bg-sidebar-accent"
          >
            <UserAvatar />
            <span className="grid min-w-0 flex-1 text-left">
              <span className="truncate text-body-strong text-foreground">{user.name}</span>
              <span className="truncate text-caption font-normal text-muted-foreground">{user.role}</span>
            </span>
            <span className="sr-only">, account menu</span>
            <ChevronsUpDown aria-hidden strokeWidth={1.75} className="ml-auto size-4 text-muted-foreground" />
          </SidebarMenuButton>
        </DropdownMenuTrigger>
        <UserMenuContent side={isMobile || state === "expanded" ? "top" : "right"} align="end" sideOffset={6} />
      </DropdownMenu>
    </SidebarMenuItem>
  )
}

/** The sidebar (§10.1): entity switcher, quick search, navigation groups, resources, settings and the user card. */
export function AppSidebar({ initialCollapsed }: { initialCollapsed: string[] }) {
  const pathname = usePathname()
  const href = useWorkspaceHref()
  const { isMobile, setOpenMobile } = useSidebar()
  const settingsActive = isItemActive(settingsItem, pathname)
  const fadeRef = useScrollFade<HTMLDivElement>()

  return (
    <Sidebar variant="inset" collapsible="icon" aria-label="Main navigation">
      <SidebarHeader className="gap-3 pb-1">
        <EntitySwitcher />
        <QuickSearch />
      </SidebarHeader>
      <SidebarContent ref={fadeRef} className="scroll-fade gap-0 py-1">
        <NavMain initialCollapsed={initialCollapsed} />
      </SidebarContent>
      <SidebarFooter className="gap-1 border-t border-sidebar-border pt-2 group-data-[collapsible=icon]:border-transparent">
        <SidebarMenu className="gap-0.5">
          <Resources />
          <SidebarMenuItem>
            <SidebarMenuButton asChild isActive={settingsActive} tooltip="Settings" className={navButtonClass}>
              <Link
                href={href(settingsItem.href)}
                aria-current={settingsActive ? "page" : undefined}
                onClick={() => isMobile && setOpenMobile(false)}
              >
                <settingsItem.icon strokeWidth={1.75} aria-hidden />
                <span>Settings</span>
              </Link>
            </SidebarMenuButton>
            {settingsActive && <ActiveIndicator />}
          </SidebarMenuItem>
          <UserCard />
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
