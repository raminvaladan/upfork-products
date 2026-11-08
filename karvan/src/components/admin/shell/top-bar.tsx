"use client"

import { Bell, ChevronRight, KeyRound, Languages, LogOut, Menu, MoonStar, Plus, Rows3, Rows4, Search, Sun, UserRound } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { toast } from "sonner"

import { Badge, PopoverButton } from "@/components/site/header/header-utilities"
import { IntentLink } from "@/components/site/intent-link"
import { openPanel, preloadPanel } from "@/components/site/panels/open"
import { useShellData } from "@/components/site/shell-context"
import { buttonVariants } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuShortcut, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { matchRoute } from "@/config/routes"
import { avatarSrc } from "@/lib/account/avatar"
import { useStaffInbox } from "@/lib/api/console-hooks"
import { LOCALES, localeInfo, type Locale } from "@/lib/i18n/locales"
import { usePathname, useRouter } from "@/lib/i18n/navigation"
import { cn } from "@/lib/utils"
import { useRoleStore } from "@/stores/shell"
import { useThemeStore } from "@/stores/theme"

import { CONSOLE_NAV, labelKeyOf, routeMatches } from "./nav"
import { RangePicker } from "./range-picker"
import { SHORTCUTS, shortcutHref } from "./shortcuts"

/** The staff member in the session; the demo's owner unless a sign-in said otherwise. */
export function useStaffId() {
  const account = useRoleStore((state) => state.account)
  return account?.startsWith("stf-") ? account : "stf-daniel-rezaei"
}

/** Where you are: the console, the sidebar's group and the page, from the route registry. */
function Breadcrumbs() {
  const t = useTranslations("admin.shell")
  const tr = useTranslations("routes")
  const path = usePathname()
  const match = matchRoute(path)
  const group = CONSOLE_NAV.find((candidate) => candidate.items.some((entry) => routeMatches(entry.route, path)))
  const parent = group?.items.find((entry) => routeMatches(entry.route, path))
  const here = match?.route
  return (
    <nav aria-label={t("breadcrumbs")} className="console-crumbs min-w-0 max-sm:hidden" data-console-crumbs="">
      <ol className="flex min-w-0 items-center gap-1">
        <li className="shrink-0 max-md:hidden">
          <IntentLink href="/admin" className="console-crumb">
            {t("console")}
          </IntentLink>
        </li>
        {group && group.id !== "overview" ? (
          <li className="flex min-w-0 shrink items-center gap-1 max-md:hidden">
            <ChevronRight aria-hidden="true" className="console-crumb-sep" />
            <span className="console-crumb truncate">{t(`groups.${group.id}`)}</span>
          </li>
        ) : null}
        {parent && here && parent.route.id !== here.id ? (
          <li className="flex min-w-0 shrink items-center gap-1 max-lg:hidden">
            <ChevronRight aria-hidden="true" className="console-crumb-sep" />
            <IntentLink href={parent.route.path as never} className="console-crumb truncate">
              {tr(labelKeyOf(parent.route) as never)}
            </IntentLink>
          </li>
        ) : null}
        {here ? (
          <li className="flex min-w-0 items-center gap-1">
            <ChevronRight aria-hidden="true" className="console-crumb-sep max-md:hidden" />
            <span aria-current="page" className="console-crumb is-current truncate">
              {tr(labelKeyOf(here) as never)}
            </span>
          </li>
        ) : null}
      </ol>
    </nav>
  )
}

