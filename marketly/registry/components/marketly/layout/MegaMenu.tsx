"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ChevronRight, Star } from "lucide-react";
import type { FeaturedBroker, MenuRow, MenuSection, NavItem } from "@/lib/marketly/data/nav";
import { Icon } from "@/components/marketly/ui/Icon";
import { cn } from "@/lib/utils";
import { useMounted } from "@/lib/marketly/hooks";

const OPEN_DELAY = 120;
const CLOSE_GRACE = 200;
const MENU_TOP = 60;

/** Moves focus among `[role=menuitem]` descendants of `container` with the arrow keys; returns true if it handled the key. */
function roveFocus(container: HTMLElement | null, key: string): boolean {
  if (!container) return false;
  const items = Array.from(container.querySelectorAll<HTMLElement>('[role="menuitem"]')).filter((el) => el.closest('[data-flyout="true"]') === null || el.closest('[data-flyout="true"]') === container);
  if (!items.length) return false;
  const i = items.indexOf(document.activeElement as HTMLElement);
  let next = -1;
  if (key === "ArrowDown") next = i < 0 ? 0 : (i + 1) % items.length;
  else if (key === "ArrowUp") next = i < 0 ? items.length - 1 : (i - 1 + items.length) % items.length;
  else if (key === "Home") next = 0;
  else if (key === "End") next = items.length - 1;
  if (next < 0) return false;
  items[next].focus();
  return true;
}

/** One top-level item: the pill in the header, and its dropdown, portaled to <body>. */
export function MegaMenu({ item }: { item: NavItem }) {
  const id = useId();
  const triggerRef = useRef<HTMLAnchorElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const openTimer = useRef<number | undefined>(undefined);
  const closeTimer = useRef<number | undefined>(undefined);
  const [open, setOpen] = useState(false);
  const [left, setLeft] = useState(0);
  const mounted = useMounted();

  const place = useCallback(() => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) setLeft(Math.round(rect.left));
  }, []);
  const cancel = useCallback(() => {
    window.clearTimeout(openTimer.current);
    window.clearTimeout(closeTimer.current);
  }, []);
  const openNow = useCallback(() => {
    cancel();
    place();
    setOpen(true);
  }, [cancel, place]);
  const closeNow = useCallback(() => {
    cancel();
    setOpen(false);
  }, [cancel]);
  const show = useCallback(() => {
    cancel();
    openTimer.current = window.setTimeout(openNow, OPEN_DELAY);
  }, [cancel, openNow]);
  const hide = useCallback(() => {
    cancel();
    closeTimer.current = window.setTimeout(() => setOpen(false), CLOSE_GRACE);
  }, [cancel]);

  useEffect(() => cancel, [cancel]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeNow();
        triggerRef.current?.focus();
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!menuRef.current?.contains(target) && !triggerRef.current?.contains(target)) closeNow();
    };
    window.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", place);
    };
  }, [open, closeNow, place]);

  function onTriggerKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === " " || (e.key === "Enter" && !open)) {
      e.preventDefault();
      openNow();
      requestAnimationFrame(() => roveFocus(menuRef.current, "ArrowDown"));
    }
  }

  function onMenuKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Tab") {
      closeNow();
      return;
    }
    const scope = (e.target as HTMLElement).closest<HTMLElement>('[data-flyout="true"]') ?? menuRef.current;
    if (roveFocus(scope, e.key)) e.preventDefault();
  }

  function onBlur(e: React.FocusEvent) {
    const next = e.relatedTarget as Node | null;
    if (next && (menuRef.current?.contains(next) || triggerRef.current?.contains(next))) return;
    if (!next) return;
    closeNow();
  }

  const sections = item.sections;
  const [first, ...rest] = sections;

  return (
    <div className="relative" onMouseEnter={show} onMouseLeave={hide} onBlur={onBlur}>
      <Link
        ref={triggerRef}
        id={`${id}-trigger`}
        href={item.href}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? `${id}-menu` : undefined}
        onFocus={openNow}
        onKeyDown={onTriggerKeyDown}
        className="hdr-focus inline-flex h-10 items-center rounded-nav-pill px-4 text-nav text-(--hdr-fg) no-underline transition-colors duration-150 hover:bg-(--hdr-hover) aria-expanded:bg-(--hdr-hover)"
      >
        {item.label}
        {item.srSuffix && <span className="sr-only"> {item.srSuffix}</span>}
      </Link>
      {mounted &&
        open &&
        createPortal(
          <div
            ref={menuRef}
            id={`${id}-menu`}
            role="menu"
            aria-labelledby={`${id}-trigger`}
            onMouseEnter={cancel}
            onMouseLeave={hide}
            onKeyDown={onMenuKeyDown}
            onBlur={onBlur}
            style={{ top: MENU_TOP, left }}
            className="fixed z-[1000] min-w-[268px] font-body rounded-menu bg-elevated py-2 text-fg-primary shadow-dropdown animate-in fade-in-0 duration-150"
          >
            <Section section={first} />
            {item.featuredBrokers && <FeaturedBrokers {...item.featuredBrokers} />}
            {rest.map((section, i) => (
              <Section key={i} section={section} />
            ))}
          </div>,
          document.body,
        )}
    </div>
  );
}

