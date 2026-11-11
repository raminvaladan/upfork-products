"use client"

import { CheckCircle2, CloudOff, LoaderCircle } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { useWatch, type FieldValues, type UseFormReturn } from "react-hook-form"

import { nowMs } from "@/lib/clock"
import { useNow } from "@/lib/clock-react"
import { formatTimeAgo } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { safeStorage } from "@/lib/safe-storage"

/**
 * Autosave (P7a's form kit): what's typed is kept as a draft a moment after the typing stops, in this browser (`karvan-form-drafts`, by the
 * form's key), and the line under the form says where it stands. A draft found on opening is offered back, never applied silently. A live
 * site would send the draft to its server here.
 */
const KEY = "karvan-form-drafts"
type Draft = { values: unknown; savedAt: number }

const readDrafts = (): Record<string, Draft> => {
  try {
    return JSON.parse(safeStorage.getItem(KEY) ?? "{}") as Record<string, Draft>
  } catch {
    return {}
  }
}
export const readDraft = (key: string): Draft | null => readDrafts()[key] ?? null
/** Writes a draft at once, outside the debounce: a page that opens a preview of it first (P7c's builder). */
export function saveDraftNow(key: string, values: unknown) {
  const all = readDrafts()
  all[key] = { values, savedAt: nowMs() }
  safeStorage.setItem(KEY, JSON.stringify(all))
}
export function clearDraft(key: string) {
  const all = readDrafts()
  delete all[key]
  safeStorage.setItem(KEY, JSON.stringify(all))
}

export type AutosaveState = { status: "idle" | "saving" | "saved" | "failed"; savedAt: number | null }

export function useAutosave<T extends FieldValues>(form: UseFormReturn<T>, key: string, { delay = 900, save }: { delay?: number; save?: (values: T) => Promise<void> } = {}): AutosaveState {
  const values = useWatch({ control: form.control })
  const dirty = form.formState.isDirty
  const text = JSON.stringify(values)
  // What was last written, and when. "Saving" is the difference between it and what's on screen, so it needs no state of its own.
  const [written, setWritten] = useState<{ text: string; at: number | null; failed: boolean }>({ text, at: null, failed: false })
  useEffect(() => {
    if (!dirty || text === written.text) return
    const timer = window.setTimeout(async () => {
      try {
        if (save) await save(values as T)
        const all = readDrafts()
        all[key] = { values, savedAt: nowMs() }
        safeStorage.setItem(KEY, JSON.stringify(all))
        setWritten({ text, at: nowMs(), failed: false })
      } catch {
        setWritten((current) => ({ ...current, failed: true }))
      }
    }, delay)
    return () => window.clearTimeout(timer)
  }, [text, values, key, delay, save, dirty, written.text])
  const status = written.failed ? "failed" : dirty && text !== written.text ? "saving" : written.at ? "saved" : "idle"
  return { status, savedAt: written.at }
}

/** "Saved a minute ago" under the form, read out politely when it changes. */
export function SavedLine({ state }: { state: AutosaveState }) {
  const t = useTranslations("admin.form.autosave")
  const locale = useLocale() as Locale
  const now = useNow()
  const Icon = state.status === "saving" ? LoaderCircle : state.status === "failed" ? CloudOff : CheckCircle2
  return (
    <p className="kit-saved" aria-live="polite" data-autosave={state.status}>
      {state.status === "idle" ? (
        <span className="text-muted-foreground">{t("idle")}</span>
      ) : (
        <>
          <Icon aria-hidden="true" className={state.status === "saving" ? "console-spin size-3.5" : "size-3.5"} />
          {state.status === "saving" ? t("saving") : state.status === "failed" ? t("failed") : t("saved", { when: state.savedAt && now ? formatTimeAgo(locale, new Date(state.savedAt).toISOString(), now) : t("justNow") })}
        </>
      )}
    </p>
  )
}
