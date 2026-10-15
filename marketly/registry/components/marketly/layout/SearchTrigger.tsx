"use client";

import { Search } from "lucide-react";
import { header } from "@/lib/marketly/data/copy";
import { cn } from "@/lib/utils";

/** The search pill (desktop) or a round icon button (phones); both open the search dialog. Colors follow the header's mode. */
export function SearchTrigger({ onOpen, className }: { onOpen: () => void; className?: string }) {
  return (
    <>
      <button
        type="button"
        onClick={onOpen}
        className={cn(
          "hdr-focus hidden h-10 w-[200px] items-center gap-2.5 rounded-search bg-(--hdr-pill) ps-4 pe-3 text-meta text-(--hdr-fg-2) transition-colors duration-150 hover:bg-(--hdr-pill-hover) lg:inline-flex",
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
        className={cn("hdr-focus inline-flex size-10 items-center justify-center rounded-full text-(--hdr-fg) transition-colors duration-150 hover:bg-(--hdr-hover) lg:hidden", className)}
      >
        <Search aria-hidden className="size-6" strokeWidth={1.75} />
      </button>
    </>
  );
}
