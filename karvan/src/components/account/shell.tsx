"use client"

import { Bell, ChevronsLeft, Ellipsis, Globe, Plus, Search, Sparkles } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { lazy, Suspense, useState, useSyncExternalStore, type ReactNode } from "react"

import { Logo } from "@/components/brand/logo"
import { BottomTabs } from "@/components/site/dock/bottom-tabs"
import { PopoverButton } from "@/components/site/header/header-utilities"
import { IntentLink } from "@/components/site/intent-link"
import { openPanel, preloadPanel } from "@/components/site/panels/open"
import { useShellData } from "@/components/site/shell-context"
import { useCurrency } from "@/components/site/use-money"
import { buttonVariants } from "@/components/ui/button"
import { STORE_KEYS } from "@/config/theme"
import { rewardStanding } from "@/lib/account/trips"
import { useAccount, useTripCatalog } from "@/lib/account/use-account"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { usePathname } from "@/lib/i18n/navigation"
import { avatarSrc, useAvatar } from "@/lib/account/avatar"
import { safeStorage } from "@/lib/safe-storage"
import { cn } from "@/lib/utils"
import { useRoleStore } from "@/stores/shell"

import { ACCOUNT_NAV, type AccountNavItem } from "./nav"

const MoreSheet = lazy(() => import("./more-sheet").then((module) => ({ default: module.MoreSheet })))

// ---- The folded sidebar: the boot script sets the attribute before the first paint, CSS draws from it, React only reads it --------------

const RAIL = "data-account-rail"
const RAIL_EVENT = "karvan:account-rail"
const readRail = () => document.documentElement.hasAttribute(RAIL)
const subscribeRail = (listener: () => void) => {
  window.addEventListener(RAIL_EVENT, listener)
  return () => window.removeEventListener(RAIL_EVENT, listener)
}
function setRail(folded: boolean) {
  document.documentElement.toggleAttribute(RAIL, folded)
  if (folded) safeStorage.setItem(STORE_KEYS.accountRail, "1")
  else safeStorage.removeItem(STORE_KEYS.accountRail)
  window.dispatchEvent(new Event(RAIL_EVENT))
}
const useRail = () => useSyncExternalStore(subscribeRail, readRail, () => false)

/** The person in the session: the demo's two from the shell's data, someone who signed up here from their own id (as the site header does). */
function useMember() {
  const role = useRoleStore((state) => state.role)
  const account = useRoleStore((state) => state.account)
  const { people } = useShellData()
  // A photo the traveler added in Profile (P6b) stands in for the seed's drawing, in this browser.
  const photo = useAvatar(role === "traveler" ? account : null)
  if (role === "admin") return { seed: people.admin.seed, name: people.admin.name, src: avatarSrc(null, people.admin.seed) }
  if (account?.startsWith("cus-v")) return { seed: account, name: null, src: avatarSrc(photo, account) }
  return { seed: people.traveler.seed, name: people.traveler.name, src: avatarSrc(photo, people.traveler.seed) }
}

/** A progress ring: the share is drawn, the words say it. */
export function Ring({ value, size = 44, stroke = 4, className, children }: { value: number; size?: number; stroke?: number; className?: string; children?: ReactNode }) {
  const radius = (size - stroke) / 2
  const length = 2 * Math.PI * radius
  const share = Math.max(0, Math.min(1, value))
  return (
    <span className={cn("account-ring", className)} style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" strokeOpacity="0.16" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${share * length} ${length}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      </svg>
      {children ? <span className="account-ring-inner">{children}</span> : null}
    </span>
  )
}

