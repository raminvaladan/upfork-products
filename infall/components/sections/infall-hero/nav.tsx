"use client";

import { useEffect, useId, useRef, useState } from "react";
import { LogoMark } from "./logo";
import type { HeroLink } from "./types";

type NavProps = {
  brand: { name: string; href: string };
  links?: HeroLink[];
  signIn?: HeroLink;
  getStarted?: HeroLink;
};

/**
 * The bar over the hero: the mark and name, the links, sign in and a small call to action. On narrow screens the
 * links fold into a menu that closes on Escape, on a click outside it, and when a link is chosen.
 */
export function Nav({ brand, links = [], signIn, getStarted }: NavProps) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!panelRef.current?.contains(t) && !buttonRef.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onWide = () => window.innerWidth >= 900 && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onWide);
    panelRef.current?.querySelector("a")?.focus();
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onWide);
    };
  }, [open]);

  return (
    <header className="ifh-nav">
      <a href={brand.href} className="ifh-brand">
        <LogoMark className="ifh-brand-mark" />
        {brand.name}
      </a>
      {links.length > 0 && (
        <nav aria-label="Main" className="ifh-links">
          {links.map((l) => (
            <a key={l.href} href={l.href}>
              {l.label}
            </a>
          ))}
        </nav>
      )}
      <div className="ifh-nav-end">
        {signIn && (
          <a href={signIn.href} className="ifh-signin">
            {signIn.label}
          </a>
        )}
        {getStarted && (
          <a href={getStarted.href} className="ifh-pill">
            {getStarted.label}
          </a>
        )}
        {links.length > 0 && (
          <button
            ref={buttonRef}
            type="button"
            className="ifh-menu-button"
            aria-expanded={open}
            aria-controls={panelId}
            aria-label={open ? "Close the menu" : "Open the menu"}
            onClick={() => setOpen((v) => !v)}
          >
            <span aria-hidden />
            <span aria-hidden />
          </button>
        )}
      </div>
      {open && (
        <div id={panelId} ref={panelRef} className="ifh-menu">
          <nav aria-label="Main">
            {links.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
                {l.label}
              </a>
            ))}
          </nav>
          <div className="ifh-menu-end">
            {signIn && (
              <a href={signIn.href} onClick={() => setOpen(false)}>
                {signIn.label}
              </a>
            )}
            {getStarted && (
              <a href={getStarted.href} className="ifh-pill" onClick={() => setOpen(false)}>
                {getStarted.label}
              </a>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
