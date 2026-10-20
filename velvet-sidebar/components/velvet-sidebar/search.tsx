"use client";

import type { VirtualElement } from "@floating-ui/react-dom";
import { ArrowUpRight, Clock, Ticket, TrendingUp, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import * as React from "react";
import { useVelvet } from "./context";
import { Popover } from "./popover";
import type { VelvetItem, VelvetSearch } from "./types";

export type SearchHandle = { focus(): void };

type Option =
  | { kind: "recent"; id: string; text: string }
  | { kind: "trending"; id: string; text: string }
  | { kind: "page"; id: string; text: string; item: VelvetItem }
  | { kind: "title"; id: string; text: string };

function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark className="vs-mark">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

export const SearchRow = React.forwardRef<
  SearchHandle,
  { search: VelvetSearch; items: VelvetItem[]; onNavigate: (item: VelvetItem) => void; onExpand: () => void }
>(function SearchRow({ search, items, onNavigate, onExpand }, ref) {
  const { labels, collapsed, shellRef, dir } = useVelvet();
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const fieldRef = React.useRef<HTMLDivElement | null>(null);
  const [query, setQuery] = React.useState("");
  const [open, setOpen] = React.useState(false);
  const [active, setActive] = React.useState(0);
  const [recent, setRecent] = React.useState<string[]>(() => (search.recent ?? []).slice(0, 3));
  const listId = React.useId();

  const focusField = React.useCallback(() => {
    if (collapsed) {
      onExpand();
      // The field fades in with the expand; focus it at once so typing starts right away.
      requestAnimationFrame(() => inputRef.current?.focus());
    } else inputRef.current?.focus();
  }, [collapsed, onExpand]);

  React.useImperativeHandle(ref, () => ({ focus: focusField }), [focusField]);

  const [prevCollapsed, setPrevCollapsed] = React.useState(collapsed);
  if (prevCollapsed !== collapsed) {
    setPrevCollapsed(collapsed);
    if (collapsed) setOpen(false);
  }

  const q = query.trim().toLowerCase();
  const options: Option[] = React.useMemo(() => {
    if (!q) {
      return [
        ...recent.map((text, i) => ({ kind: "recent" as const, id: `r${i}`, text })),
        ...(search.trending ?? []).slice(0, 4).map((text, i) => ({ kind: "trending" as const, id: `t${i}`, text })),
      ];
    }
    const pages = items
      .filter((i) => !i.disabled && !i.action && i.label.toLowerCase().includes(q))
      .slice(0, 4)
      .map((item) => ({ kind: "page" as const, id: `p-${item.id}`, text: item.label, item }));
    const titles = (search.titles ?? [])
      .filter((t) => t.toLowerCase().includes(q))
      .slice(0, 5)
      .map((text, i) => ({ kind: "title" as const, id: `ti${i}`, text }));
    return [...pages, ...titles];
  }, [q, recent, search.trending, search.titles, items]);

  const [prevQ, setPrevQ] = React.useState(q);
  if (prevQ !== q) {
    setPrevQ(q);
    setActive(0);
  }

  const submit = (text: string) => {
    const t = text.trim();
    if (!t) return;
    setRecent((prev) => [t, ...prev.filter((p) => p.toLowerCase() !== t.toLowerCase())].slice(0, 3));
    search.onSubmit?.(t);
    setOpen(false);
  };

  const choose = (o: Option) => {
    if (o.kind === "page") {
      onNavigate(o.item);
      setQuery("");
      setOpen(false);
      inputRef.current?.blur();
      return;
    }
    setQuery(o.text);
    submit(o.text);
  };

  // One handler for the whole list: an option knows its index.
  const onListClick = (e: React.MouseEvent<HTMLElement>) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>("[data-idx]");
    const o = el ? options[Number(el.dataset.idx)] : undefined;
    if (o) choose(o);
  };

  const removeRecent = (text: string) => setRecent((prev) => prev.filter((p) => p !== text));

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) setOpen(true);
      const n = options.length;
      if (n) setActive((a) => (e.key === "ArrowDown" ? (a + 1) % n : (a - 1 + n) % n));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const o = open ? options[active] : undefined;
      if (o && (q === "" || o.kind === "page" || o.kind === "title")) choose(o);
      else submit(query);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      if (open) setOpen(false);
      else if (query) setQuery("");
      else inputRef.current?.blur();
    } else if (e.key === "Delete" && open && options[active]?.kind === "recent") {
      e.preventDefault();
      removeRecent(options[active].text);
    }
  };

  const anchor: VirtualElement = React.useMemo(() => {
    return {
      get contextElement() {
        return fieldRef.current ?? undefined;
      },
      getBoundingClientRect() {
        const s = shellRef.current?.getBoundingClientRect();
        const f = fieldRef.current?.getBoundingClientRect();
        if (!s || !f) return new DOMRect();
        // Under the field, as wide as the panel's inside: the list overlays the rows below.
        const left = s.left + 12;
        const width = Math.min(s.width, 288) - 24;
        return { x: left, y: f.top, left, top: f.top, right: left + width, bottom: f.bottom, width, height: f.height };
      },
    };
  }, [shellRef]);

  const activeId = open && options[active] ? `${listId}-${options[active].id}` : undefined;
  const groups: { title: string; kind: Option["kind"][] }[] = q
    ? [
        { title: labels.pages, kind: ["page"] },
        { title: labels.titles, kind: ["title"] },
      ]
    : [
        { title: labels.recent, kind: ["recent"] },
        { title: labels.trending, kind: ["trending"] },
      ];

  return (
    <div className="vs-search">
      <button
        type="button"
        className="vs-search__ticket"
        aria-label={labels.search}
        aria-keyshortcuts="/ Control+K Meta+K"
        onClick={focusField}
        tabIndex={collapsed ? 0 : -1}
      >
        <Ticket strokeWidth={2} aria-hidden="true" />
      </button>
      <motion.div
        ref={fieldRef}
        className="vs-search__field"
        data-focus={open ? "" : undefined}
        initial={false}
        animate={{ opacity: collapsed ? 0 : 1, x: collapsed ? (dir === "rtl" ? 6 : -6) : 0 }}
        transition={collapsed ? { duration: 0.12 } : { duration: 0.24, delay: 0.18 }}
        style={{ pointerEvents: collapsed ? "none" : undefined }}
      >
        <input
          ref={inputRef}
          className="vs-search__input"
          type="search"
          role="combobox"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={activeId}
          aria-autocomplete="list"
          aria-label={labels.search}
          placeholder={search.placeholder ?? labels.searchPlaceholder}
          value={query}
          tabIndex={collapsed ? -1 : 0}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={(e) => {
            // Leaving the field for anything but the list closes it (the list's own clicks keep focus here).
            if (!(e.relatedTarget as HTMLElement | null)?.closest?.(".vs-results")) setOpen(false);
          }}
          onKeyDown={onKeyDown}
        />
        <AnimatePresence initial={false} mode="popLayout">
          {query ? (
            <motion.button
              key="clear"
              type="button"
              className="vs-search__clear"
              aria-label={labels.clearSearch}
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.7 }}
              tabIndex={-1}
            >
              <X strokeWidth={2.6} aria-hidden="true" />
            </motion.button>
          ) : (
            <motion.kbd
              key="kbd"
              className="vs-kbd vs-search__kbd"
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.7 }}
            >
              /
            </motion.kbd>
          )}
        </AnimatePresence>
      </motion.div>

      <Popover
        open={open && !collapsed && (options.length > 0 || !!q)}
        anchor={anchor}
        placement="bottom-start"
        offset={8}
        onClose={() => setOpen(false)}
        ignore={[fieldRef]}
        className="vs-pop vs-results"
        enter="drop"
        label={labels.search}
      >
        <div
          id={listId}
          role="listbox"
          aria-label={labels.search}
          className="vs-results__list"
          onPointerDown={(e) => e.preventDefault()}
          onClick={onListClick}
        >
          {options.length === 0 ? (
            <p className="vs-results__empty">{labels.noResults(query.trim())}</p>
          ) : (
            groups.map((g) => {
              const list = options.filter((o) => g.kind.includes(o.kind));
              if (!list.length) return null;
              return (
                <div key={g.title} role="group" aria-label={g.title} className="vs-results__group">
                  <p className="vs-results__title" aria-hidden="true">
                    {g.title}
                  </p>
                  {list.map((o) => {
                    const idx = options.indexOf(o);
                    const Glyph =
                      o.kind === "recent" ? Clock : o.kind === "trending" ? TrendingUp : o.kind === "page" ? o.item.icon : ArrowUpRight;
                    return (
                      <div
                        key={o.id}
                        id={`${listId}-${o.id}`}
                        role="option"
                        aria-selected={idx === active}
                        className="vs-option"
                        data-active={idx === active ? "" : undefined}
                        data-idx={idx}
                        onPointerMove={() => idx !== active && setActive(idx)}
                      >
                        <Glyph className="vs-option__glyph" strokeWidth={2} aria-hidden="true" />
                        <span className="vs-option__text">
                          <Highlight text={o.text} query={q} />
                        </span>
                        {o.kind === "recent" ? (
                          // A pointer shortcut only (keyboard: Delete on the highlighted entry), so not a nested button.
                          <span
                            className="vs-option__remove"
                            aria-hidden="true"
                            title={labels.removeRecent(o.text)}
                            onClick={(e) => {
                              e.stopPropagation();
                              removeRecent(o.text);
                            }}
                          >
                            <X strokeWidth={2.4} />
                          </span>
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              );
            })
          )}
        </div>
      </Popover>
    </div>
  );
});
