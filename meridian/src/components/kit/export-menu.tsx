"use client"

import { ChevronDown, Download, Ellipsis, FileSpreadsheet, FileText, type LucideIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { csvFileName, downloadCsv, type CsvValue } from "@/lib/csv"
import { today } from "@/lib/data/clock"
import { workspaceDay } from "@/lib/data/dates"

export type ExportSheet = { title: string; header: string[]; rows: CsvValue[][] }

/** A page action that moves into this menu on phones (the header keeps only its primary button there). */
export type MoreAction = { label: string; icon: LucideIcon; onSelect: () => void }

/**
 * A page's Export button (secondary, §12.1): "PDF report" prints the page (the browser saves it as PDF; the shell's
 * chrome is left out in print), "CSV" downloads the page's figures, built only when chosen. On phones it becomes the
 * header's "…" menu (§14.2), holding the page's secondary actions as well (`more`, hidden as buttons there).
 */
export function ExportMenu({ csv, more = [], disabled }: { csv: () => ExportSheet | null; more?: MoreAction[]; disabled?: boolean }) {
  function exportCsv() {
    const sheet = csv()
    if (!sheet) {
      toast("Nothing to export yet", { description: "The figures are still loading." })
      return
    }
    downloadCsv(csvFileName(sheet.title, workspaceDay(today())), sheet.header, sheet.rows)
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" disabled={disabled} className="max-sm:size-9 max-sm:px-0">
          <Download strokeWidth={1.75} className="max-sm:hidden" />
          <Ellipsis strokeWidth={1.75} className="sm:hidden" />
          <span className="max-sm:hidden">Export</span>
          <span className="sr-only sm:hidden">More actions</span>
          <ChevronDown strokeWidth={1.75} className="-mr-1 text-muted-foreground max-sm:hidden" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        {more.map((action) => (
          <DropdownMenuItem key={action.label} onSelect={action.onSelect} className="sm:hidden">
            <action.icon strokeWidth={1.75} />
            {action.label}
          </DropdownMenuItem>
        ))}
        {more.length > 0 && <DropdownMenuSeparator className="sm:hidden" />}
        <DropdownMenuItem onSelect={() => window.setTimeout(() => window.print(), 150)}>
          <FileText strokeWidth={1.75} />
          PDF report
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={exportCsv}>
          <FileSpreadsheet strokeWidth={1.75} />
          CSV
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
