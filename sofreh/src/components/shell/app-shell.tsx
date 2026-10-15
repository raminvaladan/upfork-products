"use client";

import { useTranslations } from "next-intl";
import { useEffect, type ReactNode } from "react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useHistory } from "@/store/hooks";
import { useUi } from "@/store/ui";
import { ActivityDrawer } from "./activity-drawer";
import { CommandPalette } from "./command-palette";
import { Customizer } from "./customizer";
import { DemoPanel } from "./demo-panel";
import { useOverlays } from "./demo-panel-store";
import { Footer } from "./footer";
import { NotificationToaster } from "./notification-toaster";
import { GlobalShortcuts, ShortcutsDialog } from "./shortcuts";
import { SidebarContent } from "./sidebar";
import { Topbar } from "./topbar";

export function AppShell({ children }: { children: ReactNode }) {
  const t = useTranslations("shell");
  const { sidebarCollapsed, sidebarStyle, width } = useUi();
  const pathname = usePathname();
  const mobileNav = useOverlays((s) => s.mobileNav);
  const setOverlay = useOverlays((s) => s.set);
  // The back office needs the 120-day history (dashboards, reports, order history); start building it now.
  useHistory(true);
  useEffect(() => setOverlay({ mobileNav: false }), [pathname, setOverlay]);

  const inset = sidebarStyle === "inset";
  return (
    <div className="flex min-h-svh">
      <a href="#content" className="sr-only z-[100] rounded-md bg-foreground px-3 py-2 text-background focus:not-sr-only focus:fixed focus:start-3 focus:top-3">
        {t("skipToContent")}
      </a>
      <aside
        className={cn(
          "sidebar-surface sticky top-0 hidden h-svh shrink-0 bg-sidebar text-sidebar-foreground transition-[width] duration-300 ease-[var(--ease-soft)] lg:block",
          sidebarCollapsed ? "w-[72px]" : "w-[264px]",
          inset && "top-3 my-3 ms-3 h-[calc(100svh-1.5rem)] overflow-hidden rounded-2xl shadow-lg",
          sidebarStyle === "light" && "border-e",
        )}
        data-print-hide
      >
        <SidebarContent collapsed={sidebarCollapsed} />
      </aside>
      <Sheet open={mobileNav} onOpenChange={(o) => setOverlay({ mobileNav: o })}>
        <SheetContent side="left" showCloseButton={false} className="sidebar-surface w-[288px] border-0 bg-sidebar p-0 text-sidebar-foreground">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <SheetDescription className="sr-only">Navigation</SheetDescription>
          <SidebarContent collapsed={false} onNavigate={() => setOverlay({ mobileNav: false })} />
        </SheetContent>
      </Sheet>
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main id="content" tabIndex={-1} className={cn("w-full flex-1 px-4 py-6 outline-none md:px-6", width === "boxed" && "mx-auto max-w-[1440px]")}>
          <div key={pathname} className="animate-rise">
            {children}
          </div>
        </main>
        <Footer />
      </div>
      <CommandPalette />
      <Customizer />
      <ActivityDrawer />
      <ShortcutsDialog />
      <GlobalShortcuts />
      <DemoPanel />
      <NotificationToaster />
    </div>
  );
}
