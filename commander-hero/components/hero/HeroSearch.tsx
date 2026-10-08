"use client";

import { ArrowRight, CornerDownLeft, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import type { Category, HeroCopy, Product } from "./hero.config";
import { icons } from "./icons";
import { PillRing } from "./PillRing";
import { formatPrice, searchCatalog, type SearchItem } from "./search";
import { useGazeTarget } from "./useGazeTarget";

type Props = {
  products: readonly Product[];
  categories: readonly Category[];
  copy: Pick<HeroCopy, "searchLabel" | "searchPlaceholders" | "noResults" | "noResultsTry" | "searchSubmit">;
  /** The field's id: the nav's search button focuses it. */
  inputId?: string;
};

const MAX_RESULTS = 6;

/** An ARIA combobox over the catalogue. While it has focus, the Commander watches you type. */
export function HeroSearch({ products, categories, copy, inputId = "hero-search" }: Props) {
  const router = useRouter();
  const wrapRef = useGazeTarget<HTMLDivElement>("search");
  const inputRef = useRef<HTMLInputElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const listId = useId();
  const helperId = useId();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [focused, setFocused] = useState(false);

  const results = useMemo(() => searchCatalog(query, products, categories).slice(0, MAX_RESULTS), [query, products, categories]);
  const empty = query.trim().length >= 2 && results.length === 0;
  const showList = open && results.length > 0;

  const shake = useCallback(() => {
    const field = fieldRef.current;
    if (!field || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    field.removeAttribute("data-shake");
    void field.offsetWidth; // restart the animation
    field.setAttribute("data-shake", "");
  }, []);

  const go = useCallback(
    (item: SearchItem | null) => {
      const q = query.trim();
      if (item) router.push(item.href);
      else if (q) router.push(`/search?q=${encodeURIComponent(q)}`);
      setOpen(false);
    },
    [query, router],
  );

  const onChange = (value: string) => {
    const wasEmpty = query.trim().length >= 2 && searchCatalog(query, products, categories).length === 0;
    const nowEmpty = value.trim().length >= 2 && searchCatalog(value, products, categories).length === 0;
    setQuery(value);
    setOpen(true);
    setActive(-1);
    if (nowEmpty && !wasEmpty) shake();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setOpen(true);
        setActive((a) => (results.length ? (a + 1) % results.length : -1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setOpen(true);
        setActive((a) => (results.length ? (a <= 0 ? results.length - 1 : a - 1) : -1));
        break;
      case "Enter":
        e.preventDefault();
        if (empty || !query.trim()) shake();
        else go(showList && active >= 0 ? results[active] : null);
        break;
      case "Escape":
        if (open && results.length) setOpen(false);
        else setQuery("");
        setActive(-1);
        break;
    }
  };

  // "/" anywhere focuses the search, unless you are already typing somewhere.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Close on a click outside.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open, wrapRef]);

  const [lead, tail] = copy.noResults.split("{q}");

  return (
    <div ref={wrapRef} className="cmd-search">
      <label htmlFor={inputId} className="sr-only">
        {copy.searchLabel}
      </label>
      <div
        ref={fieldRef}
        className="cmd-field"
        onAnimationEnd={(e) => e.animationName === "cmd-shake" && fieldRef.current?.removeAttribute("data-shake")}
      >
        <PillRing id="cmd-ring-search" radius={27.25} comet />
        <span className="cmd-search-icon" aria-hidden="true">
          <Search size={17} strokeWidth={2.3} />
        </span>
        <div className="relative h-full min-w-0 flex-1">
          <input
            ref={inputRef}
            id={inputId}
            type="search"
            role="combobox"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            aria-expanded={showList}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
            aria-describedby={empty ? helperId : undefined}
            value={query}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={onKeyDown}
            onFocus={() => {
              setFocused(true);
              setOpen(true);
            }}
            onBlur={(e) => {
              setFocused(false);
              if (!wrapRef.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
            }}
            className="cmd-input w-full"
          />
          {!query && (
            <div className="cmd-placeholders" aria-hidden="true" style={{ "--n": copy.searchPlaceholders.length } as CSSProperties}>
              {copy.searchPlaceholders.map((text, i) => (
                <span key={text} style={{ "--i": i } as CSSProperties}>
                  {text}
                </span>
              ))}
            </div>
          )}
        </div>
        <span className="cmd-kbd" aria-hidden="true">
          {focused && query ? <CornerDownLeft size={13} /> : "/"}
        </span>
      </div>

      <ul id={listId} role="listbox" aria-label={copy.searchLabel} className="cmd-listbox" hidden={!showList}>
        {results.map((item, i) => (
          <li
            key={item.id}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === active}
            className="cmd-option"
            onPointerMove={() => setActive(i)}
            onPointerDown={(e) => e.preventDefault()}
            onClick={() => go(item)}
          >
            <Option item={item} categories={categories} query={query} />
          </li>
        ))}
      </ul>

      <div id={helperId} aria-live="polite" className={empty ? "cmd-listbox" : "sr-only"}>
        {empty && (
          <p className="cmd-helper m-0 px-3 py-2">
            {lead}
            <strong className="font-semibold text-ink">{query.trim()}</strong>
            {tail}{" "}
            Try:{" "}
            {copy.noResultsTry.map((word, i) => (
              <span key={word}>
                <button
                  type="button"
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => {
                    setQuery(word);
                    setOpen(true);
                    inputRef.current?.focus();
                  }}
                >
                  {word}
                </button>
                {i < copy.noResultsTry.length - 1 ? ", " : "."}
              </span>
            ))}
          </p>
        )}
      </div>
    </div>
  );
}

/** The query's words, marked where they appear in a suggestion. */
function highlight(text: string, query: string): ReactNode {
  const words = query.trim().toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  if (!words.length) return text;
  const lower = text.toLowerCase();
  const marks: [number, number][] = [];
  for (const w of words) {
    const at = lower.indexOf(w);
    if (at >= 0) marks.push([at, at + w.length]);
  }
  if (!marks.length) return text;
  marks.sort((a, b) => a[0] - b[0]);
  const out: ReactNode[] = [];
  let pos = 0;
  marks.forEach(([from, to], i) => {
    if (from < pos) return;
    out.push(text.slice(pos, from), <mark key={i}>{text.slice(from, to)}</mark>);
    pos = to;
  });
  out.push(text.slice(pos));
  return out;
}

function Option({ item, categories, query }: { item: SearchItem; categories: readonly Category[]; query: string }) {
  if (item.kind === "category") {
    const Icon = icons[item.category.icon];
    return (
      <>
        <span className="cmd-option-icon bg-accent/15 text-accent-text">
          <Icon size={18} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[14.5px] font-semibold">{highlight(item.category.label, query)}</span>
          <span className="block text-[12.5px] text-ink-muted">Category</span>
        </span>
        <ArrowRight className="cmd-option-go" size={16} aria-hidden="true" />
      </>
    );
  }
  const p = item.product;
  const Icon = icons[p.icon];
  const category = categories.find((c) => c.id === p.category)?.label;
  return (
    <>
      <span
        className="cmd-option-icon"
        style={{ background: `radial-gradient(120% 110% at 28% 18%, ${p.tone[0]}, ${p.tone[1]} 80%)`, color: "#fff6ea" }}
      >
        <Icon size={17} aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14.5px] font-semibold">{highlight(p.name, query)}</span>
        <span className="block truncate text-[12.5px] text-ink-muted">
          {category} · {p.spec}
        </span>
      </span>
      <span className="text-[14px] font-bold tabular-nums">{formatPrice(p.price, p.currency)}</span>
      <ArrowRight className="cmd-option-go" size={16} aria-hidden="true" />
    </>
  );
}
