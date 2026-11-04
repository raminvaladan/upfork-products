"use client"

import { Printer } from "lucide-react"

import { Button } from "@/components/ui/button"

/** The legal pages' one piece of script. `@media print` in editorial.css does the rest: no header, dock or footer, on white, with the table of contents gone. */
export function PrintButton({ label }: { label: string }) {
  return (
    <Button type="button" variant="outline" className="legal-screen-only h-11 gap-2" onClick={() => window.print()} data-print="">
      <Printer aria-hidden="true" className="size-4" />
      {label}
    </Button>
  )
}
