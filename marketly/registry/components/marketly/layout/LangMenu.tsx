"use client";

import { useState } from "react";
import { Globe } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/marketly/ui/popover";
import { header } from "@/lib/marketly/data/copy";
import { languages } from "@/lib/marketly/data/nav";
import { cn } from "@/lib/utils";

/** The `EN` globe button and its list of languages (a template: picking one only records the choice). */
export function LangMenu({ className }: { className?: string }) {
  const [current, setCurrent] = useState(languages[0]);
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label={`${header.languageLabel}: ${current}`}
        className={cn("hdr-focus inline-flex h-10 items-center gap-1 rounded-nav-pill px-3 text-nav text-(--hdr-fg) transition-colors duration-150 hover:bg-(--hdr-hover) aria-expanded:bg-(--hdr-hover)", className)}
      >
        <Globe aria-hidden className="size-6" strokeWidth={1.5} />
        <span>{header.language}</span>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-[232px] gap-0 rounded-menu p-2 text-fg-primary shadow-dropdown ring-0">
        <ul role="listbox" aria-label={header.languageLabel} className="max-h-[640px] overflow-y-auto">
          {languages.map((lang) => {
            const selected = lang === current;
            return (
              <li key={lang} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => {
                    setCurrent(lang);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex h-8 w-full items-center rounded-chip px-3 text-start text-meta text-fg-primary transition-colors duration-150 hover:bg-chip",
                    selected && "ring-1 ring-inset ring-fg-primary",
                  )}
                >
                  {lang}
                </button>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