function Section({ section }: { section: MenuSection }) {
  return (
    <div role="group" aria-label={section.label}>
      {section.label && <SectionLabel>{section.label}</SectionLabel>}
      {section.rows.map((row) => (
        <Row key={row.label} row={row} />
      ))}
    </div>
  );
}

export function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className="px-5 pt-4 pb-1 text-label uppercase text-fg-secondary">{children}</div>;
}

/** A row; with `children` it opens a second-level flyout to the end side on hover, focus or →. */
function Row({ row }: { row: MenuRow }) {
  const [flyout, setFlyout] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const ref = useRef<HTMLDivElement>(null);
  const hasChildren = Boolean(row.children?.length);

  const show = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setFlyout(true), 100);
  };
  const hide = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setFlyout(false), 150);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function onKeyDown(e: React.KeyboardEvent) {
    if (!hasChildren) return;
    if (e.key === "ArrowRight" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      setFlyout(true);
      requestAnimationFrame(() => ref.current?.querySelector<HTMLElement>('[data-flyout="true"] [role="menuitem"]')?.focus());
    }
  }

  function onFlyoutKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowLeft" || e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setFlyout(false);
      ref.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    }
  }

  return (
    <div ref={ref} className="relative" onMouseEnter={hasChildren ? show : undefined} onMouseLeave={hasChildren ? hide : undefined}>
      <Link
        href={row.href}
        role="menuitem"
        aria-haspopup={hasChildren ? "menu" : undefined}
        aria-expanded={hasChildren ? flyout : undefined}
        data-active={row.highlighted || flyout ? "true" : undefined}
        onFocus={hasChildren ? () => setFlyout(true) : undefined}
        onKeyDown={onKeyDown}
        className={cn("menu-row", row.sub ? "min-h-[56px] py-1.5" : "min-h-[44px]")}
      >
        {row.icon && <Icon name={row.icon} size={20} className="shrink-0 text-fg-primary" />}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-body">{row.label}</span>
          {row.sub && <span className="text-legal text-fg-secondary">{row.sub}</span>}
        </span>
        {hasChildren && <ChevronRight aria-hidden className="size-4 shrink-0 text-fg-primary" strokeWidth={2.5} />}
      </Link>
      {hasChildren && flyout && (
        <div
          role="menu"
          data-flyout="true"
          aria-label={row.label}
          onKeyDown={onFlyoutKeyDown}
          className="absolute top-0 start-full z-10 ms-1 min-w-[232px] rounded-menu bg-elevated py-2 shadow-dropdown animate-in fade-in-0 duration-150"
        >
          {row.children!.map((child) => (
            <Link key={child.label} href={child.href} role="menuitem" className="menu-row min-h-[40px]">
              <span className="text-body">{child.label}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

/** Five stars, filled to the rating (a half star for .5), in the current color. */
export function Stars({ rating, size = 14, className }: { rating: number; size?: number; className?: string }) {
  return (
    <span className={cn("inline-flex gap-px", className)} role="img" aria-label={`${rating} out of 5`}>
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.max(0, Math.min(1, rating - i));
        return (
          <span key={i} className="relative inline-block" style={{ width: size, height: size }}>
            <Star aria-hidden className="absolute inset-0 fill-transparent text-current" width={size} height={size} strokeWidth={1.5} />
            <span className="absolute inset-y-0 start-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star aria-hidden className="fill-current text-current" width={size} height={size} strokeWidth={1.5} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

function FeaturedBrokers({ label, brokers }: { label: string; brokers: FeaturedBroker[] }) {
  return (
    <div role="group" aria-label={label}>
      <SectionLabel>{label}</SectionLabel>
      <div className="flex flex-col gap-2 px-4 pt-1 pb-2">
        {brokers.map((b) => (
          <Link key={b.name} href="/brokers" role="menuitem" className="flex items-center gap-2.5 rounded-chip border border-border-subtle px-3 py-2.5 text-fg-primary no-underline transition-colors hover:border-border-hover">
            <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-legal font-bold text-white" style={{ background: b.logo.bg, color: b.logo.fg }} aria-hidden>
              {b.logo.text}
            </span>
            <span className="flex flex-col">
              <span className="text-meta">{b.name}</span>
              <span className="flex items-center gap-1.5 text-meta tnum">
                {b.rating.toFixed(1)}
                <Stars rating={b.rating} />
              </span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