/** The sidebar's foot (§9): tier, points, what's left to the next tier, from the reward rows P6b's rewards page reads too. */
export function TierCard({ compact }: { compact?: boolean }) {
  const t = useTranslations("account.shell.tier")
  const locale = useLocale() as Locale
  const state = useAccount()
  const standing = state.kind === "ready" ? rewardStanding(state.rows.rewards) : null
  const n = (value: number) => formatNumber(locale, value)
  // Staff have no points of their own here (DECISIONS P6a.2): no card rather than one that waits for ever.
  if (state.kind === "staff") return null
  const summary = standing ? (standing.next ? t("summary", { tier: standing.tier.name[locale], points: n(standing.balance), left: n(standing.toNext), next: standing.next.name[locale] }) : t("summaryTop", { tier: standing.tier.name[locale], points: n(standing.balance) })) : t("loading")
  return (
    <div className="account-tier" data-tier-card={standing?.tier.id ?? "loading"} data-compact={compact ? "" : undefined}>
      <div className="account-tier-row">
        <Ring value={standing?.progress ?? 0} className="text-accent-text">
          <Sparkles className="size-4" />
        </Ring>
        <div className="account-tier-words min-w-0" aria-live="polite">
          <p className="truncate text-sm font-semibold">{standing ? standing.tier.name[locale] : <span className="account-skeleton-line w-20" />}</p>
          <p className="text-xs text-muted-foreground">{standing ? t("points", { points: n(standing.balance) }) : <span className="account-skeleton-line w-24" />}</p>
          <p className="sr-only">{summary}</p>
        </div>
      </div>
      {standing?.next ? (
        <p className="account-tier-next text-xs text-muted-foreground" aria-hidden="true">
          {t("toNext", { left: n(standing.toNext), next: standing.next.name[locale] })}
        </p>
      ) : (
        <p className="account-tier-next text-xs text-muted-foreground" aria-hidden="true">
          {standing ? t("top") : " "}
        </p>
      )}
      <IntentLink href={"/account/rewards" as never} className="account-tier-link" data-referral-link="">
        {t("refer")}
      </IntentLink>
    </div>
  )
}

function NavLink({ item, current, label }: { item: AccountNavItem; current: boolean; label: string }) {
  return (
    <IntentLink href={item.href as never} aria-current={current ? "page" : undefined} className="account-nav-link" data-nav={item.id}>
      <item.Icon aria-hidden="true" className="account-nav-icon" />
      <span className="account-nav-label">{label}</span>
      <span className="account-tip" aria-hidden="true">
        {label}
      </span>
    </IntentLink>
  )
}

function Sidebar() {
  const t = useTranslations("account.shell")
  const locale = useLocale() as Locale
  const pathname = usePathname()
  const folded = useRail()
  return (
    <aside className="account-sidebar" data-account-sidebar="">
      <div className="account-sidebar-head">
        <IntentLink href="/" className="account-logo" aria-label={t("home")}>
          <span className="account-logo-full">
            <Logo locale={locale} size={1.5} />
          </span>
          <span className="account-logo-mark">
            <Logo variant="mark" locale={locale} size={1.5} />
          </span>
        </IntentLink>
      </div>
      <nav aria-label={t("navLabel")} className="account-nav">
        <ul>
          {ACCOUNT_NAV.map((item) => (
            <li key={item.id}>
              <NavLink item={item} current={item.match(pathname)} label={t(`nav.${item.id}`)} />
            </li>
          ))}
        </ul>
      </nav>
      <div className="account-sidebar-foot">
        <TierCard />
        <button type="button" className="account-fold" onClick={() => setRail(!folded)} aria-pressed={folded} aria-label={folded ? t("unfold") : t("fold")} data-account-fold="">
          <ChevronsLeft aria-hidden="true" className="account-fold-icon size-4" />
          <span className="account-nav-label">{t("fold")}</span>
        </button>
      </div>
    </aside>
  )
}

