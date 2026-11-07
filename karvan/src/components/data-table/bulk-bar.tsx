"use client"

import { Download, X } from "lucide-react"
import { useTranslations } from "next-intl"
import { useState, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"

import { cn } from "@/lib/utils"

import type { BulkAction } from "./types"

const noSubscribe = () => () => undefined
const findSlot = () => document.getElementById("dock-page-bar")
const noSlot = () => null

/**
 * What to do with the chosen rows. It floats in the dock's page-bar slot (P3's dock), so it stacks with the consent card, the tab bar and
 * the Demo pill instead of landing on them: on a phone the pill rides above it on the measured lift (P6b.1), and from 768 px the console
 * centres the slot in the content column, clear of the pill's corner (P6b.8). Without a dock (a page outside the shells) it sits under the table.
 */
export function BulkBar<T>({ count, actions, rows, onClear, onExport }: { count: number; actions: readonly BulkAction<T>[]; rows: T[]; onClear: () => void; onExport: () => void }) {
  const t = useTranslations("admin.table")
  const slot = useSyncExternalStore(noSubscribe, findSlot, noSlot)
  const [busy, setBusy] = useState<string | null>(null)
  const bar = (
    <div className={cn("dt-bulk glass", !slot && "is-inline")} role="region" aria-label={t("bulkLabel")} data-bulk-bar="">
      <span className="dt-bulk-count" aria-live="polite">
        {t("selected", { count })}
      </span>
      <div className="dt-bulk-actions">
        {actions.map((action) => (
          <button
            key={action.id}
            type="button"
            className={cn("dt-bulk-action", action.tone === "destructive" && "is-destructive")}
            disabled={busy !== null}
            onClick={async () => {
              setBusy(action.id)
              try {
                await action.run(rows)
              } finally {
                setBusy(null)
              }
            }}
            data-bulk-action={action.id}
          >
            {action.Icon ? <action.Icon aria-hidden="true" className="size-4" /> : null}
            <span className="max-sm:sr-only">{action.label}</span>
          </button>
        ))}
        <button type="button" className="dt-bulk-action" onClick={onExport} data-bulk-action="export">
          <Download aria-hidden="true" className="size-4" />
          <span className="max-sm:sr-only">{t("exportSelected")}</span>
        </button>
      </div>
      <button type="button" className="dt-bulk-clear" aria-label={t("clearSelection")} onClick={onClear} data-bulk-clear="">
        <X aria-hidden="true" className="size-4" />
      </button>
    </div>
  )
  return slot ? createPortal(bar, slot) : bar
}
