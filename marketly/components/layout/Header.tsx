"use client";

import { useEffect, useState } from "react";
import { Menu } from "lucide-react";
import { SlashButton } from "@/components/ui/SlashButton";
import { header as copy } from "@/data/copy";
import { nav } from "@/data/nav";
import { HeaderBackdrop } from "./HeaderBackdrop";
import { LangMenu } from "./LangMenu";
import { Logo } from "./Logo";
import { MegaMenu } from "./MegaMenu";
import { MobileDrawer } from "./MobileDrawer";
import { SearchDialog, type SearchData } from "./SearchDialog";
import { SearchTrigger } from "./SearchTrigger";
import { UserMenu } from "./UserMenu";

/**
 * The 64px sticky header: always transparent with white text, readable thanks to the gradient backdrop behind it.
 * From the lg breakpoint: logo, search pill, mega menus, language, account and the CTA; below it: hamburger, mark,
 * search icon and the CTA.
 */
export function Header({ searchData }: { searchData: SearchData }) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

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
    <header className="sticky top-0 z-[101] h-16 text-white">
      <HeaderBackdrop />
      <div className="page-gutter flex h-16 items-center">
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-label={copy.menu}
          aria-expanded={drawerOpen}
          className="-ms-2 me-2 inline-flex size-10 items-center justify-center rounded-full transition-colors hover:bg-nav-hover focus-ring-light lg:hidden"
        >
          <Menu aria-hidden className="size-6" strokeWidth={1.75} />
        </button>
        <Logo wordmarkFromXl className="focus-ring-light rounded-xs" />
        <SearchTrigger onOpen={() => setSearchOpen(true)} className="ms-auto lg:ms-6 xl:ms-[120px]" />
        <nav aria-label="Main" className="ms-2 hidden items-center lg:flex">
          {nav.map((item) => (
            <MegaMenu key={item.label} item={item} />
          ))}
        </nav>
        <div className="ms-1 flex items-center gap-1 lg:ms-auto">
          <LangMenu className="hidden lg:inline-flex" />
          <UserMenu className="hidden lg:inline-flex" />
          <SlashButton size="sm" variant="gradient" href={copy.ctaHref} onDark className="ms-1">
            {copy.cta}
          </SlashButton>
        </div>
      </div>
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} data={searchData} />
      <MobileDrawer open={drawerOpen} onOpenChange={setDrawerOpen} />
    </header>
  );
}
