"use client";

import { useId, useRef } from "react";
import { cn } from "@/lib/utils";

type Props = {
  tabs: string[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
  label?: string;
  size?: "md" | "sm";
};

/**
 * The flat pill tabs ("Editors' picks | Popular", "1D 1W 1M …"): 40px buttons, the active one on the light background
 * and semibold. Scrolls sideways on phones; arrow keys move between tabs.
 */
export function PillTabs({ tabs, value, onChange, className, label = "Views", size = "md" }: Props) {
  const id = useId();
  const listRef = useRef<HTMLDivElement>(null);

  function onKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const i = tabs.indexOf(value);
    if (i < 0) return;
    let next = i;
    if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    else return;
    e.preventDefault();
    onChange(tabs[next]);
    const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>("[role=tab]");
    buttons?.[next]?.focus();
  }

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={cn("-mx-gutter-m flex max-w-[calc(100%+2*var(--spacing-gutter-m))] gap-0 overflow-x-auto px-gutter-m scrollbar-none lg:mx-0 lg:max-w-full lg:px-0", className)}
    >
      {tabs.map((tab) => {
        const active = tab === value;
        return (
          <button
            key={tab}
            id={`${id}-${tab}`}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(tab)}
            className={cn(
              "shrink-0 rounded-chip px-4 text-body whitespace-nowrap transition-colors duration-150",
              size === "md" ? "h-10" : "h-8 text-meta",
              active ? "bg-tab-active font-semibold text-fg-primary" : "font-normal text-fg-primary hover:bg-row-hover",
            )}
          >
            {tab}
          </button>
        );
      })}
    </div>
  );
}
