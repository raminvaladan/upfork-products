"use client"

import { BookmarkPlus, Columns3, Download, ListFilter, Rows3, Rows4, Search, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

import type { TableApi } from "./data-table"
import type { ColumnSpec, Density, TableView } from "./types"

function FacetFilter<T>({ table, spec }: { table: TableApi<T>; spec: ColumnSpec<T> }) {
  const t = useTranslations("admin.table")
  const locale = useLocale() as Locale
  const column = table.getColumn(spec.id)
  if (!column || !spec.facet) return null
  const counts = column.getFacetedUniqueValues()
  const chosen = (column.getFilterValue() as string[] | undefined) ?? []
  const values = [...new Set([...(spec.facet.order ?? []), ...[...counts.keys()].map(String)])].filter((value) => value !== "" && value !== "null")
  if (!spec.facet.order) values.sort((a, b) => (counts.get(b) ?? 0) - (counts.get(a) ?? 0))
  const toggle = (value: string) => {
    const next = chosen.includes(value) ? chosen.filter((item) => item !== value) : [...chosen, value]
    column.setFilterValue(next.length > 0 ? next : undefined)
  }
  return (
    <Popover>
      <PopoverTrigger className={cn("dt-facet", chosen.length > 0 && "is-active")} data-facet={spec.id}>
        <ListFilter aria-hidden="true" className="size-3.5" />
        {spec.header}
        {chosen.length > 0 ? <span className="dt-facet-count">{formatNumber(locale, chosen.length)}</span> : null}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-64 gap-1 p-1.5" data-facet-panel={spec.id}>
        <p className="px-2 pt-1 pb-1.5 text-xs font-semibold text-muted-foreground">{t("filterBy", { name: spec.header })}</p>
        <ul className="max-h-72 overflow-y-auto" role="group" aria-label={spec.header}>
          {values.map((value) => (
            <li key={value}>
              <label className="dt-facet-option">
                <Checkbox checked={chosen.includes(value)} onCheckedChange={() => toggle(value)} data-facet-option={value} />
                <span className="min-w-0 flex-1 truncate">{spec.facet?.label(value)}</span>
                <span className="dt-num text-xs text-muted-foreground">{formatNumber(locale, counts.get(value) ?? 0)}</span>
              </label>
            </li>
          ))}
        </ul>
        {chosen.length > 0 ? (
          <button type="button" className="dt-facet-clear" onClick={() => column.setFilterValue(undefined)}>
            {t("clearFilter")}
          </button>
        ) : null}
      </PopoverContent>
    </Popover>
  )
}

function SaveView({ onSave }: { onSave: (name: string) => void }) {
  const t = useTranslations("admin.table")
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className="dt-view dt-view-add" data-save-view="">
        <BookmarkPlus aria-hidden="true" className="size-3.5" />
        {t("saveView")}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 gap-2 p-3">
        <form
          className="grid grid-cols-1 gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            if (!name.trim()) return
            onSave(name.trim())
            setName("")
            setOpen(false)
          }}
        >
          <label htmlFor="dt-view-name" className="text-sm font-medium">
            {t("viewName")}
          </label>
          <input id="dt-view-name" value={name} onChange={(event) => setName(event.target.value)} placeholder={t("viewNamePlaceholder")} className="dt-input" maxLength={40} dir="auto" data-view-name="" />
          <p className="text-xs text-muted-foreground">{t("viewSaveBody")}</p>
          <Button type="submit" size="sm" disabled={!name.trim()} data-view-save="">
            {t("saveViewButton")}
          </Button>
        </form>
      </PopoverContent>
    </Popover>
  )
}

/**
 * The table's controls: saved views, the search, a filter per facet with live counts, the columns to show, density, export, and the chips of
 * what's applied with a way to clear them.
 */
