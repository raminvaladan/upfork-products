"use client";

import { Menu, PanelLeft, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useUi } from "@/store/ui";
import { ActivityButton } from "./activity-drawer";
import { Breadcrumbs } from "./breadcrumbs";
import { SearchTrigger } from "./command-palette";
import { CustomizerButton } from "./customizer";
import { useOverlays } from "./demo-panel-store";
import { LivePill } from "./live-pill";
import { NotificationBell } from "./notification-center";
import { LanguageSwitch, QuickCreate, ThemeToggle, UserMenu } from "./topbar-actions";

export function Topbar() {
  const t = useTranslations("shell");
  const { sidebarCollapsed, set } = useUi();
  const setOverlay = useOverlays((s) => s.set);
  return (
    <header
      className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-3 border-b bg-background/80 px-3 backdrop-blur-xl backdrop-saturate-150 md:px-5"
      data-print-hide
    >
      <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t("openMenu")} onClick={() => setOverlay({ mobileNav: true })}>
        <Menu className="size-5" />
      </Button>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon" className="hidden lg:inline-flex" aria-label={t("toggleSidebar")} onClick={() => set({ sidebarCollapsed: !sidebarCollapsed })}>
            <PanelLeft className="size-[18px] rtl:-scale-x-100" />
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          {t("toggleSidebar")} <span className="opacity-60">⌘\</span>
        </TooltipContent>
      </Tooltip>
      <div className="min-w-0 flex-1 lg:flex-none lg:basis-56 xl:basis-72">
        <Breadcrumbs />
      </div>
      <div className="hidden flex-1 justify-center md:flex">
        <SearchTrigger className="max-w-md" />
      </div>
      <div className="ms-auto flex items-center gap-1 md:ms-0">
        <Button variant="ghost" size="icon" className="md:hidden" aria-label={t("searchPlaceholder")} onClick={() => setOverlay({ palette: true })}>
          <Search className="size-[18px]" />
        </Button>
        <div className="hidden sm:block">
          <LivePill />
        </div>
        <div className="hidden sm:block">
          <QuickCreate />
        </div>
        <NotificationBell />
        <div className="hidden lg:flex">
          <ActivityButton />
        </div>
        <LanguageSwitch className="mx-1 hidden md:flex" />
        <div className="hidden md:flex">
          <ThemeToggle />
          <CustomizerButton />
        </div>
        <div className="ms-1">
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
