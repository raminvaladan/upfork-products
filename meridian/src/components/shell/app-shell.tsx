"use client"

import * as React from "react"

import { CurrencyProvider } from "@/components/kit/currency-context"
import { AppFooter, ScrollToTop } from "@/components/shell/app-footer"
import { AppHeader } from "@/components/shell/app-header"
import { AppSidebar } from "@/components/shell/app-sidebar"
import { AssistantSheet } from "@/components/shell/assistant-sheet"
import { CommandMenu } from "@/components/shell/command-menu"
import { ShellProvider } from "@/components/shell/shell-provider"
import { ShellScroller } from "@/components/shell/shell-scroll"
import { ChangelogDialog, ShortcutsDialog } from "@/components/shell/shortcuts-dialog"
import { ThemeCustomizer } from "@/components/shell/theme-customizer"
import { useThemeCustomizer } from "@/components/theme/theme-customizer-provider"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { useMediaQuery } from "@/hooks/use-mobile"
import { useWorkspace } from "@/hooks/use-workspace"

/**
 * Transitions switch on one frame after hydration (globals.css keys off data-motion), so the sidebar settling into
 * the rail at tablet widths — which the server can't see — doesn't animate on load.
 */
function useMotionReady() {
  const [ready, setReady] = React.useState(false)
  React.useEffect(() => {
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setReady(true))
    })
    return () => cancelAnimationFrame(frame)
  }, [])
  return ready
}

/**
 * Sidebar state (§7.5): expanded or icon rail as the customizer says (⌘B flips the saved choice) from 1280px; a rail
 * that ⌘B pins open for the visit at 1024–1279px; an off-canvas sheet below 1024px (the SidebarProvider's own).
 */
function useSidebarOpen() {
  const { appearance, setAppearance } = useThemeCustomizer()
  const tablet = useMediaQuery("(min-width: 1024px) and (max-width: 1279.98px)")
  const [pinned, setPinned] = React.useState(false)
  const open = tablet ? pinned : appearance.sidebar === "expanded"
  const onOpenChange = React.useCallback(
    (next: boolean) => {
      if (tablet) setPinned(next)
      else setAppearance("sidebar", next ? "expanded" : "rail")
    },
    [tablet, setAppearance],
  )
  return { open, onOpenChange }
}

function WorkspaceCurrency({ children }: { children: React.ReactNode }) {
  const { currency } = useWorkspace()
  return <CurrencyProvider currency={currency}>{children}</CurrencyProvider>
}

/**
 * The inset shell (§10): the body is the sidebar colour, the sidebar sits on it, and every page lives in a rounded
 * panel that scrolls on its own, under a sticky header and above the footer.
 */
export function AppShell({ navCollapsed, children }: { navCollapsed: string[]; children: React.ReactNode }) {
  const { open, onOpenChange } = useSidebarOpen()
  const motionReady = useMotionReady()

  return (
    <ShellProvider>
      <WorkspaceCurrency>
        <SidebarProvider
          open={open}
          onOpenChange={onOpenChange}
          data-motion={motionReady ? "ready" : undefined}
          className="h-svh min-h-0 overflow-hidden"
        >
          <a
            href="#main"
            className="sr-only z-50 rounded-md bg-card px-3 py-2 text-body-strong shadow-md focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
          >
            Skip to content
          </a>
          <AppSidebar initialCollapsed={navCollapsed} />
          <SidebarInset className="min-w-0 overflow-hidden">
            <ShellScroller outside={<ScrollToTop />}>
              <AppHeader />
              <main id="main" tabIndex={-1} className="flex-1 px-4 py-6 outline-none lg:px-6">
                <div className="mx-auto w-full max-w-content">{children}</div>
              </main>
              <AppFooter />
            </ShellScroller>
          </SidebarInset>
          <CommandMenu />
          <ThemeCustomizer />
          <AssistantSheet />
          <ShortcutsDialog />
          <ChangelogDialog />
        </SidebarProvider>
      </WorkspaceCurrency>
    </ShellProvider>
  )
}
