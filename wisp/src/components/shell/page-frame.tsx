"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
import { MenuIcon, PanelLeftIcon } from "lucide-react"
import { useWorkspace } from "@/lib/chat/store"
import { ui } from "@/lib/ui"
import { cn } from "@/lib/utils"
import { toggleSidebar } from "./app-shell"
import { HeaderButton } from "./header-button"
import { LanguageMenu } from "./language-menu"
import { ThemeCustomizer } from "./theme-customizer"

export function SidebarToggle() {
  const t = useTranslations("shell")
  return (
    <>
      <HeaderButton label={t("openMenu")} className="md:hidden" onClick={() => ui.set({ mobileNav: true })}>
        <MenuIcon />
      </HeaderButton>
      <HeaderButton label={`${t("toggleSidebar")} (⌘B)`} className="hidden md:inline-flex" onClick={toggleSidebar}>
        <PanelLeftIcon className="rtl:-scale-x-100" />
      </HeaderButton>
    </>
  )
}

export function TemporaryBadge() {
  const t = useTranslations("shell")
  const temporary = useWorkspace((s) => s.temporary)
  if (!temporary) return null
  return <span className="inline-flex h-6 items-center rounded-full border border-dashed border-ring px-2.5 text-xs font-medium text-accent-foreground">{t("temporaryChat")}</span>
}

/**
 * A page inside the main card: a sticky, translucent header (blurred and edged once the page scrolls) over the
 * page's own scroll area. `scrollRef` lets the conversation drive its virtual list from the same element.
 */
export function PageFrame({
  start,
  end,
  children,
  scrollRef,
  className,
  bare,
}: {
  start?: React.ReactNode
  end?: React.ReactNode
  children: React.ReactNode
  scrollRef?: React.RefObject<HTMLDivElement | null>
  className?: string
  /** Children manage their own scrolling (the conversation). */
  bare?: boolean
}) {
  const own = React.useRef<HTMLDivElement>(null)
  const ref = scrollRef ?? own
  const [scrolled, setScrolled] = React.useState(false)
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const on = () => setScrolled(el.scrollTop > 4)
    on()
    el.addEventListener("scroll", on, { passive: true })
    return () => el.removeEventListener("scroll", on)
  }, [ref])
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <header
        data-scrolled={scrolled || undefined}
        className="absolute inset-x-0 top-0 z-30 flex h-14 items-center gap-1.5 border-b border-transparent px-2 transition-[background-color,border-color,backdrop-filter] duration-200 data-scrolled:border-border/70 data-scrolled:bg-card/75 data-scrolled:backdrop-blur-md sm:px-3"
      >
        <SidebarToggle />
        <div className="flex min-w-0 flex-1 items-center gap-2">{start}</div>
        <div className="flex shrink-0 items-center gap-0.5">
          {end}
          <LanguageMenu />
          <ThemeCustomizer />
        </div>
      </header>
      {bare ? (
        children
      ) : (
        <div ref={ref} className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain pt-14 [scrollbar-width:thin]", className)}>
          {children}
        </div>
      )}
    </div>
  )
}
