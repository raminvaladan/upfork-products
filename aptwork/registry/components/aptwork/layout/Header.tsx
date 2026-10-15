"use client";

import { ChevronDown, Menu, X } from "lucide-react";
import { useEffect, useRef, useState, type FocusEvent } from "react";
import { useLenis } from "lenis/react";
import { Logo } from "@/components/aptwork/brand/Logo";
import { Button } from "@/components/aptwork/ui/Button";
import { Collapse } from "@/components/aptwork/ui/Collapse";
import { RollButton } from "@/components/aptwork/ui/RollButton";
import { getIcon } from "@/components/aptwork/ui/icons";
import { announcement, brand, headerActions, menu, type MenuItem } from "@/lib/aptwork/data/site";
import { cn } from "@/lib/aptwork/cn";
import { gsap } from "@/lib/aptwork/gsap";
import { useDesktop } from "@/lib/aptwork/hooks";

/**
 * Floating glass navigation. The announcement bar folds away once the page leaves the top, the bar
 * slides out while reading down and comes back on the way up, and stays put while a menu is open.
 */
export function Header() {
  const barRef = useRef<HTMLDivElement>(null);
  const [atTop, setAtTop] = useState(true);
  const [openId, setOpenId] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const desktop = useDesktop();
  const lenis = useLenis();
  // the drawer only exists below 1024px
  const menuOpen = drawer && !desktop;
  const setMenuOpen = setDrawer;

  // fold the announcement, hide on the way down, show on the way up (30px hysteresis)
  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let anchor = window.scrollY;
    let hidden = false;
    const set = (hide: boolean) => {
      if (hide === hidden) return;
      hidden = hide;
      gsap.to(bar, { yPercent: hide ? -140 : 0, duration: reduced ? 0 : 0.5, ease: "power3.out" });
    };
    const onScroll = () => {
      const y = window.scrollY;
      setAtTop(y < 8);
      if (menuOpen || openId) return set(false);
      if (y < 80) {
        anchor = y;
        return set(false);
      }
      if (!hidden && y - anchor > 30) {
        set(true);
        anchor = y;
      } else if (hidden && anchor - y > 30) {
        set(false);
        anchor = y;
      } else if ((!hidden && y < anchor) || (hidden && y > anchor)) {
        anchor = y;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [menuOpen, openId]);

  // lock scrolling while the drawer is open (and only undo a lock this header made)
  const locked = useRef(false);
  useEffect(() => {
    if (!lenis) return;
    if (menuOpen && !locked.current) {
      locked.current = true;
      lenis.stop();
    } else if (!menuOpen && locked.current) {
      locked.current = false;
      lenis.start();
    }
  }, [menuOpen, lenis]);

  // a click outside the header closes any dropdown
  useEffect(() => {
    if (!openId) return;
    const onDown = (e: PointerEvent) => {
      if (!barRef.current?.contains(e.target as Node)) setOpenId(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpenId(null);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [openId]);

  return (
    <header
      id="site-header"
      className="js-reveal pointer-events-none fixed inset-x-0 top-0 z-[1000] flex flex-col items-center px-2 md:px-6 lg:px-[calc(4vw-16px)]"
    >
      <div ref={barRef} className="pointer-events-auto flex w-full flex-col items-center">
        <Collapse open={atTop && !menuOpen} className="w-full">
          <div className="card card--announce w-full rounded-b-2xl">
            <div className="flex items-center justify-center gap-4 px-4 py-2.5 text-[13px] text-white md:text-ap-sm lg:text-md">
              <span className="text-balance max-sm:text-center">{announcement.text}</span>
              <Button href={announcement.href} variant="secondary" size="sm" arrow className="max-sm:hidden">
                {announcement.cta}
              </Button>
            </div>
          </div>
        </Collapse>

        <div className="navbar-glass relative mt-2 flex w-full flex-col rounded-2xl md:mt-3 lg:mt-2">
          <nav aria-label="Global navigation" className="flex min-h-[58px] w-full items-center justify-between gap-x-2 px-3 md:px-4">
            <span className="flex flex-1 justify-start">
              <Logo />
            </span>

            <ul role="menubar" className="hidden shrink-0 items-center justify-center lg:flex">
              {menu.map((item) => (
                <DesktopItem key={item.id} item={item} open={openId === item.id} setOpenId={setOpenId} />
              ))}
            </ul>

            <div className="flex flex-1 items-center justify-end gap-2">
              <a
                href={brand.github.href}
                className="flex min-h-8 items-center gap-1.5 rounded-full border border-white/15 bg-white/10 pr-3 pl-2 text-ap-sm text-white transition-colors hover:bg-white/15 max-md:hidden lg:max-xl:hidden"
                aria-label={`Star ${brand.name} on GitHub`}
              >
                <img src="/icons/github.svg" width={18} height={18} alt="" />
                {brand.github.stars.toLocaleString("en-US")}
              </a>
              <a href="#" className="px-3 text-ap-sm whitespace-nowrap text-white/80 transition-colors hover:text-white max-sm:hidden">
                {headerActions.signIn}
              </a>
              <RollButton href="#pricing" size="sm">
                {headerActions.start}
              </RollButton>
              <button
                type="button"
                className="flex size-9 items-center justify-center rounded-xl text-white transition-colors hover:bg-white/10 lg:hidden"
                aria-label={menuOpen ? "Close main navigation" : "Open main navigation"}
                aria-expanded={menuOpen}
                aria-controls="mobile-menu"
                onClick={() => setMenuOpen((v) => !v)}
              >
                {menuOpen ? <X size={22} /> : <Menu size={22} />}
              </button>
            </div>
          </nav>

          {!desktop && (
            <Collapse open={menuOpen} id="mobile-menu" ease="power2.out">
              <MobileMenu onNavigate={() => setMenuOpen(false)} />
            </Collapse>
          )}
        </div>
      </div>
    </header>
  );
}

function DesktopItem({
  item,
  open,
  setOpenId,
}: {
  item: MenuItem;
  open: boolean;
  setOpenId: (id: string | null) => void;
}) {
  const hasMenu = !!item.links?.length;
  const onBlur = (e: FocusEvent<HTMLLIElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node)) setOpenId(null);
  };
  return (
    <li
      role="none"
      className="relative"
      onMouseEnter={() => hasMenu && setOpenId(item.id)}
      onMouseLeave={() => hasMenu && setOpenId(null)}
      onFocus={() => hasMenu && setOpenId(item.id)}
      onBlur={onBlur}
    >
      <a
        role="menuitem"
        href={item.href ?? "#"}
        aria-haspopup={hasMenu || undefined}
        aria-expanded={hasMenu ? open : undefined}
        aria-controls={hasMenu ? `submenu-${item.id}` : undefined}
        onClick={(e) => {
          if (hasMenu) {
            e.preventDefault();
            setOpenId(open ? null : item.id);
          }
        }}
        className={cn(
          "relative z-10 flex min-h-[58px] items-center gap-1 px-2.5 text-nav whitespace-nowrap text-white transition-opacity duration-300 xl:px-3",
          open ? "opacity-100" : "opacity-70 hover:opacity-100",
        )}
      >
        {item.label}
        {hasMenu && <ChevronDown size={15} className={cn("transition-transform duration-300", open && "rotate-180")} />}
      </a>
      {hasMenu && (
        <ul
          id={`submenu-${item.id}`}
          role="menu"
          aria-label={item.label}
          data-open={open}
          className={cn(
            "submenu group/menu absolute top-full left-1/2 mt-2 -translate-x-1/2 rounded-2xl bg-night/40 p-2 backdrop-blur-3xl",
            "grid gap-x-3 gap-y-1 transition-[opacity,translate,visibility] duration-300 ease-out",
            item.layout === "columns" ? "min-w-[530px] grid-cols-2" : "w-[360px] grid-cols-1",
            open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-2 opacity-0",
          )}
        >
          {item.links!.map((link) => {
            const Icon = getIcon(link.icon);
            return (
              <li
                key={link.label}
                role="none"
                className="transition-opacity duration-300 group-hover/menu:opacity-70 hover:!opacity-100"
              >
                <a
                  role="menuitem"
                  href={link.href}
                  tabIndex={open ? 0 : -1}
                  className="submenu-item relative flex gap-3 rounded-xl p-3 text-nav"
                >
                  <span className="flex size-6 shrink-0 items-center justify-center">
                    <Icon size={19} className="text-white" strokeWidth={1.6} />
                  </span>
                  <span className="flex min-h-5 flex-col justify-center gap-1 leading-tight text-white">
                    {link.label}
                    {link.description && <span className="text-ap-sm leading-snug text-white/65">{link.description}</span>}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      )}
    </li>
  );
}

function MobileMenu({ onNavigate }: { onNavigate: () => void }) {
  const [openId, setOpenId] = useState<string | null>(null);
  return (
    <nav className="max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain" aria-label="Mobile navigation" data-lenis-prevent>
      <ul className="flex flex-col pt-2 pb-4">
        {menu.map((item) => {
          const open = openId === item.id;
          if (!item.links?.length) {
            return (
              <li key={item.id}>
                <a href={item.href} onClick={onNavigate} className="block px-4 py-3 text-ap-lg text-white">
                  {item.label}
                </a>
              </li>
            );
          }
          return (
            <li key={item.id} className="flex flex-col text-white">
              <button
                type="button"
                className="flex items-center justify-between px-4 py-3 text-left text-ap-lg"
                aria-expanded={open}
                aria-controls={`m-${item.id}`}
                onClick={() => setOpenId(open ? null : item.id)}
              >
                {item.label}
                <ChevronDown size={20} className={cn("transition-transform duration-300", open && "rotate-180")} />
              </button>
              <Collapse open={open} id={`m-${item.id}`} duration={0.4}>
                <ul className="grid grid-cols-1 gap-1 px-3 pb-2 sm:grid-cols-2">
                  {item.links.map((link) => {
                    const Icon = getIcon(link.icon);
                    return (
                      <li key={link.label}>
                        <a href={link.href} onClick={onNavigate} className="submenu-item relative flex items-center gap-3 rounded-xl p-3 text-nav text-white">
                          <Icon size={18} strokeWidth={1.6} />
                          {link.label}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </Collapse>
            </li>
          );
        })}
      </ul>
      <div className="flex gap-2 border-t border-white/10 px-4 pt-4 pb-5">
        <a href="#" className="btn btn-tertiary flex-1">
          {headerActions.signIn}
        </a>
        <a href="#pricing" onClick={onNavigate} className="btn btn-primary flex-1">
          {headerActions.start}
        </a>
      </div>
    </nav>
  );
}
