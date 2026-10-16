"use client"

import Link from "next/link"
import { useLocale, useTranslations } from "next-intl"
import { ChevronsUpDownIcon, CircleHelpIcon, KeyboardIcon, LogOutIcon, SettingsIcon, SparklesIcon, UserRoundIcon } from "lucide-react"
import { toast } from "sonner"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { BRAND } from "@/config/brand"
import { useWorkspace } from "@/lib/chat/store"
import { ui } from "@/lib/ui"
import { numberLocale } from "@/lib/format"
import { cn } from "@/lib/utils"

export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("")

export function UserAvatar({ size = 32, className }: { size?: number; className?: string }) {
  const profile = useWorkspace((s) => s.settings.profile)
  return (
    <Avatar className={cn("shrink-0 ring-1 ring-border", className)} style={{ width: size, height: size }}>
      {profile.avatar && <AvatarImage src={profile.avatar} alt="" />}
      <AvatarFallback className="bg-accent text-[11px] font-semibold text-accent-foreground">{initialsOf(profile.name)}</AvatarFallback>
    </Avatar>
  )
}

/** "1,240 / 10,000 requests this month", with the aurora bar. */
export function UsageMeter() {
  const t = useTranslations("shell")
  const locale = useLocale()
  const usage = useWorkspace((s) => s.usage)
  const pct = Math.min(100, (usage.used / usage.limit) * 100)
  const n = new Intl.NumberFormat(numberLocale(locale))
  return (
    <div className="rounded-xl border bg-card/70 p-3 shadow-surface">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium">{t("usageTitle")}</p>
        <Link href="/upgrade" className="rounded-sm text-xs font-semibold text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
          {t("usageUpgrade")}
        </Link>
      </div>
      <div
        role="meter"
        aria-label={t("usageTitle")}
        aria-valuemin={0}
        aria-valuemax={usage.limit}
        aria-valuenow={usage.used}
        aria-valuetext={t("usage", { used: n.format(usage.used), limit: n.format(usage.limit) })}
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full rounded-full bg-aurora transition-[width] duration-500" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1.5 text-[11px] text-muted-foreground tabular-nums">{t("usage", { used: n.format(usage.used), limit: n.format(usage.limit) })}</p>
    </div>
  )
}

export function UserMenuItems() {
  const t = useTranslations("shell")
  const profile = useWorkspace((s) => s.settings.profile)
  return (
    <>
      <DropdownMenuLabel className="flex items-center gap-2.5 p-2 font-normal">
        <UserAvatar size={36} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{profile.name}</span>
          <span className="block truncate text-xs text-muted-foreground">{profile.email}</span>
        </span>
      </DropdownMenuLabel>
      <DropdownMenuSeparator />
      <DropdownMenuGroup>
        <DropdownMenuItem asChild>
          <Link href="/upgrade">
            <SparklesIcon />
            {t("upgradePlan")}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => ui.open({ type: "settings", tab: "profile" })}>
          <UserRoundIcon />
          {t("profile")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => ui.open({ type: "settings" })}>
          <SettingsIcon />
          {t("settings")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => ui.open({ type: "shortcuts" })}>
          <KeyboardIcon />
          {t("shortcuts")}
          <DropdownMenuShortcut>⌘/</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href={BRAND.helpUrl} target="_blank" rel="noreferrer">
            <CircleHelpIcon />
            {t("help")}
          </a>
        </DropdownMenuItem>
      </DropdownMenuGroup>
      <DropdownMenuSeparator />
      <DropdownMenuItem variant="destructive" onSelect={() => toast(t("loggedOut"))}>
        <LogOutIcon />
        {t("logOut")}
      </DropdownMenuItem>
    </>
  )
}

/** The sidebar's user card: photo, name, e-mail and the menu. `compact` is the rail's avatar button. */
export function UserCard({ compact }: { compact?: boolean }) {
  const t = useTranslations("shell")
  const profile = useWorkspace((s) => s.settings.profile)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        // The full card is named by its visible name and e-mail (plus a hidden hint); only the bare avatar needs a label.
        aria-label={compact ? t("openUserMenu") : undefined}
        className={cn(
          "flex items-center gap-2.5 rounded-xl text-start outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-sidebar-accent",
          compact ? "size-10 justify-center" : "w-full p-2"
        )}
      >
        <UserAvatar size={compact ? 30 : 34} />
        {!compact && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{profile.name}</span>
              <span className="block truncate text-xs text-muted-foreground">{profile.email}</span>
              <span className="sr-only">{t("openUserMenu")}</span>
            </span>
            <ChevronsUpDownIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent side={compact ? "right" : "top"} align={compact ? "end" : "start"} className="w-64">
        <UserMenuItems />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
