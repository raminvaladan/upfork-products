"use client"

import { LoaderCircle } from "lucide-react"
import * as React from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/**
 * Settings building blocks (§12.22): a form row — label and description on the left, the control on the right — and
 * the sticky "You have unsaved changes · Discard · Save" bar that appears while a form is dirty.
 */
export function SettingsRow({
  label,
  description,
  htmlFor,
  children,
  className,
}: {
  label: React.ReactNode
  description?: React.ReactNode
  /** The control's id, so the label names it. */
  htmlFor?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("grid gap-3 border-b py-4 first:pt-0 last:border-b-0 last:pb-0 md:grid-cols-[minmax(0,1fr)_minmax(0,20rem)] md:items-center md:gap-8", className)} data-slot="settings-row">
      <div className="flex min-w-0 flex-col gap-0.5">
        {htmlFor ? (
          <label htmlFor={htmlFor} className="text-body-strong text-foreground">
            {label}
          </label>
        ) : (
          <span className="text-body-strong text-foreground">{label}</span>
        )}
        {description && <p className="text-small text-pretty text-muted-foreground">{description}</p>}
      </div>
      <div className="flex min-w-0 flex-col gap-1.5 md:items-stretch">{children}</div>
    </div>
  )
}

export function UnsavedBar({ visible, saving = false, onDiscard, formId }: { visible: boolean; saving?: boolean; onDiscard: () => void; formId: string }) {
  if (!visible) return null
  return (
    <div
      role="region"
      aria-label="Unsaved changes"
      data-slot="unsaved-bar"
      className="sticky bottom-4 z-20 mt-1 flex animate-in flex-wrap items-center justify-between gap-3 rounded-xl border bg-popover px-4 py-3 shadow-lg duration-200 fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none"
    >
      <span className="text-body-strong">You have unsaved changes</span>
      <span className="flex items-center gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onDiscard}>
          Discard
        </Button>
        <Button type="submit" form={formId} size="sm" disabled={saving}>
          {saving && <LoaderCircle aria-hidden className="animate-spin" />}
          Save
        </Button>
      </span>
    </div>
  )
}
