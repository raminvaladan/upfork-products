"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { SlashButton } from "@/components/marketly/ui/SlashButton";
import { header as copy } from "@/lib/marketly/data/copy";
import { nav } from "@/lib/marketly/data/nav";
import { HeaderBackdrop } from "./HeaderBackdrop";
import { LangMenu } from "./LangMenu";
import { Logo } from "./Logo";
import { MegaMenu } from "./MegaMenu";
import { MobileDrawer } from "./MobileDrawer";
import { SearchDialog, type SearchData } from "./SearchDialog";
import { SearchTrigger } from "./SearchTrigger";
import { UserMenu } from "./UserMenu";

const HEADER_HEIGHT = 64;

/** Over dark surfaces the header is transparent with white text; once the white sheet reaches it, it turns white. */
type Mode = "dark" | "light";

function subscribe(listener: () => void) {
  // Scroll and resize already arrive once per frame; reading the sheet's position right away keeps the switch
  // on the same frame as the scroll instead of one behind it.
  window.addEventListener("scroll", listener, { passive: true });
  window.addEventListener("resize", listener);
  return () => {
    window.removeEventListener("scroll", listener);
    window.removeEventListener("resize", listener);
  };
}

function readMode(): Mode {
  const sheet = document.querySelector("[data-sheet]");
  if (!sheet) return "dark";
  return sheet.getBoundingClientRect().top <= HEADER_HEIGHT ? "light" : "dark";
}

/**
 * The 64px sticky header: transparent with white text over the hero and the dark bands, readable thanks to the
 * gradient backdrop behind it; white with dark text once the page's sheet has scrolled under it. From the lg
 * breakpoint: logo, search pill, mega menus, language, account and the CTA; below it: hamburger, mark, search
 * icon and the CTA.
 */
export function Header({ searchData }: { searchData: SearchData }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const pathname = usePathname();
  const getSnapshot = useCallback(() => readMode(), []);
  const mode = useSyncExternalStore(subscribe, getSnapshot, () => "dark" as Mode);
  // A route change moves the sheet without a scroll event: re-read on the next frame.
  const [, bump] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => bump((n) => n + 1));
    return () => cancelAnimationFrame(id);
  }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    // The negative bottom margin pulls the page up under the header, so the header floats over the hero and the
    // dark bands instead of sitting on a strip of page background.
    <header data-mode={mode} className="site-header sticky top-0 z-[101] -mb-16 h-16 text-(--hdr-fg)">
      <HeaderBackdrop />
      <div className="page-gutter flex h-16 items-center">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label={copy.menu}
          aria-expanded={drawerOpen}
          className="hdr-focus -ms-2 me-2 inline-flex size-10 items-center justify-center rounded-full transition-colors hover:bg-(--hdr-hover) lg:hidden"
        >
          <Menu aria-hidden className="size-6" strokeWidth={1.75} />
        </button>
        <Logo wordmarkFromXl className="hdr-focus rounded-badge" />
        <SearchTrigger onOpen={() => setSearchOpen(true)} className="ms-auto lg:ms-6 xl:ms-[120px]" />
        <nav aria-label="Main" className="ms-2 hidden items-center lg:flex">
          {nav.map((item) => (
            <MegaMenu key={item.label} item={item} />
          ))}
        </nav>
        <div className="ms-1 flex items-center gap-1 lg:ms-auto">
          <LangMenu className="hidden lg:inline-flex" />
          <UserMenu className="hidden lg:inline-flex" />
          <SlashButton size="sm" variant="gradient" href={copy.ctaHref} className="hdr-focus ms-1">
            {copy.cta}
          </SlashButton>
        </div>
      </div>
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} data={searchData} />
      <MobileDrawer open={drawerOpen} onOpenChange={setDrawerOpen} />
    </header>
  );
}
