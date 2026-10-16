"use client"

import * as React from "react"
import dynamic from "next/dynamic"
import { useRouter } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { dirOf, type Locale } from "@/config/locales"
import { useAppearance, useAppearanceStore } from "@/hooks/use-appearance"
import { useWorkspace, ws } from "@/lib/chat/store"
import { ui, useUi } from "@/lib/ui"
import { cn } from "@/lib/utils"
import { BuyNow } from "./buy-now"
import { ConfirmDialog } from "./confirm-dialog"
import { AppSidebar } from "./sidebar"
import { SidebarRail } from "./sidebar-rail"

// Dialogs load on first use (code-split).
const Dialogs = dynamic(() => import("@/components/dialogs/dialogs").then((m) => m.Dialogs), { ssr: false })

const mq = (q: string) => typeof window !== "undefined" && window.matchMedia(q).matches

/** The sidebar button: lg+ switches expanded ↔ icons (or opens the sheet in Full mode), md opens the sheet. */
export function toggleSidebar() {
  const mode = useAppearanceStore.getState().appearance.sidebarMode
  if (mq("(min-width: 1024px)") && mode !== "full") useAppearanceStore.getState().set({ sidebarMode: mode === "default" ? "icon" : "default" })
  else ui.set({ mobileNav: !useUi.getState().mobileNav })
}

function useGlobalShortcuts() {
  const router = useRouter()
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey
      if (!mod) return
      const k = e.key.toLowerCase()
      if (k === "k" && !e.shiftKey) {
        e.preventDefault()
        ui.open(useUi.getState().dialog?.type === "search" ? null : { type: "search" })
      } else if (k === "o" && e.shiftKey) {
        e.preventDefault()
        router.push("/")
        window.dispatchEvent(new CustomEvent("wisp:focus-composer"))
      } else if (k === "b" && !e.shiftKey) {
        e.preventDefault()
        toggleSidebar()
      } else if (k === "t" && e.shiftKey) {
        e.preventDefault()
        ws.set((s) => ({ temporary: !s.temporary }))
        router.push("/")
      } else if (k === "/") {
        e.preventDefault()
        ui.open({ type: "shortcuts" })
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [router])
}

/**
 * The frame of every page: a floating (or inset) sidebar, its icon rail, a sheet on phones, and the main card the
 * page renders into. Which pieces show is decided by CSS from the Theme Customizer's settings, so the server's
 * first paint is already right.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const t = useTranslations("shell")
  const a = useAppearance()
  const locale = useLocale() as Locale
  const mobileNav = useUi((s) => s.mobileNav)
  const temporary = useWorkspace((s) => s.temporary)
  const dialogOpened = useUi((s) => s.dialog !== null)
  const [dialogsWanted, setDialogsWanted] = React.useState(false)
  if (dialogOpened && !dialogsWanted) setDialogsWanted(true)
  // Fetch the dialogs' code once the page is idle, so the first one opens without waiting for it.
  React.useEffect(() => {
    if (!("requestIdleCallback" in window)) return
    const id = requestIdleCallback(() => void import("@/components/dialogs/dialogs"), { timeout: 4000 })
    return () => cancelIdleCallback(id)
  }, [])
  useGlobalShortcuts()

  const floating = a.sidebarVariant === "floating"
  const expanded = a.sidebarMode === "default" ? "hidden lg:flex" : "hidden"
  const rail = a.sidebarMode === "icon" ? "hidden md:flex" : "hidden md:flex lg:hidden"
  const surface = floating ? "rounded-2xl border border-sidebar-border bg-sidebar/80 shadow-surface" : "border-e border-sidebar-border bg-sidebar"

  return (
    <div className={cn("flex h-dvh overflow-hidden bg-background", floating && "md:gap-2 md:p-2")}>
      <a href="#main" className="sr-only z-50 rounded-md bg-primary px-3 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:start-3 focus:top-3">
        {t("skip")}
      </a>
      <aside aria-label={t("projects")} className={cn("w-[272px] shrink-0 flex-col", surface, expanded)}>
        <AppSidebar />
      </aside>
      <aside aria-label={t("history")} className={cn("w-16 shrink-0 flex-col", surface, rail)}>
        <SidebarRail />
      </aside>
      <div className={cn("flex min-w-0 flex-1", !floating && "md:p-2")}>
        <main
          id="main"
          data-temporary={temporary || undefined}
          className={cn(
            "relative flex min-w-0 flex-1 flex-col overflow-hidden bg-card md:rounded-2xl md:border md:shadow-surface",
            temporary && "md:border-2 md:border-dashed md:border-ring"
          )}
        >
          {children}
        </main>
      </div>

      <Sheet open={mobileNav} onOpenChange={(o) => ui.set({ mobileNav: o })}>
        <SheetContent side={dirOf(locale) === "rtl" ? "right" : "left"} className="w-[292px] max-w-[85vw] gap-0 border-sidebar-border bg-sidebar p-0 [&>button.absolute]:hidden">
          <SheetTitle className="sr-only">{t("projects")}</SheetTitle>
          <SheetDescription className="sr-only">{t("history")}</SheetDescription>
          <AppSidebar onNavigate={() => ui.set({ mobileNav: false })} />
        </SheetContent>
      </Sheet>

      <BuyNow />
      <ConfirmDialog />
      {dialogsWanted && <Dialogs />}
    </div>
  )
}
