"use client"

import { Ellipsis, Eye, EyeOff, Moon, Palette, Sparkles, Sun } from "lucide-react"
import Link from "@/components/kit/intent-link"
import { usePathname } from "next/navigation"
import * as React from "react"

import { HeaderButton } from "@/components/shell/header-button"
import { NotificationCenter } from "@/components/shell/notification-center"
import { PeriodPicker } from "@/components/shell/period-picker"
import { PrivacyToggle } from "@/components/shell/privacy-toggle"
import { useShell } from "@/components/shell/shell-provider"
import { useShellScroll } from "@/components/shell/shell-scroll"
import { ThemeToggle } from "@/components/shell/theme-toggle"
import { UserAvatar, UserMenuContent } from "@/components/shell/user-menu"
import { usePrivacy } from "@/components/theme/privacy-provider"
import { useThemeCustomizer } from "@/components/theme/theme-customizer-provider"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useModKey } from "@/hooks/use-platform"
import { useWorkspaceHref } from "@/hooks/use-workspace"
import { useCurrentUser } from "@/lib/settings-store"
import { breadcrumbFor } from "@/lib/navigation"
import { siteConfig } from "@/lib/site-config"
import { cn } from "@/lib/utils"

function AppBreadcrumb() {
  const pathname = usePathname()
  const href = useWorkspaceHref()
  const crumbs = breadcrumbFor(pathname)

  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap text-body">
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1
          return (
            <React.Fragment key={`${crumb.label}-${index}`}>
              {/* Phones keep only the current page; the sidebar sheet has the rest. */}
              <BreadcrumbItem className={cn("min-w-0", !last && "max-md:hidden")}>
                {last ? (
                  <BreadcrumbPage className="truncate font-medium">{crumb.label}</BreadcrumbPage>
                ) : crumb.href ? (
                  <BreadcrumbLink asChild>
                    <Link href={href(crumb.href)}>{crumb.label}</Link>
                  </BreadcrumbLink>
                ) : (
                  <span className="text-muted-foreground">{crumb.label}</span>
                )}
              </BreadcrumbItem>
              {!last && <BreadcrumbSeparator className="max-md:hidden" />}
            </React.Fragment>
          )
        })}
      </BreadcrumbList>
    </Breadcrumb>
  )
}

function AskButton() {
  const { open } = useShell()
  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={() => open("assistant")}
      className="gap-1.5 text-muted-foreground hover:text-foreground max-xl:size-8 max-xl:px-0 [&_svg]:size-4.5"
      aria-label={`Ask ${siteConfig.name}`}
      data-testid="ask-trigger"
    >
      <Sparkles strokeWidth={1.75} className="text-primary dark:text-primary-soft-foreground" />
      <span className="max-xl:sr-only">Ask {siteConfig.name}</span>
    </Button>
  )
}

/** Phones: privacy, assistant, theme and appearance fold into one `…` menu (§14.2 point 7). */
function OverflowMenu() {
  const { open } = useShell()
  const privacy = usePrivacy()
  const { resolvedMode, setMode } = useThemeCustomizer()
  const mod = useModKey()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="More actions"
          className="text-muted-foreground hover:text-foreground [&_svg]:size-4.5"
          data-testid="header-overflow"
        >
          <Ellipsis strokeWidth={1.75} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onSelect={privacy.toggle}>
          {privacy.hidden ? <Eye strokeWidth={1.75} /> : <EyeOff strokeWidth={1.75} />}
          {privacy.hidden ? "Show amounts" : "Hide amounts"}
          <DropdownMenuShortcut>{mod}.</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => open("assistant")}>
          <Sparkles strokeWidth={1.75} />
          Ask {siteConfig.name}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => setMode(resolvedMode === "dark" ? "light" : "dark")}>
          {resolvedMode === "dark" ? <Sun strokeWidth={1.75} /> : <Moon strokeWidth={1.75} />}
          {resolvedMode === "dark" ? "Light mode" : "Dark mode"}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => open("customizer")}>
          <Palette strokeWidth={1.75} />
          Appearance…
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * The header (§10.2), sticky inside the inset panel: sidebar trigger · breadcrumb on the left; period, privacy, Ask
 * Meridian, notifications, theme, appearance and the avatar on the right. It gains a blurred background and a border
 * once the panel scrolls.
 */
export function AppHeader() {
  const user = useCurrentUser()
  const { scrolled } = useShellScroll()
  const { open } = useShell()
  const mod = useModKey()

  return (
    <TooltipProvider delayDuration={300}>
      <header
        data-scrolled={scrolled}
        className={cn(
          "sticky top-0 z-20 flex h-14 shrink-0 items-center gap-2 border-b border-transparent px-4 transition-[background-color,border-color] duration-(--dur-base) lg:px-6",
          "data-[scrolled=true]:border-border data-[scrolled=true]:bg-background/80 data-[scrolled=true]:backdrop-blur-md",
        )}
      >
        <SidebarTrigger
          className="-ml-1.5 size-8 text-muted-foreground hover:text-foreground [&_svg]:size-4.5"
          aria-label={`Toggle sidebar (${mod} B)`}
          data-testid="sidebar-trigger"
        />
        <Separator orientation="vertical" className="mr-1 data-[orientation=vertical]:h-4" />
        <AppBreadcrumb />

        <div className="ml-auto flex shrink-0 items-center gap-1">
          <div className="max-md:hidden">
            <PeriodPicker />
          </div>
          <div className="md:hidden">
            <PeriodPicker compact />
          </div>
          <Separator orientation="vertical" className="mx-1 data-[orientation=vertical]:h-4 max-md:hidden" />
          <div className="flex items-center gap-0.5 max-md:hidden">
            <PrivacyToggle />
            <AskButton />
          </div>
          <NotificationCenter />
          <div className="flex items-center gap-0.5 max-md:hidden">
            <ThemeToggle />
            <HeaderButton label="Appearance" onClick={() => open("customizer")} data-testid="customizer-trigger">
              <Palette strokeWidth={1.75} />
            </HeaderButton>
          </div>
          <div className="md:hidden">
            <OverflowMenu />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                className="ml-1 rounded-[10px] p-0"
                data-testid="avatar-trigger"
              >
                <UserAvatar />
                {/* Named by text, not aria-label: the visible initials would otherwise fail axe's label-in-name. */}
                <span className="sr-only">{user.name}: account menu</span>
              </Button>
            </DropdownMenuTrigger>
            <UserMenuContent align="end" sideOffset={8} />
          </DropdownMenu>
        </div>
      </header>
    </TooltipProvider>
  )
}