export function Toolbar<T>({
  table,
  specs,
  search,
  onSearch,
  onClearAll,
  searchPlaceholder,
  views,
  activeView,
  onView,
  onSaveView,
  onDeleteView,
  density,
  onDensity,
  onExport,
  count,
  disabled,
}: {
  table: TableApi<T>
  specs: readonly ColumnSpec<T>[]
  search: string
  onSearch: (text: string) => void
  /** Search and every filter at once: one write to the address (one `setFilterValue` per column each read the same old filters, and the last one put them back). */
  onClearAll: () => void
  searchPlaceholder: string
  views: readonly TableView[]
  activeView: string
  onView: (view: TableView) => void
  onSaveView: (name: string) => void
  onDeleteView: (id: string) => void
  density: Density
  onDensity: (density: Density) => void
  onExport: () => void
  count: string
  disabled: boolean
}) {
  const t = useTranslations("admin.table")
  const locale = useLocale() as Locale
  const facets = specs.filter((spec) => spec.facet && !spec.facet.hidden)
  const applied = facets.flatMap((spec) => ((table.getColumn(spec.id)?.getFilterValue() as string[] | undefined) ?? []).map((value) => ({ spec, value })))
  const hideable = table.getAllLeafColumns().filter((column) => column.getCanHide())
  return (
    <div className="dt-toolbar" data-table-toolbar="">
      {views.length > 0 ? (
        <div className="dt-views" role="group" aria-label={t("views")}>
          {views.map((view) => (
            <span key={view.id} className="dt-view-wrap">
              <button type="button" className="dt-view" aria-pressed={view.id === activeView} onClick={() => onView(view)} data-view={view.id}>
                {view.label}
                {view.count === null ? (
                  <span className="dt-view-count" aria-hidden="true" data-view-count="" />
                ) : view.count !== undefined ? (
                  <span className="dt-view-count" data-view-count={view.count}>
                    {formatNumber(locale, view.count)}
                  </span>
                ) : null}
              </button>
              {view.own ? (
                <button type="button" className="dt-view-delete" aria-label={t("deleteView", { name: view.label })} onClick={() => onDeleteView(view.id)} data-view-delete={view.id}>
                  <X aria-hidden="true" className="size-3" />
                </button>
              ) : null}
            </span>
          ))}
          <SaveView onSave={onSaveView} />
        </div>
      ) : null}
      <div className="dt-controls">
        <label className="dt-search">
          <Search aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
          <span className="sr-only">{t("search")}</span>
          <input type="search" value={search} onChange={(event) => onSearch(event.target.value)} placeholder={searchPlaceholder} className="dt-search-input" dir="auto" data-table-search="" />
          {search ? (
            <button type="button" aria-label={t("clearSearch")} onClick={() => onSearch("")} className="dt-search-clear">
              <X aria-hidden="true" className="size-3.5" />
            </button>
          ) : null}
        </label>
        {facets.length > 0 ? (
          <div className="dt-facets" role="group" aria-label={t("filters")}>
            {facets.map((spec) => (
              <FacetFilter key={spec.id} table={table} spec={spec} />
            ))}
          </div>
        ) : null}
        <span className="dt-count" aria-live="polite" data-table-count="">
          {count}
        </span>
        <div className="dt-tools">
          <DropdownMenu>
            <DropdownMenuTrigger className="dt-tool" aria-label={t("columns")} data-table-columns="">
              <Columns3 aria-hidden="true" className="size-4" />
              <span className="max-lg:sr-only">{t("columns")}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              <DropdownMenuGroup>
                <DropdownMenuLabel>{t("showColumns")}</DropdownMenuLabel>
                {hideable.map((column) => (
                  <DropdownMenuCheckboxItem key={column.id} checked={column.getIsVisible()} onCheckedChange={(value) => column.toggleVisibility(Boolean(value))} className="min-h-9" data-column-toggle={column.id}>
                    {specs.find((spec) => spec.id === column.id)?.header ?? column.id}
                  </DropdownMenuCheckboxItem>
                ))}
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuLabel>{t("pinColumns")}</DropdownMenuLabel>
                {specs
                  .filter((spec) => table.getColumn(spec.id)?.getIsVisible())
                  .map((spec) => {
                    const column = table.getColumn(spec.id)
                    const pinned = column?.getIsPinned()
                    return (
                      <DropdownMenuItem key={spec.id} className="min-h-9" onClick={() => column?.pin(pinned ? false : "start")} closeOnClick={false} data-column-pin={spec.id} data-pinned={pinned || undefined}>
                        <span className="min-w-0 flex-1 truncate">{spec.header}</span>
                        <span className="text-xs text-muted-foreground">{pinned ? t("unpin") : t("pin")}</span>
                      </DropdownMenuItem>
                    )
                  })}
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="min-h-9"
                onClick={() => {
                  table.resetColumnVisibility()
                  table.resetColumnPinning()
                  table.resetColumnSizing()
                }}
                data-columns-reset=""
              >
                {t("resetColumns")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <div className="dt-density" role="radiogroup" aria-label={t("density")}>
            <button type="button" role="radio" aria-checked={density === "comfortable"} aria-label={t("comfortable")} className="dt-tool" onClick={() => onDensity("comfortable")} data-density-option="comfortable">
              <Rows3 aria-hidden="true" className="size-4" />
            </button>
            <button type="button" role="radio" aria-checked={density === "compact"} aria-label={t("compact")} className="dt-tool" onClick={() => onDensity("compact")} data-density-option="compact">
              <Rows4 aria-hidden="true" className="size-4" />
            </button>
          </div>
          <button type="button" className="dt-tool" onClick={onExport} disabled={disabled} data-table-export="">
            <Download aria-hidden="true" className="size-4" />
            <span className="max-lg:sr-only">{t("export")}</span>
          </button>
        </div>
      </div>
      {applied.length > 0 || search ? (
        <div className="dt-applied" data-table-applied="">
          {applied.map(({ spec, value }) => (
            <button
              key={`${spec.id}:${value}`}
              type="button"
              className="dt-applied-chip"
              onClick={() => {
                const column = table.getColumn(spec.id)
                const next = ((column?.getFilterValue() as string[] | undefined) ?? []).filter((item) => item !== value)
                column?.setFilterValue(next.length > 0 ? next : undefined)
              }}
              aria-label={t("removeFilter", { name: spec.header, value: spec.facet?.label(value) ?? value })}
            >
              <span className="text-muted-foreground">{spec.header}:</span> {spec.facet?.label(value) ?? value}
              <X aria-hidden="true" className="size-3" />
            </button>
          ))}
          <button
            type="button"
            className="dt-applied-clear"
            onClick={onClearAll}
            data-table-clear-all=""
          >
            {t("clearAll")}
          </button>
        </div>
      ) : null}
    </div>
  )
}
