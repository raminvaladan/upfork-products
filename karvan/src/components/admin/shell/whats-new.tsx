"use client"

import { useTranslations } from "next-intl"

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"

/** What's new in the console: the parts this template's console gained, in its own words. Loaded on the first press. */
const ENTRIES = ["dashboard", "table", "search", "shortcuts"] as const

export function WhatsNewDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const t = useTranslations("admin.shell.whatsNewDialog")
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg" data-console-whats-new-dialog="">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("body")}</DialogDescription>
        </DialogHeader>
        <ol className="grid grid-cols-1 gap-3">
          {ENTRIES.map((id) => (
            <li key={id} className="rounded-control bg-muted p-3">
              <p className="text-sm font-semibold">{t(`${id}.title`)}</p>
              <p className="mt-0.5 text-[0.8125rem] leading-snug text-muted-foreground">{t(`${id}.body`)}</p>
            </li>
          ))}
        </ol>
      </DialogContent>
    </Dialog>
  )
}
