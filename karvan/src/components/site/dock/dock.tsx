"use client"

import { Compass, Heart, MessageCircle, Sparkles, Luggage, UserRound, ArrowUp } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useRef, type ComponentType } from "react"

import { scrollToTop } from "@/components/motion/smooth-scroll"
import { IntentLink } from "@/components/site/intent-link"
import { createLoader, LazyIntl } from "@/components/site/lazy"
import { openPanel, preloadPanel } from "@/components/site/panels/open"
import { siteConfig } from "@/config/site"
import { usePathname } from "@/lib/i18n/navigation"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"
import { useCompareStore } from "@/stores/shell"
import { useShellUi } from "@/stores/shell-ui"

import { ConsentSlot, DemoPill, useDockMeasure, useLazyPart } from "./dock-parts"

const trayLoader = createLoader("dock", () => import("./compare-tray").then((module) => module.CompareTray as ComponentType))

function CompareTraySlot() {
  // The tray says "compare these", which is what /compare is: there it would only sit over the table it opened.
  const onComparePage = usePathname() === "/compare"
  const hasTours = useCompareStore((state) => state.ids.length > 0) && !onComparePage
  const part = useLazyPart(trayLoader, hasTours)
  if (!part || onComparePage) return null
  return (
    <LazyIntl messages={part.messages}>
      <part.Component />
    </LazyIntl>
  )
}

const RING = 2 * Math.PI * 21

/** Appears after two screens (§7.6). The ring is the page's progress, written straight to the DOM, so no scroll frame re-renders it. */
function BackToTop() {
  const t = useTranslations("shell.dock")
  const button = useRef<HTMLButtonElement>(null)
  const ring = useRef<SVGCircleElement>(null)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      const y = window.scrollY
      button.current?.toggleAttribute("data-visible", y > window.innerHeight * 2)
      ring.current?.setAttribute("stroke-dashoffset", String(RING * (1 - (max > 0 ? Math.min(1, y / max) : 0))))
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule, { passive: true })
    update()
    return () => {
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      cancelAnimationFrame(frame)
    }
  }, [])
  return (
    <button
      ref={button}
      type="button"
      aria-label={t("backToTop")}
      className="dock-button back-to-top bg-card text-foreground"
      onClick={() => {
        scrollToTop()
        document.getElementById("main-content")?.focus({ preventScroll: true })
      }}
    >
      <svg viewBox="0 0 48 48" aria-hidden="true" className="absolute inset-0 size-full -rotate-90 text-primary-text">
        <circle ref={ring} cx="24" cy="24" r="21" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray={RING} strokeDashoffset={RING} />
      </svg>
      <ArrowUp aria-hidden="true" className="size-5" />
    </button>
  )
}

function ConciergeButton() {
  const t = useTranslations("shell.dock")
  const locale = useLocale() as Locale
  const open = useShellUi((state) => Boolean(state.panels.concierge))
  return (
    <button
      type="button"
      aria-label={t("concierge")}
      aria-haspopup="dialog"
      aria-expanded={open}
      data-concierge-trigger=""
      className="dock-button bg-primary text-primary-foreground hover:bg-[color-mix(in_oklab,var(--primary),var(--foreground)_14%)]"
      onPointerEnter={() => preloadPanel("concierge", locale)}
      onFocus={() => preloadPanel("concierge", locale)}
      onClick={() => void openPanel("concierge", locale)}
    >
      <Sparkles aria-hidden="true" className="size-5" />
    </button>
  )
}

const TABS = [
  { id: "explore", href: "/", Icon: Compass, match: (path: string) => !path.startsWith("/account") },
  { id: "trips", href: "/account/trips", Icon: Luggage, match: (path: string) => path.startsWith("/account/trips") },
  { id: "wishlist", href: "/account/wishlist", Icon: Heart, match: (path: string) => path.startsWith("/account/wishlist") },
  { id: "messages", href: "/account/messages", Icon: MessageCircle, match: (path: string) => path.startsWith("/account/messages") },
  { id: "account", href: "/account", Icon: UserRound, match: (path: string) => path === "/account" || path.startsWith("/account/settings") },
] as const

/** For signed-in visitors on a phone (§7.1). The boot script's `data-role` shows it, so it's there from the first paint or not at all. */
function BottomTabs() {
  const t = useTranslations("shell.tabs")
  const pathname = usePathname()
  return (
    <nav aria-label={t("label")} className="when-member glass border-x-0 border-b-0 pb-[env(safe-area-inset-bottom)] shadow-none! md:hidden!">
      <ul className="grid grid-cols-5">
        {TABS.map(({ id, href, Icon, match }) => {
          const current = match(pathname)
          return (
            <li key={id}>
              <IntentLink href={href} aria-current={current ? "page" : undefined} className={cn("flex h-16 flex-col items-center justify-center gap-1 text-[0.6875rem] font-medium transition-colors duration-150", current ? "text-primary-text" : "text-muted-foreground")}>
                <Icon aria-hidden="true" className="size-5" />
                {t(id)}
              </IntentLink>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/**
 * Everything that floats (`.dock` in shell.css): each thing has its place in one layout, so they can't land on each other at any width. It
 * measures itself, into `--dock-lift` for the corner buttons and `--dock-h` for the footer and the toasts: with all of it showing, the
 * footer's last link still scrolls clear.
 */
export function Dock() {
  const dock = useRef<HTMLDivElement>(null)
  const column = useRef<HTMLDivElement>(null)
  const corners = useRef<HTMLDivElement>(null)
  useDockMeasure(dock, column, corners)
  return (
    <div ref={dock} data-dock="" className="dock">
      <div ref={column} className="dock-column">
        <div className="dock-consent">
          <ConsentSlot />
        </div>
        <div className="dock-tray">
          <CompareTraySlot />
        </div>
        {/* A page's own bar (the tour page's booking bar), portalled in: it stacks here and lands on nothing. */}
        <div id="dock-page-bar" className="dock-bar empty:hidden" />
        <div className="dock-tabs">
          <BottomTabs />
        </div>
      </div>
      <div ref={corners} className="dock-corners">
        {siteConfig.demoMode ? <DemoPill /> : null}
        <div className="dock-end">
          <BackToTop />
          <ConciergeButton />
        </div>
      </div>
    </div>
  )
}