/** Quick create (§10.1): the `create` rows of the shortcut table, with their keys. */
function QuickCreate() {
  const t = useTranslations("admin.shell")
  const ts = useTranslations("admin.shortcuts")
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className={cn(buttonVariants({ size: "sm" }), "console-create")} aria-label={t("create")} data-console-create="">
        <Plus aria-hidden="true" className="size-4" />
        <span className="max-xl:sr-only">{t("create")}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={6} className="w-60" data-console-create-menu="">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("createTitle")}</DropdownMenuLabel>
          {SHORTCUTS.filter((shortcut) => shortcut.group === "create").map((shortcut) => (
            <DropdownMenuItem key={shortcut.id} className="min-h-10" render={<IntentLink href={shortcutHref(shortcut) as never} />} data-create={shortcut.id}>
              {ts(`names.${shortcut.id as "newBooking"}`)}
              <DropdownMenuShortcut dir="ltr">{shortcut.keys.join(" ")}</DropdownMenuShortcut>
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function AccountMenu() {
  const t = useTranslations("admin.shell")
  const { people } = useShellData()
  const signOut = useRoleStore((state) => state.signOut)
  const router = useRouter()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="header-control ms-1 px-1" aria-label={t("accountOf", { name: people.admin.name })} data-console-account="">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={avatarSrc(null, people.admin.seed)} alt="" width={30} height={30} className="size-7.5 rounded-full bg-muted" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={6} className="w-60" data-console-account-menu="">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <span className="block truncate text-sm font-semibold text-foreground">{people.admin.name}</span>
            <span className="block truncate text-xs font-normal">{t("role")}</span>
          </DropdownMenuLabel>
          <DropdownMenuItem className="min-h-10" render={<IntentLink href="/admin/settings/profile" />}>
            <UserRound aria-hidden="true" />
            {t("profile")}
          </DropdownMenuItem>
          <DropdownMenuItem className="min-h-10" render={<IntentLink href="/admin/settings/security" />}>
            <KeyRound aria-hidden="true" />
            {t("security")}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="min-h-10"
          onClick={() => {
            // The console is private: signing out leaves it for the home page, as My Karvan's menu does (P5b).
            signOut()
            toast.success(t("signedOut"))
            router.push("/")
          }}
          data-sign-out=""
        >
          <LogOut aria-hidden="true" />
          {t("signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** Theme, language and density, each one press (§10.1). */
function Toggles() {
  const t = useTranslations("admin.shell")
  const locale = useLocale() as Locale
  const router = useRouter()
  const path = usePathname()
  const resolved = useThemeStore((state) => state.resolved)
  const setMode = useThemeStore((state) => state.setMode)
  const density = useThemeStore((state) => state.density)
  const customize = useThemeStore((state) => state.customize)
  const other = LOCALES.find((code) => code !== locale) as Locale
  const compact = density === "compact"
  return (
    <>
      <button type="button" className="header-control" aria-label={t(resolved === "dark" ? "themeLight" : "themeDark")} onClick={() => setMode(resolved === "dark" ? "light" : "dark")} data-console-theme="">
        {resolved === "dark" ? <Sun aria-hidden="true" /> : <MoonStar aria-hidden="true" />}
      </button>
      <button type="button" className="header-control max-sm:hidden" aria-label={t("language", { language: localeInfo(other).label })} onClick={() => router.replace(`${path}${window.location.search}` as never, { locale: other, scroll: false })} data-console-locale="">
        <Languages aria-hidden="true" />
      </button>
      <button type="button" className="header-control max-sm:hidden" aria-pressed={compact} aria-label={t("density")} onClick={() => customize({ density: compact ? "comfortable" : "compact" })} data-console-density="">
        {compact ? <Rows4 aria-hidden="true" /> : <Rows3 aria-hidden="true" />}
      </button>
    </>
  )
}

/** The console's top bar (§10.1). Everything behind its buttons loads when someone reaches for it. */
export function ConsoleTopBar({ onMenu }: { onMenu: () => void }) {
  const t = useTranslations("admin.shell")
  const locale = useLocale() as Locale
  const staffId = useStaffId()
  const { data: inbox } = useStaffInbox(staffId)
  const waiting = inbox ? inbox.unread + inbox.decisions.length : 0
  return (
    <header className="console-topbar" data-console-topbar="">
      <button type="button" className="header-control md:hidden" aria-label={t("menu")} onClick={onMenu} data-console-menu="">
        <Menu aria-hidden="true" />
      </button>
      <Breadcrumbs />
      <button
        type="button"
        className="console-search"
        data-palette-trigger=""
        onPointerEnter={() => preloadPanel("consolePalette", locale)}
        onFocus={() => preloadPanel("consolePalette", locale)}
        onClick={() => void openPanel("consolePalette", locale)}
        aria-keyshortcuts="Control+K"
      >
        <Search aria-hidden="true" className="size-4 shrink-0" />
        <span className="truncate max-lg:sr-only">{t("search")}</span>
        <kbd dir="ltr" aria-hidden="true" className="console-kbd max-xl:hidden">
          {"Ctrl K"}
        </kbd>
      </button>
      <div className="ms-auto flex shrink-0 items-center gap-0.5">
        <RangePicker compact className="max-lg:hidden" />
        <QuickCreate />
        {/* The name holds the count the badge shows ("Notifications, 7 need you"): axe's label-content-name-mismatch, serious, once the badge drew (P7b). */}
        <PopoverButton name="consoleInbox" label={waiting > 0 ? `${t("notifications")}${locale === "fa" ? "، " : ", "}${t("notificationsCount", { count: waiting })}` : t("notifications")} className="ms-1">
          <Bell aria-hidden="true" />
          <Badge count={waiting} label={t("notificationsCount", { count: waiting })} />
        </PopoverButton>
        <Toggles />
        <AccountMenu />
      </div>
    </header>
  )
}
