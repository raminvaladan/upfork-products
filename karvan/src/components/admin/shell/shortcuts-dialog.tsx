"use client"

import { useTranslations } from "next-intl"

import type { PanelProps } from "@/components/site/panels/open"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Kbd } from "@/components/ui/kbd"

import { SHORTCUTS, type Shortcut } from "./shortcuts"

const GROUPS: Shortcut["group"][] = ["go", "create", "console"]

/** `?` (§10.1): every key the console answers, from the one table the handler runs. Loaded on the first `?`. */
export function ShortcutsDialog({ open, onOpenChange }: PanelProps) {
  const t = useTranslations("adminShortcuts")
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[86dvh] max-w-[calc(100%-1.5rem)] overflow-y-auto sm:max-w-2xl" data-console-shortcuts="">
        <DialogHeader>
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("body")}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
          {GROUPS.map((group) => (
            <section key={group} aria-labelledby={`shortcuts-${group}`} className={group === "go" ? "sm:row-span-2" : undefined}>
              <h3 id={`shortcuts-${group}`} className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {t(`groups.${group}`)}
              </h3>
              <dl className="grid grid-cols-1 gap-1">
                {SHORTCUTS.filter((shortcut) => shortcut.group === group).map((shortcut) => (
                  <div key={shortcut.id} className="flex min-h-9 items-center justify-between gap-3 rounded-control px-2 odd:bg-muted/60">
                    <dt className="text-sm">{t(`names.${shortcut.id as "dashboard"}`)}</dt>
                    <dd className="flex shrink-0 items-center gap-1" dir="ltr">
                      {shortcut.keys.map((key, index) => (
                        <span key={key + index} className="flex items-center gap-1">
                          {index > 0 && shortcut.keys.length === 2 && shortcut.group !== "console" ? <span className="text-xs text-muted-foreground">{t("then")}</span> : null}
                          <Kbd>{key}</Kbd>
                        </span>
                      ))}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{t("note")}</p>
      </DialogContent>
    </Dialog>
  )
}
