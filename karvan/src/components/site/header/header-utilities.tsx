"use client"

import { Bell, GitCompareArrows, Globe, Heart, Menu, Search, Smartphone } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import type { MouseEvent, ReactNode } from "react"

import { IntentLink } from "@/components/site/intent-link"
import { openPanel, preloadPanel, preloadPopovers, togglePopover } from "@/components/site/panels/open"
import { useShellData } from "@/components/site/shell-context"
import { useCurrency } from "@/components/site/use-money"
import { buttonVariants } from "@/components/ui/button"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { usePathname } from "@/lib/i18n/navigation"
import { cn } from "@/lib/utils"
import { useCompareStore, useRoleStore, useWishlistStore } from "@/stores/shell"
import { useShellUi, type PopoverName } from "@/stores/shell-ui"

/** A count on a header button, read out as a sentence. My Karvan's top bar uses it too. */
export function Badge({ count, label }: { count: number; label: string }) {
  const locale = useLocale() as Locale
  if (count === 0) return null
  return (
    <span className="header-badge">
      <span aria-hidden="true">{formatNumber(locale, count)}</span>
      <span className="sr-only">{label}</span>
    </span>
  )
}

/** A header button that opens one of the utility popovers on its first press, loading it on approach. My Karvan's top bar (P6a) and the console's (P7a) reuse it; a console name loads the console's chunk. */
export function PopoverButton({ name, label, className, children }: { name: PopoverName; label: string; className?: string; children: ReactNode }) {
  const locale = useLocale() as Locale
  const open = useShellUi((state) => state.popover?.name === name)
  return (
    <button
      type="button"
      aria-label={label}
      aria-haspopup="dialog"
      aria-expanded={open}
      className={cn("header-control", className)}
      data-popover-trigger={name}
      onPointerEnter={() => preloadPopovers(locale, name)}
      onFocus={() => preloadPopovers(locale, name)}
      onClick={(event: MouseEvent<HTMLButtonElement>) => void togglePopover(name, event.currentTarget, locale)}
    >
      {children}
    </button>
  )
}

/** The right side of the bar (§7.1). Everything behind these buttons arrives when one is reached for; the buttons are all that's here. */
export function HeaderUtilities() {
  const t = useTranslations("shell.utilities")
  const locale = useLocale() as Locale
  const currency = useCurrency()
  const wishlist = useWishlistStore((state) => state.ids.length + state.places.length)
  const compare = useCompareStore((state) => state.ids.length)
  const setTrayOpen = useCompareStore((state) => state.setTrayOpen)
  const role = useRoleStore((state) => state.role)
  const { people } = useShellData()
  const account = useRoleStore((state) => state.account)
  // Someone who signed up here (a "cus-v" customer) has their own avatar, drawn from their customer id, which is its seed; the demo's two
  // people come with the shell's data. From the session alone, so the overlay's reader stays out of every page's first load.
  const member = role === "admin" ? people.admin : account?.startsWith("cus-v") ? { seed: account } : people.traveler
  // Signing in comes back here (P5b): the page's own path rides along as `next`. Built here, not with `loginHref`, whose checks are for
  // an address someone else wrote: they'd sit in every page's first load, and the sign-in page checks `next` anyway.
  const pathname = usePathname()
  const signIn = pathname === "/" ? "/login" : `/login?next=${encodeURIComponent(pathname)}`

  return (
    <div className="ms-auto flex shrink-0 items-center gap-0.5">
      <button
        type="button"
        aria-label={t("search")}
        data-palette-trigger=""
        className="header-control"
        onPointerEnter={() => preloadPanel("palette", locale)}
        onFocus={() => preloadPanel("palette", locale)}
        onClick={() => void openPanel("palette", locale)}
      >
        <Search aria-hidden="true" />
      </button>

      <PopoverButton name="locale" label={t("locale", { currency })} className="px-2.5 max-xl:hidden">
        <Globe aria-hidden="true" />
        <span dir="ltr" className="text-[0.8125rem] tabular-nums">
          {currency}
        </span>
      </PopoverButton>

      <PopoverButton name="wishlist" label={t("wishlist")} className="max-md:hidden">
        <Heart aria-hidden="true" />
        <Badge count={wishlist} label={t("savedCount", { count: wishlist })} />
      </PopoverButton>

      <button type="button" aria-label={t("compare")} className="header-control max-xl:hidden" onClick={() => setTrayOpen(true)} disabled={compare === 0} data-compare-trigger="">
        <GitCompareArrows aria-hidden="true" className={compare === 0 ? "opacity-50" : undefined} />
        <Badge count={compare} label={t("compareCount", { count: compare })} />
      </button>

      <PopoverButton name="app" label={t("app")} className="max-xl:hidden">
        <Smartphone aria-hidden="true" />
      </PopoverButton>

      <PopoverButton name="notifications" label={t("notifications")} className="when-member">
        <Bell aria-hidden="true" />
      </PopoverButton>

      <PopoverButton name="account" label={t("account")} className="when-member px-1">
        {/* A plain img: Base UI's Avatar isn't worth the first load for a picture most visitors never see. Hidden for guests, so it never loads for them. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/avatar/${encodeURIComponent(member.seed)}.svg`} alt="" width={30} height={30} loading="lazy" className="size-7.5 rounded-full bg-muted" />
      </PopoverButton>

      <IntentLink href={signIn} className="when-guest header-control px-3 max-xl:hidden" data-header-sign-in="">
        {t("signIn")}
      </IntentLink>

      <IntentLink href="/plan-a-trip" className={cn(buttonVariants({ size: "sm" }), "ms-1.5 max-xl:hidden")}>
        {t("planMyTrip")}
      </IntentLink>

      <button
        type="button"
        aria-label={t("menu")}
        data-mobile-menu-trigger=""
        className="header-control xl:hidden"
        onPointerEnter={() => preloadPanel("mobileMenu", locale)}
        onClick={() => void openPanel("mobileMenu", locale)}
      >
        <Menu aria-hidden="true" />
      </button>
    </div>
  )
}
