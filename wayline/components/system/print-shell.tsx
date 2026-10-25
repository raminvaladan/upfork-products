"use client"

import { useEffect } from "react"
import { Printer, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useData } from "@/lib/data/store"

/** Boots the data and shows a slim toolbar (hidden when printing) above a paper-like document. */
export function PrintShell({ children }: { children: React.ReactNode }) {
  const boot = useData((s) => s.boot)
  useEffect(() => boot(), [boot])
  return (
    <div className="min-h-dvh bg-surface-sunken print:bg-white">
      <div className="sticky top-0 z-10 flex items-center gap-2 border-b bg-surface/90 px-4 py-2 backdrop-blur print:hidden">
        <Button variant="ghost" size="sm" onClick={() => history.back()}>
          <ArrowLeft className="rtl:-scale-x-100" /> Back
        </Button>
        <p className="text-[13px] text-muted-foreground">Print preview — use “Save as PDF” in the print dialog for a PDF.</p>
        <Button size="sm" className="ms-auto" onClick={() => window.print()}>
          <Printer /> Print / Download PDF
        </Button>
      </div>
      <div className="flex justify-center p-6 print:block print:p-0">{children}</div>
    </div>
  )
}
