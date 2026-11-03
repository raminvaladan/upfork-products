"use client"

import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { EMPTY_QUERY } from "@/lib/site/tour-listing"

import { FilterPanel, type FilterProps } from "./filter-panel"

/**
 * Filters on a phone, and beside the map at any width. The list behind it filters as you go, so the count on the button is the truth at every moment and closing it changes nothing.
 * Both things a thumb reaches for are in the footer, at the bottom edge; the panel between them scrolls by itself, and Lenis stays out of it.
 */
export function FiltersSheet({
  open,
  onOpenChange,
  count,
  ...props
}: FilterProps & { open: boolean; onOpenChange: (open: boolean) => void; count: number }) {
  const t = useTranslations("tours")
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" data-filters-sheet="" className="filters-sheet gap-0 p-0">
        <SheetHeader className="shrink-0 border-b border-border px-4 py-3 pe-14">
          <SheetTitle>{t("filters.title")}</SheetTitle>
          <SheetDescription className="sr-only">{t("filters.sheetDescription")}</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3" data-lenis-prevent="">
          <FilterPanel {...props} />
        </div>
        <div className="flex shrink-0 items-center gap-2 border-t border-border bg-popover p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Button
            variant="outline"
            className="h-12 shrink-0"
            onClick={() => props.onChange(EMPTY_QUERY)}
            data-sheet-clear=""
          >
            {t("filters.clearAll")}
          </Button>
          <Button className="h-12 min-w-0 flex-1" onClick={() => onOpenChange(false)} data-sheet-show="">
            {t("filters.show", { count })}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  )
}
