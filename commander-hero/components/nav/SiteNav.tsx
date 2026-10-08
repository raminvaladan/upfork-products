"use client";

import { Menu, Search, User, X } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { CartButton } from "../cart/CartButton";
import { BrandMark } from "../site/BrandMark";

type NavProps = {
  brand: { name: string; href: string };
  links: readonly { label: string; href: string }[];
  labels: { search: string; account: string; menu: string; cart: string };
  accountHref: string;
  /** The id of the field the search button focuses. */
  searchTarget?: string;
};

const subscribeScroll = (fn: () => void) => {
  window.addEventListener("scroll", fn, { passive: true });
  return () => window.removeEventListener("scroll", fn);
};

/** Transparent over the hero; solid glass once the page has scrolled 24px. */
export function SiteNav({ brand, links, labels, accountHref, searchTarget = "hero-search" }: NavProps) {
  const scrolled = useSyncExternalStore(subscribeScroll, () => window.scrollY > 24, () => false);
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const focusSearch = () => {
    const field = document.getElementById(searchTarget);
    if (!field) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    field.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" });
    field.focus({ preventScroll: true });
    setOpen(false);
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-300 ${
        scrolled ? "border-b border-glass-border bg-[var(--cmd-glass-strong)] backdrop-blur-xl" : "border-b border-transparent"
      }`}
    >
      <nav aria-label="Main" className="mx-auto flex h-16 max-w-[1360px] items-center gap-6 px-[clamp(20px,3.4vw,48px)] lg:h-[72px]">
        <a href={brand.href} className="flex items-center gap-2 whitespace-nowrap font-display text-[19px] font-semibold tracking-[-0.01em] text-ink [font-variation-settings:'SOFT'_60] sm:gap-2.5 sm:text-[21px] lg:text-[23px]">
          <BrandMark size={28} className="shrink-0 drop-shadow-[0_6px_14px_rgb(0_0_0/0.3)]" />
          {brand.name}
        </a>
        <ul className="ml-4 hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="cmd-navlink">
                {l.label}
              </a>
            </li>
          ))}
        </ul>
        <div className="ml-auto flex items-center gap-1">
          <button type="button" onClick={focusSearch} aria-label={labels.search} className="grid size-11 place-items-center rounded-full text-ink transition-colors hover:bg-glass">
            <Search size={20} strokeWidth={2} aria-hidden="true" />
          </button>
          <a href={accountHref} aria-label={labels.account} className="hidden size-11 place-items-center rounded-full text-ink transition-colors hover:bg-glass sm:grid">
            <User size={20} strokeWidth={2} aria-hidden="true" />
          </a>
          <CartButton label={labels.cart} />
          <div ref={menuRef} className="relative lg:hidden">
            <button
              type="button"
              aria-label={labels.menu}
              aria-expanded={open}
              aria-controls="site-menu"
              onClick={() => setOpen((o) => !o)}
              className="grid size-11 place-items-center rounded-full text-ink transition-colors hover:bg-glass"
            >
              {open ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
            </button>
            <div
              id="site-menu"
              hidden={!open}
              className="absolute right-0 top-[calc(100%+10px)] w-60 rounded-2xl border border-glass-border bg-[var(--cmd-glass-strong)] p-2 shadow-[var(--cmd-shadow)] backdrop-blur-xl"
            >
              <ul>
                {links.map((l) => (
                  <li key={l.href}>
                    <a href={l.href} className="flex min-h-11 items-center rounded-xl px-3 text-[15px] font-semibold text-ink hover:bg-glass">
                      {l.label}
                    </a>
                  </li>
                ))}
                <li className="sm:hidden">
                  <a href={accountHref} className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-[15px] font-semibold text-ink hover:bg-glass">
                    <User size={17} aria-hidden="true" /> {labels.account}
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </nav>
    </header>
  );
}
