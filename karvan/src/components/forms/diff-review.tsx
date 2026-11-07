"use client"

import { ArrowNext } from "@/components/icons/directional"
import { useTranslations } from "next-intl"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"

import type { Change } from "./diff"

/**
 * The diff review (§12 row 51): before an edit is saved, what changes, each field as it was and as it will be. P7b's booking edit and P7c's
 * tour edit open this from their Save; its Save is the one that writes, and Enter takes it.
 */
export { diffValues, type Change } from "./diff"

export function DiffReview({ open, onOpenChange, changes, onConfirm, saving }: { open: boolean; onOpenChange: (open: boolean) => void; changes: readonly Change[]; onConfirm: () => void; saving?: boolean }) {
  const t = useTranslations("admin.form.diff")
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl" data-diff-review="">
        <DialogHeader>
          <DialogTitle>{t("title", { count: changes.length })}</DialogTitle>
          <DialogDescription>{t("body")}</DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            onConfirm()
          }}
          className="grid gap-4"
        >
          <ul className="kit-diff" data-diff-count={changes.length}>
            {changes.map((change) => (
              <li key={change.path} className="kit-diff-row" data-diff-path={change.path}>
                <p className="text-xs font-semibold text-muted-foreground">{change.label}</p>
                <p className="kit-diff-values">
                  <del className="kit-diff-before">
                    <bdi dir="auto">{change.before || t("empty")}</bdi>
                  </del>
                  <ArrowNext aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                  <ins className="kit-diff-after">
                    <bdi dir="auto">{change.after || t("empty")}</bdi>
                  </ins>
                </p>
              </li>
            ))}
          </ul>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>
              {t("keepEditing")}
            </Button>
            <Button type="submit" disabled={saving} autoFocus data-diff-confirm="">
              {t("save", { count: changes.length })}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
