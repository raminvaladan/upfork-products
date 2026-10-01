"use client";

import { Search } from "lucide-react";
import { header } from "@/data/copy";
import { cn } from "@/lib/cn";

/** The dark search pill (desktop) or a round icon button (phones); both open the search dialog. */
export function SearchTrigger({ onOpen, className }: { onOpen: () => void; className?: string }) {
  return (
    <>
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          "hidden h-10 w-[200px] items-center gap-2.5 rounded-search bg-search-dark ps-4 pe-3 text-meta text-search-fg-dark transition-colors duration-150 hover:bg-search-dark-hover focus-ring-light lg:inline-flex",
          className,
        )}
      >
        <Search aria-hidden className="size-[18px] shrink-0" strokeWidth={2} />
        <span className="truncate">{header.search}</span>
      </button>
      <button
        type="button"
        onClick={onOpen}
        aria-label={header.searchShort}
        className={cn("inline-flex size-10 items-center justify-center rounded-full text-white transition-colors duration-150 hover:bg-nav-hover focus-ring-light lg:hidden", className)}
      >
        <Search aria-hidden className="size-6" strokeWidth={1.75} />
      </button>
    </>
  );
}