function TopBar() {
  const t = useTranslations("account.shell")
  const tu = useTranslations("shell.utilities")
  const locale = useLocale() as Locale
  const currency = useCurrency()
  const member = useMember()
  return (
    <header className="account-topbar" data-account-topbar="">
      <IntentLink href="/" className="account-topbar-logo md:hidden" aria-label={t("home")}>
        <Logo variant="mark" locale={locale} size={1.5} />
      </IntentLink>
      <button
        type="button"
        className="account-search"
        data-palette-trigger=""
        onPointerEnter={() => preloadPanel("palette", locale)}
        onFocus={() => preloadPanel("palette", locale)}
        onClick={() => void openPanel("palette", locale)}
        aria-keyshortcuts="Control+K"
      >
        <Search aria-hidden="true" className="size-4 shrink-0" />
        {/* Its name is the words it shows (WCAG 2.5.3); on a phone they're read but not drawn. */}
        <span className="truncate max-sm:sr-only">{t("search")}</span>
        <kbd dir="ltr" aria-hidden="true" className="account-kbd max-lg:hidden">
          {"Ctrl K"}
        </kbd>
      </button>
      <div className="ms-auto flex shrink-0 items-center gap-0.5">
        <PopoverButton name="locale" label={tu("locale", { currency })} className="px-2.5 max-sm:hidden">
          <Globe aria-hidden="true" />
          <span dir="ltr" className="text-[0.8125rem] tabular-nums">
            {currency}
          </span>
        </PopoverButton>
        <PopoverButton name="notifications" label={tu("notifications")}>
          <Bell aria-hidden="true" />
        </PopoverButton>
        <IntentLink href="/tours" className={cn(buttonVariants({ size: "sm" }), "ms-1.5 max-md:hidden")} data-book-new="">
          <Plus aria-hidden="true" className="size-4" />
          {t("book")}
        </IntentLink>
        <PopoverButton name="account" label={member.name ? t("accountOf", { name: member.name }) : tu("account")} className="ms-1 px-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={member.src} alt="" width={30} height={30} className="size-7.5 rounded-full bg-muted object-cover" />
        </PopoverButton>
      </div>
    </header>
  )
}

/**
 * My Karvan's own app shell (§9, row 34): no marketing header or footer. A sidebar of the ten places that folds to icons and remembers
 * it, from 768 px; under that the phone's tab bar (`AccountTabs`, in the dock) and the same places under "More". The top bar has search,
 * currency and language, notifications, "Book a new trip" and the avatar's menu, all of them the site's own popovers. The fold is drawn
 * by CSS from an attribute the boot script sets before the first paint, so neither a reload nor reading the session moves anything.
 */
export function AccountShell({ children }: { children: ReactNode }) {
  // The trips' public facts start with the shell, beside the traveler's own file, not after it: the overview's hero waits on both.
  useTripCatalog()
  return (
    <div className="account-app" data-account-app="">
      <Sidebar />
      <div className="account-column">
        <TopBar />
        <main id="main-content" tabIndex={-1} className="account-main outline-hidden">
          {children}
        </main>
      </div>
    </div>
  )
}

/** The phone's five (DECISIONS P6a.4): Overview, Trips, Wishlist, Messages, and More, which opens the other six and the tier card in a sheet. */
export function AccountTabs() {
  const t = useTranslations("account.shell")
  const pathname = usePathname()
  const [more, setMore] = useState<boolean | null>(null)
  const tabbed = ACCOUNT_NAV.filter((item) => item.tab)
  const elsewhere = ACCOUNT_NAV.filter((item) => !item.tab).some((item) => item.match(pathname))
  return (
    <>
      <BottomTabs
        label={t("tabsLabel")}
        className="when-member"
        tabs={[
          ...tabbed.map((item) => ({ id: item.id, href: item.href, Icon: item.Icon, label: t(`tabs.${item.id as "overview" | "trips" | "wishlist" | "messages"}`), current: item.match(pathname) })),
          { id: "more", Icon: Ellipsis, label: t("tabs.more"), current: elsewhere || more === true, onSelect: () => setMore(true), expanded: more === true },
        ]}
      />
      {more !== null ? (
        <Suspense fallback={null}>
          <MoreSheet open={more} onOpenChange={setMore} />
        </Suspense>
      ) : null}
    </>
  )
}
