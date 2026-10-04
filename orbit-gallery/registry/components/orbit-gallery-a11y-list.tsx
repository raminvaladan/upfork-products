"use client";

// OrbitGallery for UpFork (made by scripts/registry.mjs from package/src; edit the source, not this file).

import { useEffect, useRef, useState, type MouseEvent } from "react";
import type { OrbitState, OrbitStore } from "@/components/orbit-gallery-store";
import type { OrbitItem } from "@/components/orbit-gallery-types";

// ── from package/src/dom/A11yList.tsx ────────────────────────────────────────────────────────────────────────────────

/** The live region announces the active project once the carousel has stayed on it this long (ms). */
const ANNOUNCE_AFTER_MS = 350;

/**
 * The gallery as plain HTML: a list of links, one per project, with its title, subtitle and description. It is what
 * search engines index and what screen readers read; it is visually hidden, since the stage shows the same things.
 *
 * Only the active project's link is in the tab order (roving tabindex): Tab from the gallery lands on it, the arrow
 * keys move the carousel (and the link with it), Enter opens it, and the next Tab leaves the gallery. Focusing a link
 * brings its card to the front; the active card draws the focus ring. A polite live region announces each new
 * project once the carousel settles on it.
 */
export function A11yList({
  items,
  state,
  store,
  label,
  onFocusChange,
}: {
  items: OrbitItem[];
  state: OrbitState;
  store: OrbitStore;
  label: string;
  /** Whether keyboard focus is (visibly) on one of the links: the scene draws the ring on the active card then. */
  onFocusChange: (focused: boolean) => void;
}) {
  const list = useRef<HTMLUListElement>(null);
  const [announcement, setAnnouncement] = useState("");
  const slot = state.visible.indexOf(state.index);
  const active = items[state.index];

  // Announce the project the carousel settles on (not every one it passes).
  useEffect(() => {
    if (!active || !state.ready) return;
    const timer = setTimeout(() => {
      // A focused link is read out by itself; announcing it again would say everything twice.
      if (list.current?.contains(document.activeElement)) return;
      setAnnouncement(`${active.title}${active.subtitle ? `, ${active.subtitle}` : ""}. ${slot + 1} of ${state.visible.length}.`);
    }, ANNOUNCE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [active, slot, state.visible.length, state.ready]);

  // When a link has focus and the active project changes (arrow keys), focus follows to the new active link.
  useEffect(() => {
    const el = list.current;
    if (!el || !el.contains(document.activeElement)) return;
    el.querySelector<HTMLAnchorElement>(`a[data-og-item="${state.index}"]`)?.focus({ preventScroll: true });
  }, [state.index]);

  const onClick = (event: MouseEvent<HTMLAnchorElement>, index: number) => {
    // A plain click (Enter on the link) opens the project here; a modified click keeps the link's own behaviour.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    if (!state.visible.includes(index)) store.setFiltered(false);
    store.open(index);
  };

  return (
    <>
      <ul ref={list} className="og-sr og-list" aria-label={label}>
        {items.map((item, index) => {
          const current = index === state.index;
          return (
            <li key={item.id} aria-current={current ? "true" : undefined}>
              <a
                href={item.href ?? `#${item.id}`}
                data-og-item={index}
                tabIndex={current ? 0 : -1}
                onClick={(event) => onClick(event, index)}
                onFocus={(event) => {
                  onFocusChange(event.currentTarget.matches(":focus-visible"));
                  if (!state.visible.includes(index)) store.setFiltered(false);
                  if (index !== state.index) store.goTo(index);
                }}
                onBlur={() => onFocusChange(false)}
              >
                <span>{item.title}</span>
                {item.subtitle && <span>, {item.subtitle}</span>}
                {item.description && <span>. {item.description}</span>}
                {item.tags && item.tags.length > 0 && <span> ({item.tags.join(", ")})</span>}
              </a>
            </li>
          );
        })}
      </ul>
      <div className="og-sr" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </>
  );
}
