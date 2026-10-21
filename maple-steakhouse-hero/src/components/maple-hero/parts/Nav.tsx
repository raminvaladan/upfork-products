"use client";

// The top bar: the Copperhorn wordmark with its horn mark, the section links, a live open/closed pill computed in
// the restaurant's time zone, and the booking button. On phones the links fold into a menu.

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { getMinute, getServerMinute, openStatus, subscribeMinute, zonedNow } from "../clock";
import type { HeroSettings } from "../hero-settings";
import { PillRing } from "./PillRing";

export function HornMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 32 24" aria-hidden="true" focusable="false">
      <path d="M3.5 3.2c.6 6.4 4.6 10.6 10.4 11.1M28.5 3.2c-.6 6.4-4.6 10.6-10.4 11.1" />
      <path d="M8.6 14.6c1.7 4.2 4.4 6.4 7.4 6.4s5.7-2.2 7.4-6.4" />
      <circle cx="16" cy="15.4" r="1.25" />
    </svg>
  );
}

export function Nav({ settings, idPrefix }: { settings: HeroSettings; idPrefix: string }) {
  const { brand, copy } = settings;
  const minute = useSyncExternalStore(subscribeMinute, getMinute, getServerMinute);
  const status = minute
    ? openStatus(zonedNow(new Date(minute * 60000), brand.timeZone), brand.hours, copy)
    : { open: false, text: "" };
  const [open, setOpen] = useState(false);
  const menuId = `${idPrefix}-menu`;
  const wrap = useRef<HTMLDivElement | null>(null);
  const titleId = useId();

  // The phone menu closes on a click outside it and on Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <header className="mh-nav">
      <a className="mh-wordmark" href="#" aria-label={`${brand.name}, home`}>
        <HornMark className="mh-horn" />
        <span>{brand.name}</span>
        <PillRing />
      </a>
      <nav className="mh-links" aria-label="Main">
        {copy.nav.map((l) => (
          <a key={l.href} href={l.href}>
            {l.label}
            <PillRing />
          </a>
        ))}
      </nav>
      <div className="mh-nav-end">
        <p className="mh-status" data-open={status.open ? "" : undefined} aria-live="off">
          <span className="mh-status-dot" aria-hidden="true" />
          <span className="mh-status-text">{status.text}</span>
        </p>
        <a className="mh-btn mh-btn--nav" href={settings.reservationsUrl}>
          {copy.primaryCta}
          <PillRing />
        </a>
        <div className="mh-menu" ref={wrap}>
          <button
            type="button"
            className="mh-menu-btn"
            aria-expanded={open}
            aria-controls={menuId}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="mh-menu-icon" aria-hidden="true" data-open={open ? "" : undefined}>
              <span />
              <span />
            </span>
            <span id={titleId}>{copy.menuButton}</span>
            <PillRing />
          </button>
          <div className="mh-menu-panel" id={menuId} hidden={!open}>
            {copy.nav.map((l) => (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
                {l.label}
              </a>
            ))}
            <a className="mh-menu-book" href={settings.reservationsUrl}>
              {copy.primaryCta}
            </a>
          </div>
        </div>
      </div>
    </header>
  );
}
