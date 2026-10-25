"use client"

import { usePathname } from "next/navigation"
import { useEffect } from "react"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { Sidebar } from "./sidebar"
import { Header } from "./header"
import { CommandPalette } from "./command-palette"
import { GlobalShortcuts, ShortcutsDialog } from "./shortcuts"
import { Customizer } from "./customizer"
import { LiveFeed } from "./live-feed"
import { useShell } from "@/lib/shell-store"
import { useUi } from "@/lib/ui-store"
import { useData } from "@/lib/data/store"
import { cn } from "@/lib/utils"

export function AppShell({ children }: { children: React.ReactNode }) {
  const mobileNav = useShell((s) => s.mobileNav)
  const setMobileNav = useShell((s) => s.setMobileNav)
  const dir = useUi((s) => s.dir)
  const layout = useUi((s) => s.layout)
  const boot = useData((s) => s.boot)
  const pathname = usePathname()
  useEffect(() => boot(), [boot])
  useEffect(() => setMobileNav(false), [pathname, setMobileNav])
  const fullBleed = pathname.startsWith("/live-map") || pathname.startsWith("/dispatch")
  return (
    <div className="flex h-dvh overflow-hidden">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-signal focus:px-3 focus:py-2 focus:text-on-signal">
        Skip to content
      </a>
      <aside className="hidden shrink-0 border-e lg:block">
        <Sidebar />
      </aside>
      <Sheet open={mobileNav} onOpenChange={setMobileNav}>
        <SheetContent side={dir === "rtl" ? "right" : "left"} className="w-[272px] p-0 [&>button]:hidden">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <Sidebar forceExpanded onNavigate={() => setMobileNav(false)} />
        </SheetContent>
      </Sheet>
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <main id="main" tabIndex={-1} className={cn("relative min-h-0 flex-1 outline-none", fullBleed ? "overflow-hidden" : "overflow-y-auto overflow-x-hidden")}>
          <div className={cn(!fullBleed && layout === "centered" && "mx-auto max-w-[1440px]", fullBleed && "h-full")}>{children}</div>
        </main>
      </div>
      <CommandPalette />
      <ShortcutsDialog />
      <Customizer />
      <GlobalShortcuts />
      <LiveFeed />
    </div>
  )
}
